import { createServer } from 'node:http'
import { readFileSync, readdirSync } from 'node:fs'
import { timingSafeEqual } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { context, teach } from './tutor.js'

const root = new URL('./public/', import.meta.url)
const files = new Map()
const mime = {
  html: 'text/html',
  js: 'text/javascript',
  css: 'text/css',
  svg: 'image/svg+xml',
  gif: 'image/gif',
  ttf: 'font/ttf',
  txt: 'text/plain',
}
for (const dir of ['', 'assets/']) {
  for (const name of readdirSync(new URL(dir, root))) {
    const type = mime[name.split('.').pop()]
    if (!type || name.startsWith('.')) continue
    files.set('/' + dir + name, { type, body: readFileSync(new URL(dir + name, root)) })
  }
}

export function service({
  origin,
  password,
  apiKey,
  model = 'gpt-6.1-terra',
  request,
  clock = Date.now,
}) {
  const url = new URL(origin)
  const remote = !/^http:\/\/127\.0\.0\.1:\d+$/.test(origin)
  if (
    remote &&
    (url.protocol !== 'https:' || url.origin !== origin || !password || password.length < 16)
  )
    throw Error('Configura PUBLIC_ORIGIN con HTTPS y APP_PASSWORD de al menos 16 caracteres')
  const auth = Buffer.from('Basic ' + Buffer.from('repasalo:' + password).toString('base64'))
  let minute,
    count = 0,
    pending = 0
  return createServer({ requestTimeout: 15000, headersTimeout: 10000 }, async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
    )
    const json = (code, data = {}) => {
      res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify(data))
    }
    if (req.headers.host !== url.host) return json(403)
    if (remote || password) {
      const provided = Buffer.from(req.headers.authorization || '')
      if (provided.length !== auth.length || !timingSafeEqual(auth, provided)) {
        res.setHeader('WWW-Authenticate', 'Basic realm="Repasalo", charset="UTF-8"')
        return json(401)
      }
    }
    if (req.method === 'GET' && req.url === '/mode') return json(200, { online: !!apiKey })
    if (req.method === 'POST' && req.url === '/tutor') {
      if (!apiKey || req.headers.origin !== origin || req.headers['content-type'] !== 'application/json')
        return json(403)
      let body = '',
        ctx
      try {
        req.setEncoding('utf8')
        for await (const chunk of req) {
          body += chunk
          if (body.length > 8000) return json(413)
        }
        ctx = context(JSON.parse(body))
      } catch {
        return json(400)
      }
      if (!ctx) return json(400)
      const now = Math.floor(clock() / 60000)
      if (minute !== now) {
        minute = now
        count = 0
      }
      if (count >= 24 || pending >= 3) return json(429)
      count++
      pending++
      try {
        return json(200, { text: await teach(ctx, { apiKey, model, request }) })
      } catch {
        return json(503)
      } finally {
        pending--
      }
    }
    const file = files.get(req.url === '/' ? '/index.html' : req.url)
    if (!file || req.method !== 'GET') return json(404)
    res.writeHead(200, { 'Content-Type': file.type })
    res.end(file.body)
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 4178)
  const origin = process.env.PUBLIC_ORIGIN || 'http://127.0.0.1:' + port
  service({
    origin,
    password: process.env.APP_PASSWORD,
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL,
  }).listen(port, '127.0.0.1', () => console.log('Repásalo · ' + origin))
}
