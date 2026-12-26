import test from 'node:test'
import assert from 'node:assert/strict'
import { request as httpRequest } from 'node:http'
import { once } from 'node:events'
import { bank, courses } from './public/banco.js'
import { initial, correct, fraction, record, nextItem, round, finishRound } from './public/engine.js'
import { context, teach } from './tutor.js'
import { service } from './server.js'

const lessons = Object.values(courses).flat()
const { items } = lessons[0]
const first = items[0]

test('banco completo, claves únicas y tres habilidades por lección', () => {
  assert.equal(lessons.length, 16)
  assert.equal(Object.keys(bank).length, 252)
  for (const lesson of lessons) {
    assert.equal(new Set(lesson.items.map((x) => x.tema)).size, 3)
    assert(!lesson.items.includes(lesson.example))
    for (const x of [...lesson.items, lesson.example]) {
      assert.equal(bank[x.id], x)
      assert(x.pista && x.ref && x.pasos.length >= 2)
      assert(correct(x, x.respuesta))
      assert(!correct(x, ''))
      if (x.opciones) {
        assert.equal(x.opciones.length, x.id.startsWith('PAA') ? 4 : 3)
        assert.equal(new Set(x.opciones).size, x.opciones.length)
        assert.equal(x.opciones.filter((v) => correct(x, v)).length, 1)
        if (fraction(x.respuesta)) {
          const open = { ...x, opciones: null }
          assert.equal(x.opciones.filter((v) => correct(open, v)).length, 1)
        }
      } else assert(x.id.startsWith('PAA') && fraction(x.respuesta))
    }
  }
})

test('la media, la mediana y la moda se verifican desde los datos del enunciado', () => {
  for (const x of Object.values(bank).filter((x) => x.id.includes('-datos-'))) {
    const numbers = x.pregunta.match(/\d+/g)?.map(Number)
    if (x.bars) assert.equal(+x.respuesta, x.bars.indexOf(Math.max(...x.bars)) + 1)
    else if (x.tema === 'Media') {
      const [a, b] = numbers
      assert.equal(
        +x.respuesta,
        numbers.length === 2 ? 5 * b - 4 * a : numbers.reduce((s, v) => s + v) / 3,
      )
    } else {
      numbers.sort((a, b) => a - b)
      assert.equal(+x.respuesta, numbers.length === 4 ? (numbers[1] + numbers[2]) / 2 : numbers[2])
    }
  }
})

test('comparación exacta con signo, coma y denominadores', () => {
  for (const v of ['1/2', '0.50', ',5', '5/10']) assert(correct({ respuesta: '1/2' }, v))
  assert(correct({ respuesta: '-0.2' }, '-1/5'))
  for (const v of [null, '', '-', '1/0', '3/00', '0xFF', '1e2', '1.', '1234567890123'])
    assert.equal(fraction(v), null)
  assert(!correct({ respuesta: '1/3' }, '0.3333333333'))
})

test('A sigue la secuencia y B cambia de pregunta tras un error, sin bucles', () => {
  for (const { items } of lessons)
    for (const mode of ['A', 'B']) {
      const s = initial(),
        used = []
      for (let i = 0; i < 3; i++) {
        const choice = nextItem(items, mode, s, used, 10)
        const x = bank[choice.id]
        assert.equal(x.slot, mode === 'A' ? i : i === 2 ? 1 : 0)
        assert(!used.includes(x.id))
        used.push(x.id)
        record(s, x, '', 10)
      }
      assert.equal(
        nextItem(
          items,
          mode,
          s,
          items.map((x) => x.id),
          11,
        ),
        null,
      )
    }
})

test('B recupera la habilidad vencida antes de la nueva y espacia aciertos en días distintos', () => {
  const s = initial()
  record(s, first, first.respuesta, 1)
  assert.equal(bank[nextItem(items, 'B', s, [], 1).id].slot, 1)
  const other = bank[nextItem(items, 'B', s, [], 2).id]
  assert.equal(other.slot, 0)
  assert.notEqual(other.id, first.id)
  record(s, other, other.respuesta, 2)
  record(s, other, other.respuesta, 2)
  assert.equal(s.skills.Media.due, 5)
  record(s, first, '', 3)
  assert.equal(s.skills.Media.due, 3)
  assert.deepEqual(s.errors, [first.id])
  record(s, first, first.respuesta, 3)
  assert.deepEqual(s.errors, [])
  assert.equal(s.xp, 30)
})

test('rondas reproducibles con cinco preguntas distintas y sin ejemplo', () => {
  for (const { items } of lessons)
    for (let i = 0; i < 24; i++) {
      const ids = round(items, i)
      assert.deepEqual(round(items, i), ids)
      assert.equal(new Set(ids).size, 5)
      assert.equal(new Set(ids.map((id) => bank[id].tema)).size, 3)
      assert(ids.every((id) => items.includes(bank[id])))
    }
})

test('cierre único, omisiones, tiempo agotado, XP y dominio en días distintos', () => {
  const s = initial(),
    ids = round(items, 0)
  for (const day of [1, 1, 2, 3, 4]) {
    s.run = { ids, base: s.xp, answers: ids.slice(0, 4).map((id) => bank[id].respuesta), end: 500000 }
    finishRound(s, bank, day, 500010)
    finishRound(s, bank, day, 500010)
  }
  assert.equal(s.last.score, 4)
  assert.equal(s.rounds, 5)
  assert.equal(s.last.time, 420)
  assert(s.last.expired)
  assert.equal(s.xp, 160)
  assert.deepEqual(s.wins, [1, 2, 3])
  assert.equal(s.counts[ids[4]], 5)
})

const input = { id: first.id, value: '18', message: '¿Por qué se divide?' }
const response = (clave = first.respuesta) =>
  Response.json({
    status: 'completed',
    output: [
      {
        content: [
          {
            type: 'output_text',
            text: JSON.stringify({
              clave,
              explicacion: 'Se reparte la suma en tres días.',
              comprobacion: '¿Qué indica el tres?',
            }),
          },
        ],
      },
    ],
  })

test('el tutor usa el banco del servidor, ignora claves externas y valida los mensajes', () => {
  const ctx = context({ ...input, respuesta: '18' })
  assert.equal(ctx.respuesta, '6')
  assert.equal(ctx.resultado, 'incorrecta')
  for (const change of [
    { id: 'constructor' },
    { value: 'x' },
    { history: [['system', 'x']] },
    { message: ' '.repeat(5) },
    { message: 'x'.repeat(351) },
  ])
    assert.equal(context({ ...input, ...change }), null)
})

test('el tutor descarta una clave contradictoria, una negativa o una salida incompleta', async () => {
  for (const result of [
    response('18'),
    Response.json({ status: 'incomplete' }),
    Response.json({ status: 'completed', output: [{ content: [{ type: 'refusal' }] }] }),
  ]) {
    await assert.rejects(teach(context(input), { request: async () => result }))
  }
})

test('la publicación remota exige HTTPS y acceso protegido', () => {
  assert.throws(() => service({ origin: 'https://example.org' }))
  assert.throws(() => service({ origin: 'http://example.org', password: 'password'.repeat(3) }))
})

test('HTTP local con proveedor simulado, límites y aislamiento de archivos', async (t) => {
  const origin = 'http://127.0.0.1:4178'
  let calls = 0
  const server = service({
    origin,
    clock: () => 100,
    apiKey: 'test-only',
    request: async (_, opts) => {
      calls++
      const body = JSON.parse(opts.body)
      assert.equal(body.store, false)
      assert.equal(body.text.format.strict, true)
      assert.equal(JSON.parse(body.input).respuesta, first.respuesta)
      return response()
    },
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const base = 'http://127.0.0.1:' + server.address().port
  const send = (path, data, site = origin) =>
    new Promise((resolve, reject) => {
      const req = httpRequest(
        base + path,
        {
          method: data ? 'POST' : 'GET',
          headers: { origin: site, host: new URL(origin).host, 'Content-Type': 'application/json' },
        },
        (res) => {
          let text = ''
          res.on('data', (chunk) => (text += chunk))
          res.on('end', () => resolve({ code: res.statusCode, text }))
        },
      )
      req.on('error', reject)
      req.end(data ? JSON.stringify(data) : undefined)
    })
  assert.equal((await send('/')).code, 200)
  for (const path of ['/server.js', '/.env', '/material/indice.json', '/tutor.js'])
    assert.equal((await send(path)).code, 404)
  assert.equal((await send('/tutor', input, 'https://other.example')).code, 403)
  assert.equal((await send('/tutor', {})).code, 400)
  assert.equal((await send('/tutor', { message: 'x'.repeat(9000) })).code, 413)
  assert.equal(calls, 0)
  const reply = await send('/tutor', input)
  assert.equal(reply.code, 200)
  assert.match(reply.text, /tres días/)
  assert(!reply.text.includes('test-only'))
  for (let i = 1; i < 24; i++) await send('/tutor', input)
  assert.equal((await send('/tutor', input)).code, 429)
  assert.equal(calls, 24)
})

test('Las claves de aritmética, geometría, álgebra y azar satisfacen el problema', () => {
  for (const x of Object.values(bank)) {
    const numbers = (x.pregunta.match(/\d+/g) || []).map(Number)
    const [a, b, , d] = numbers
    const check = (answer) => assert(correct({ respuesta: x.respuesta }, String(answer)), x.id)
    switch (x.tema) {
      case 'Porcentaje':
        check((a * (100 - b)) / 100)
        break
      case 'Proporción':
        check((a * 5) / 3)
        break
      case 'Fracciones':
        check(b + d + '/' + b * d)
        break
      case 'Ecuaciones':
        assert.equal(a * Number(x.respuesta) + b, numbers[2])
        break
      case 'Perímetro':
        check(a + a + b + b)
        break
      case 'Área':
        check((a * b) / 2)
        break
      case 'Pitágoras':
        check(Math.hypot(a, b))
        break
      case 'Evento simple':
        check(a + '/' + (a + b))
        break
      case 'Independencia':
        check('1/' + 2 * a)
        break
      case 'Conteo':
        check(a * b)
        break
      case 'Distributiva': {
        const [k, c] = x.respuesta.match(/\d+/g).map(Number)
        for (const n of [-1, 0, 2]) assert.equal(k * n + c, a * (n + b) - n)
        break
      }
      case 'Polinomios': {
        const [k, l, c] = x.respuesta.match(/\d+/g).map(Number)
        for (const n of [-2, 0, 3])
          assert.equal(k * n * n + l * n + c, b * n * n + numbers[2] * n - d * (n - a))
        break
      }
    }
  }
})
