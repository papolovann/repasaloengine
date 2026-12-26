import { icons } from './icons.js'
import { exams, bank as banco, courses } from './banco.js'
import { initial, correct, fraction, explain, nextItem, round, record, finishRound } from './engine.js'
const app = document.querySelector('#app'),
  dialog = document.querySelector('dialog')
const $ = (s) => document.querySelector(s),
  join = (xs) => xs.join('')
const icon = (name, size = 22) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`
const pet = (size = 140) =>
  `<img class="pet" alt="" width="${size}" height="${size}" src="assets/mascota.gif">`
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const btn = (act, txt, cl = 'primary', attr = '') =>
  `<button class="${cl}" data-act="${act}" ${attr}>${txt}</button>`
const holdButton = (act, label) =>
  btn(act, icon('Timer', 19) + '<span>' + label + '</span>', 'primary hold')
const ib = (act, name, label) => btn(act, icon(name), 'ib', `aria-label="${label}"`)
const row = (a, i, t, s, cl = '') =>
  btn(
    a,
    `<span class="tile ${cl}">${icon(i, 23)}</span><span class="grow"><strong>${t}</strong><small>${s}</small></span>${icon('ChevronRight', 18)}`,
    'row',
  )
const bar = (n, total) =>
  `<div class="bar"><i style="width:${Math.min(100, (n / total) * 100)}%"></i></div>`
const footer = (s) => '<footer>' + s + '</footer>',
  next = (a, t = 'Continuar') => footer(btn(a, t + icon('ArrowRight', 19)))
const info = (i, t) => `<div class="line">${icon(i, 18)}${t}</div>`
const day = (time = Date.now()) => {
  let d = new Date(time)
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000
}
const storage = 'repasalo-main-v1'
const load = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || {}
  } catch {
    return {}
  }
}
const prefs = load(storage)
let exam = exams.includes(prefs.exam) ? prefs.exam : exams[0]
let variant = prefs.variant === 'B' ? 'B' : 'A'
const profile = { uni: prefs.uni || '', goal: prefs.goal || 'Ingreso', haptics: prefs.haptics }
let lesson,
  key,
  s,
  temporary = false
function selectLesson(id) {
  lesson = courses[exam].find((x) => x.key === id) || courses[exam][0]
  key = [storage, exam, variant, lesson.key].join('/')
  s = { ...initial(), ...load(key) }
  if (s.run?.end && Date.now() >= s.run.end) finishRound(s, banco, day(s.run.end), Date.now())
}
selectLesson(prefs.lesson)
const vibrationAvailable = typeof navigator.vibrate === 'function'
function pulse(pattern) {
  if (!vibrationAvailable || profile.haptics === false) return
  try {
    navigator.vibrate(pattern)
  } catch {
    /* El sistema puede bloquear la vibración. */
  }
}
function save() {
  try {
    localStorage.setItem(storage, JSON.stringify({ exam, variant, lesson: lesson.key, ...profile }))
    localStorage.setItem(key, JSON.stringify(s))
  } catch {
    temporary = true
  }
}
const today = () => s.earned.filter((x) => x.startsWith(day() + '/')).length
function streak() {
  let d = day(),
    n = 0
  if (!s.days.includes(d)) d--
  while (s.days.includes(d--)) n++
  return n
}
let page = 'home',
  back = 'home',
  chat = [],
  online = false,
  waiting = false
const q = () => banco[s.run.ids[s.run.index]]
const source = (x) => `<small class="source">Ejercicio propio · Tema de ${x.ref}</small>`
const label = () => (variant === 'A' ? 'Guiada' : 'Adaptativa')
function selector() {
  return `<div class="switches">
 <select aria-label="Examen" id="exam">${exams.map((e) => `<option ${e === exam ? 'selected' : ''}>${e}</option>`).join('')}</select>
 <div role="group" aria-label="Ruta">${['A', 'B'].map((v, i) => btn('switch:' + v, v + ' · ' + (i ? 'Adaptativa' : 'Guiada'), 'mode', 'aria-pressed="' + (variant === v) + '"')).join('')}</div></div>`
}
function chooseLesson() {
  popup(
    '<h2>' +
      exam +
      ' · Lecciones</h2>' +
      courses[exam]
        .map((x) => {
          const data = x.key === lesson.key ? s : load([storage, exam, variant, x.key].join('/'))
          const text = data.run
            ? 'En curso'
            : data.sessions || data.rounds
              ? 'Practicada'
              : x.tips[0].tema
          return row(
            'lesson:' + x.key,
            x.key === lesson.key ? 'CircleCheck' : x.area === 'Matemáticas' ? 'ChartColumn' : 'BookOpen',
            x.title,
            text,
          )
        })
        .join('') +
      btn('close', 'Cerrar', 'outline'),
  )
}
const nav = () =>
  '<nav>' +
  join(
    [
      ['home', 'House', 'Inicio'],
      ['route', 'Map', 'Mi ruta'],
      ['stats', 'ChartNoAxesColumn', 'Progreso'],
    ].map(([a, i, t]) => btn(a, icon(i, 24) + t, a === page ? 'active' : '')),
  ) +
  '</nav>'
const header = (title) =>
  `<header><h2>${title}</h2>${btn('stats', icon('Flame', 20) + streak(), 'fire', 'aria-label="Racha"')}${btn('stats', icon('Zap', 19) + s.xp + ' XP', 'xp')}</header>`
const target = () =>
  btn('lessons', icon('BookOpen', 17) + 'Cambiar tema' + icon('ChevronDown', 14), 'target')
const homeAction = () =>
  s.run
    ? 'resume'
    : !s.guide
      ? 'strategy'
      : !s.rounds
        ? 'intro'
        : variant === 'A' && s.errors.length
          ? 'errors'
          : 'guide'
const homeText = () =>
  s.run
    ? 'Continuar'
    : !s.rounds
      ? 'Empezar ronda'
      : homeAction() === 'errors'
        ? 'Repasar errores'
        : 'Practicar de nuevo'
function home() {
  return (
    header('<span class="brand">Repásalo</span>') +
    `
 ${selector()}<section class="daily"><div class="between"><strong>Meta diaria</strong><small>${today() >= 3 ? '✓ ' + today() + ' aciertos' : today() + ' / 3 aciertos'}</small></div>${bar(today(), 3)}</section>
 <div class="between"><h3>Lección de hoy</h3>${target()}</div>
 <article class="hero">
 <div class="scene"><svg viewBox="0 0 342 155" preserveAspectRatio="none" aria-hidden="true">
 <path fill="#d9ef91" d="M0 97 Q50 66 137 106 T342 70V160H0Z"/>
 <path fill="#c6e371" d="M0 91 Q65 113 145 127 T342 95V160H0Z"/>
 <path fill="#abce52" d="M0 144 Q83 105 175 135 T342 113V160H0Z"/>
 <path fill="none" stroke="#fafbd1" stroke-width="10" d="M10 155 Q36 133 91 135 T163 118 Q172 111 146 107"/>
 <g fill="#719732"><path d="M21 120q-11-17 1-4q7-18 4 4M308 143q-12-18 0-6q6-24 5-2q15-8 0 8M98 101q-9-15 1-4q7-15 4 4"/></g></svg>
 <span class="spark a">✦</span><span class="spark b">✦</span><span class="spark c">✧</span>
 <div class="sceneText"><b>${exam}</b> ${lesson.area}<h1>${lesson.title}</h1></div>${pet(148)}</div>
 <div class="heroBody">${info('Clock3', s.run ? esc(s.run.name) + ' · ' + (s.run.index + 1) + ' de ' + s.run.total : homeAction() === 'intro' ? '7 min · 5 preguntas' : homeAction() === 'errors' ? 'Sin tiempo · Repaso' : '3 preguntas · Ruta ' + label().toLowerCase())}<p>${s.run?.end ? 'Tu ronda sigue en curso. El reloj continúa mientras estás fuera.' : homeAction() === 'errors' ? 'Vuelve a los ejercicios que se te dificultaron y resuélvelos con pistas.' : lesson.goal}</p>${homeAction() === 'strategy' ? holdButton('strategy', 'Mantén para empezar') : btn(homeAction(), homeText() + icon('ArrowRight', 19))}</div>
 </article>${online ? '<small class="notice">Tutor IA activo · Al revisar, tu respuesta se envía a OpenAI.</small>' : ''}<h3>Para practicar</h3>
 ${row('intro', 'Timer', 'Ronda con tiempo', '5 preguntas · 7 min', 'blue')}
 ${row('review', 'BookMarked', 'Mi repaso', s.errors.length + ' por corregir · ' + s.saved.length + ' guardadas', 'peach')}
 ${nav()}`
  )
}
function route() {
  const n = Object.keys(s.seenAt).length
  return (
    header('Mi ruta') +
    selector() +
    `<div class="panel"><small>${exam} · Ruta ${label().toLowerCase()}</small><h2>${lesson.title}</h2><p>${variant === 'A' ? 'Avanza una habilidad a la vez. Los errores quedan en Mi repaso.' : 'Después de un error practicarás otra variante. También volverás a habilidades que toca repasar.'}</p>${bar(n, lesson.items.length)}<small>${n} de ${lesson.items.length} ejercicios revisados</small>${target()}</div>
 <h3>Tu lección</h3>` +
    join(
      [
        ['strategy', 'Estrategia', lesson.goal],
        ['example', 'Ejemplo resuelto', lesson.example.tema],
        ['guide', 'Práctica ' + label().toLowerCase(), '3 preguntas · Con pistas'],
        ['intro', 'Ronda con tiempo', '5 preguntas · Sin ayuda'],
        ['extra', 'Práctica adicional', '3 preguntas más'],
      ].map(([a, t, d], i) =>
        row(
          a,
          [s.seen, s.example, s.guide, s.rounds, s.extra][i]
            ? 'CircleCheck'
            : ['Lightbulb', 'BookOpen', 'Pencil', 'Timer', 'ChartColumn'][i],
          t,
          d,
          i === 3 ? 'blue' : '',
        ),
      ),
    ) +
    nav()
  )
}
function compare() {
  const other = load([storage, exam, variant === 'A' ? 'B' : 'A', lesson.key].join('/'))
  const [a, b] = variant === 'A' ? [s, other] : [other, s]
  const result = (x) => (x.last ? 'Ronda ' + x.rounds + ' · ' + x.last.score + '/5' : 'Sin ronda')
  const same = a.last && b.last && a.last.ids.join() === b.last.ids.join()
  return `<h3>Comparar rutas</h3><div class="comparison">
 <div><strong>A · Guiada</strong><small>${esc(result(a))}</small></div>
 <div><strong>B · Adaptativa</strong><small>${esc(result(b))}</small></div></div>
 <small>${same ? 'Ambas rondas usaron las mismas preguntas. Repetirlas puede influir en el resultado.' : 'Compara rondas del mismo número para usar las mismas preguntas.'}</small>`
}
function stats() {
  let achievements = [
    ['Primer acierto', s.xp],
    ['Meta diaria', today() >= 3],
    ['Primera ronda', s.rounds],
    ['Tema dominado', s.wins.length >= 3],
  ]
  return (
    header('Progreso') +
    `<div class="panel"><small>${exam} · Ruta ${variant} · ${lesson.title} · Nivel ${1 + Math.floor(s.xp / 100)}</small><h1>${s.xp} XP</h1>${bar(s.xp % 100, 100)}<p>${100 - (s.xp % 100)} XP para subir de nivel</p>${info('Flame', 'Racha de ' + streak() + (streak() === 1 ? ' día' : ' días'))}</div>
 <h3>Dominio de ${lesson.title}</h3>${bar(s.wins.length, 3)}<p>${s.wins.length} de 3 días con al menos 4 de 5 aciertos en una ronda. ${s.wins.length >= 3 ? '¡Tema dominado!' : 'Vuelve otro día para consolidar lo aprendido.'}</p>
 ${compare()}<h3>Por habilidad</h3>${lesson.tips
   .map(({ tema }) => {
     const p = s.skills[tema]
     return info(
       'ChartColumn',
       tema +
         ' · ' +
         (p
           ? p.hits +
             '/' +
             p.tries +
             ' aciertos · ' +
             (p.due <= day() ? 'Repasar hoy' : 'Repaso en ' + (p.due - day()) + ' d')
           : 'Sin intentos'),
     )
   })
   .join(
     '',
   )}<small>Se cuentan también los reintentos. Los resultados se guardan por ruta, examen y tema en este navegador.</small>
 ${s.last ? row('results', 'Trophy', 'Última ronda', s.last.score + ' de 5 correctas') : ''}
 <label class="vibration"><span>Respuesta háptica<small>${vibrationAvailable ? 'Vibración al empezar y responder' : 'Este navegador no admite vibración'}</small></span><input id="haptics" type="checkbox" role="switch" ${!vibrationAvailable ? 'disabled' : profile.haptics === false ? '' : 'checked'}></label>
 <h3>Logros</h3><div class="badges">${join(achievements.map(([t, on]) => `<div class="${on ? 'won' : ''}">${icon('Medal')}${t}</div>`))}</div>
 ${row('settings', 'GraduationCap', esc(profile.uni || 'Universidad objetivo'), esc(profile.goal || 'Ingreso'))}${nav()}`
  )
}
function head(n, label) {
  return (
    `<div class="steps">${ib('home', 'ArrowLeft', 'Volver al inicio')}<div class="grow"><div class="tracks">${join([0, 1, 2, 3].map((i) => '<i class="' + (i < n ? 'done' : i === n ? 'now' : '') + '"></i>'))}</div><small>${label}</small></div></div>` +
    (n === 3
      ? ''
      : '<div class="topic"><small>' +
        exam +
        '</small> ' +
        lesson.title +
        '<span class="grow"></span>' +
        icon('GraduationCap', 19) +
        esc(profile.uni || 'Ruta ' + variant) +
        '</div>')
  )
}
function strategy() {
  return (
    head(0, 'Estrategia') +
    `<div class="title"><h1>${lesson.title}</h1>${pet(92)}</div>
 <ol>${lesson.tips.map((t) => `<li><span><strong>${t.tema}</strong> · ${t.pista}</span></li>`).join('')}</ol>
 <div class="box"><small>${lesson.ref}</small>${lesson.goal}</div>` +
    next('example')
  )
}
function example() {
  const x = lesson.example
  return (
    head(1, 'Ejemplo resuelto') +
    `<div class="box">${x.pregunta}${source(x)}</div>
 <div class="box green"><strong>${icon('CircleCheck', 18)} ${x.respuesta}</strong>${join(x.pasos.map((t) => '<p>' + t + '</p>'))}</div>` +
    next('guide')
  )
}
function figure(x) {
  if (!x.bars) return ''
  return `<div class="graph" role="img" aria-label="${x.bars.map((v, i) => `${i + 1} libros, ${v} alumnos`).join('. ')}"><small>Alumnos</small><div class="bars">${x.bars.map((v, i) => `<div>${v}<i style="height:${v * 4}px"></i><span>${i + 1}</span></div>`).join('')}</div><small>Libros leídos</small></div>`
}
const valid = (v) => !!fraction(v)
const question = (x, i) => '<div class="box">' + (i + 1) + '.　' + x.pregunta + figure(x) + '</div>'
function choices(x, v, checked) {
  if (!x.opciones)
    return `<label>Tu respuesta<input aria-label="Tu respuesta" maxlength="12" id="value" autocomplete="off" placeholder="Número o fracción" value="${esc(v || '')}" ${checked ? 'disabled' : ''}></label>${checked ? '<p>Respuesta correcta · <b>' + x.respuesta + '</b></p>' : '<small>Usa un entero, decimal o fracción como 1/2.</small>'}`
  return join(
    x.opciones.map((o, i) => {
      let cls = v === o ? 'selected' : '',
        label = ''
      if (checked && o === x.respuesta) {
        cls = 'good'
        label = 'Correcta'
      } else if (checked && v === o) {
        cls = 'bad'
        label = 'Tu respuesta'
      }
      return btn(
        'pick:' + i,
        `<b>${'ABCD'[i]}</b><span class="grow">${o}</span>${label ? '<small>' + label + '</small>' : ''}`,
        'option ' + cls,
        checked ? 'disabled' : 'aria-pressed="' + (v === o) + '"',
      )
    }),
  )
}
const bookmark = (id) =>
  ib(
    'save:' + id,
    'Bookmark',
    s.saved.includes(id) ? 'Quitar de guardadas' : 'Guardar pregunta',
  ).replace('class="ib"', 'class="ib ' + (s.saved.includes(id) ? 'marked' : '') + '"')
function feedback(x, v, review = false) {
  const ok = correct(x, v)
  return `<footer class="feedback ${ok ? 'green' : 'red'}"><strong>${icon(ok ? 'CircleCheck' : 'CircleX', 20)}${ok ? '¡Correcto!' : v ? 'Revisa tu respuesta' : 'Sin responder'}</strong><p>${esc(explain(x, v))}</p><p id="coach" aria-live="polite"></p>${source(x)}<div class="actions">${btn('tutor', icon('Sparkle') + (online ? ' Tutor IA' : ' Tutor'), 'purple')}${btn(review ? (s.errors.includes(x.id) ? 'single:' + x.id : 'results') : 'continue', review ? (s.errors.includes(x.id) ? 'Reintentar' : 'Resultados') : 'Continuar')}</div></footer>`
}
function practice() {
  let r = s.run,
    x = q(),
    v = r.answers[r.index]
  return (
    head(2, esc(r.name) + ' · ' + (r.index + 1) + ' de ' + r.total) +
    (r.reason ? '<small class="reason">' + esc(r.reason) + ' · ' + x.tema + '</small>' : '') +
    question(x, r.index) +
    choices(x, v, r.checked) +
    (r.checked
      ? feedback(x, v)
      : `<details><summary>${icon('Lightbulb')} Pista ${icon('ChevronRight', 17)}</summary><p>${x.pista}</p></details>` +
        footer(btn('check', 'Revisar respuesta', 'primary', v ? '' : 'disabled')))
  )
}
function celebration() {
  return (
    `<div class="center">${pet(196)}<h1>¡Buen trabajo!</h1><p>Terminaste la ${esc(s.finished.toLowerCase())} de ${lesson.title}.</p>${info('Zap', '+' + s.gain + ' XP · ' + today() + ' aciertos hoy')}</div>` +
    (s.errors.length
      ? row('errors', 'RotateCcw', 'Reforzar errores', s.errors.length + ' pendientes', 'peach')
      : row('intro', 'Timer', 'Sigue con una ronda', '5 preguntas · 7 min')) +
    footer(btn('intro', 'Seguir ' + icon('ArrowRight', 18)) + btn('home', 'Más tarde', 'outline'))
  )
}
function intro() {
  return (
    head(3, 'Con tiempo') +
    `<div class="center"><div class="abacus">${icon('Timer', 66)}</div><h1>${lesson.title}</h1><p>Resuelve por tu cuenta. Verás tus resultados al final.</p><small>${exam} · Ruta ${variant}</small><div class="box compact">${lesson.goal}</div></div><div class="timing">${info('Timer', '5 preguntas · 7 min')}</div>` +
    footer(holdButton('timed', 'Mantén para iniciar la ronda'))
  )
}
function clock() {
  let t = Math.max(0, Math.ceil((s.run.end - Date.now()) / 1000))
  return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0')
}
function timed() {
  let r = s.run,
    i = r.index,
    x = q()
  return (
    `<div class="between controls">${ib('exit', 'X', 'Salir de la ronda')}<div class="timer">${icon('Timer', 17)}<span id="clock">${clock()}</span></div>${bookmark(x.id)}</div>` +
    question(x, i) +
    choices(x, r.answers[i], false) +
    footer(
      btn('menu', i + 1 + '/5 ' + icon('ChevronDown', 17), 'pill') +
        btn(
          i === 4 ? 'submit' : 'forward',
          (i === 4 ? 'Entregar' : 'Siguiente pregunta') + icon('ArrowRight', 19),
        ),
    )
  )
}
function results() {
  let r = s.last,
    n = r.score
  return `<section class="result"><h2>Resultado</h2><div class="score">${n}/5${pet(90)}</div><p>${r.expired ? 'Tiempo agotado' : 'Ronda con tiempo'} · ${lesson.title}</p></section>
 <div class="numbers">${join(r.ids.map((id, i) => btn('inspect:' + i, i + 1 + '<img alt="" src="assets/Icono' + (!r.answers[i] ? 'More' : correct(banco[id], r.answers[i]) ? 'Check' : 'X') + '.svg">', correct(banco[id], r.answers[i]) ? 'green' : r.answers[i] ? 'red' : '')))}</div>
 <div class="box"><strong><img alt="" src="assets/IconoTrophy.svg">${n === 5 ? '¡Excelente!' : n >= 3 ? '¡Bien!' : 'Sigue practicando'} ${n} de 5</strong><p>${n < 5 ? 'Toca una pregunta para revisar tu respuesta y ver la solución.' : 'Acertaste todas. Vuelve otro día para reforzar el tema.'}</p></div>
 ${[
   ['Timer', 'Tiempo · ' + Math.floor(r.time / 60) + ' min ' + (r.time % 60) + ' s de 7 min'],
   ['Bar', 'Dominio · ' + s.wins.length + ' de 3 días · +' + r.gain + ' XP'],
   ['Bookmark', 'Guardadas en esta ronda · ' + r.ids.filter((id) => s.saved.includes(id)).length],
 ]
   .map(([i, t]) => '<div class="line"><img alt="" src="assets/Icono' + i + '.svg">' + t + '</div>')
   .join('')}
 ${footer(btn(n < 5 ? 'wrong' : 'extra', n < 5 ? 'Revisar errores' : 'Práctica adicional') + btn('home', 'Terminar tema', 'outline'))}`
}
let inspecting = 0
function inspect() {
  let x = banco[s.last.ids[inspecting]],
    v = s.last.answers[inspecting]
  return (
    '<div class="between controls">' +
    ib('results', 'ArrowLeft', 'Resultados') +
    'Revisión ' +
    (inspecting + 1) +
    '/5' +
    bookmark(x.id) +
    '</div>' +
    question(x, inspecting) +
    choices(x, v, true) +
    feedback(x, v, true)
  )
}
function review() {
  return (
    header('Mi repaso') +
    `<div class="panel"><h2>${s.errors.length} por corregir</h2><p>${s.errors.length ? 'Los ejercicios con más errores aparecen primero.' : 'Aquí volverán a aparecer las preguntas que se te dificulten.'}</p>${s.errors.length ? btn('errors', 'Corregir sin tiempo') : ''}</div>` +
    row('extra', 'ChartColumn', 'Práctica adicional', '3 preguntas con pistas') +
    (s.last ? row('results', 'Trophy', 'Últimos resultados', s.last.score + ' de 5 aciertos') : '') +
    '<h3>Guardadas</h3>' +
    (s.saved.length
      ? join(
          s.saved.map((id) =>
            row('single:' + id, 'Bookmark', banco[id].tema, banco[id].pregunta.slice(0, 44) + '…'),
          ),
        )
      : '<p>Usa el marcador durante la ronda para guardar preguntas.</p>') +
    nav()
  )
}
// El tutor reutiliza la misma solución tanto en práctica como en la revisión de la ronda.
const current = () => (back === 'inspect' ? banco[s.last.ids[inspecting]] : q())
const chosen = () => (back === 'inspect' ? s.last.answers[inspecting] : s.run.answers[s.run.index])
function tutor() {
  let x = current()
  return `<div class="between controls">${ib('return', 'ChevronDown', 'Cerrar tutor')}<div class="tc"><h2>Tutor ${online ? 'IA' : ''}</h2><small>${online ? 'IA configurada' : 'Guía local'}</small></div><div style="width:40px"></div></div>
 <div class="box compact"><small>${x.tema}</small>${x.pregunta}${figure(x)}<br><b>Tu respuesta · ${esc(chosen() || 'En blanco')}</b>${source(x)}</div>
 ${join(chat.map(([who, t]) => '<div class="bubble ' + who + '">' + esc(t) + '</div>'))}
 ${waiting ? '<p>Preparando explicación…</p>' : ''}
 <footer class="chat">${waiting ? '' : join(['Paso a paso', 'Otra explicación', 'Mi error', 'Practicar'].map((t, i) => btn('ask:' + i, t, 'outline')))}
 <small>${online ? 'Se envía tu duda a OpenAI. Evita datos personales.' : 'Sin IA · Soluciones preparadas para este ejercicio.'}</small><form><input maxlength="350" aria-label="Pregunta al tutor" placeholder="Pregunta sin datos personales…" required ${waiting ? 'disabled' : ''}>${btn('send', icon('Send'), 'purple', 'aria-label="Enviar"')}</form></footer>`
}
function local(x, v, m) {
  if (/pista|otra|fácil|sencill/i.test(m)) return x.pista + ' ' + x.pasos[0]
  if (/error|incorrect|equivo/i.test(m))
    return (correct(x, v) ? 'Tu respuesta es correcta. ' : '') + explain(x, v) + ' ' + x.pista
  return x.pasos.map((t, i) => i + 1 + '. ' + t).join('\n\n')
}
let coaching
function coach(x, v, message, history = []) {
  return fetch('/tutor', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: x.id, value: v || '', message, history }),
    signal: AbortSignal.timeout(20000),
  })
    .then((res) => {
      if (!res.ok) throw Error()
      return res.json()
    })
    .then((data) => 'Tutor IA · ' + data.text)
    .catch(() => null)
}
function autoCoach(x, v) {
  if (!online) return
  const box = $('#coach')
  box.textContent = 'El tutor está preparando una explicación…'
  const promise = coach(x, v, 'Ayúdame a entender mi respuesta y a comprobar el método.')
  coaching = { x, v, promise }
  promise.then((text) => {
    if (!box.isConnected) return
    box.textContent = text || 'IA no disponible. Se muestra la solución local.'
    app.scrollTop = app.scrollHeight
  })
}
async function ask(m, opening = false) {
  if (waiting || !m.trim()) return
  const x = current(),
    v = chosen(),
    messages = chat
  const history = messages.slice(-4)
  if (!opening) messages.push(['me', m])
  waiting = true
  render()
  let answer
  if (online) {
    const previous = opening && back === 'practice' && coaching?.x === x && coaching.v === v
    answer = await (previous ? coaching.promise : coach(x, v, m, history))
  }
  if (messages !== chat) return
  const prefix = online ? 'IA no disponible. Guía local · ' : 'Guía local · '
  messages.push(['bot', answer || prefix + local(x, v, m)])
  waiting = false
  if (page === 'tutor') render()
}
// Mantener pulsado funciona con ratón, tacto, Enter y espacio.
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let pressing = null
const holdMs = 650
function cancelHold() {
  if (!pressing) return
  clearTimeout(pressing.timer)
  pressing.button.classList.remove('holding')
  pressing = null
}
function beginHold(button, pointer, key) {
  if (pressing) return
  button.style.setProperty('--duration', holdMs + 'ms')
  button.classList.add('holding')
  pressing = {
    button,
    pointer,
    key,
    timer: setTimeout(() => {
      cancelHold()
      if (button.isConnected) {
        pulse(28)
        action(button.dataset.act)
      }
    }, holdMs),
  }
}
document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('.hold')
  if (!b || !e.isPrimary || e.button !== 0) return
  b.setPointerCapture(e.pointerId)
  beginHold(b, e.pointerId)
})
document.addEventListener('pointermove', (e) => {
  if (pressing?.pointer !== e.pointerId) return
  const r = pressing.button.getBoundingClientRect()
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    cancelHold()
})
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  document.addEventListener(event, (e) => {
    if (pressing?.pointer === e.pointerId) cancelHold()
  })
}
document.addEventListener('contextmenu', (e) => {
  if (e.target.closest('.hold')) e.preventDefault()
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') cancelHold()
  if (!e.target.closest('.hold') || ![' ', 'Enter'].includes(e.key)) return
  e.preventDefault()
  if (!e.repeat) beginHold(e.target.closest('.hold'), null, e.key)
})
document.addEventListener('keyup', (e) => {
  if (pressing?.key === e.key) cancelHold()
})
document.addEventListener('focusout', (e) => {
  if (pressing?.button === e.target) cancelHold()
})
window.addEventListener('blur', cancelHold)
document.addEventListener('visibilitychange', cancelHold)
function render() {
  cancelHold()
  const views = {
    home,
    route,
    stats,
    strategy,
    example,
    practice,
    celebration,
    intro,
    timed,
    results,
    inspect,
    review,
    tutor,
  }
  app.className = page
  app.innerHTML =
    (temporary
      ? '<small role="alert">Sin almacenamiento disponible. El avance es temporal.</small>'
      : '') + views[page]()
  if (page === 'route') {
    for (const row of app.querySelectorAll(
      '[data-act="strategy"],[data-act="guide"],[data-act="extra"]',
    )) {
      row.classList.add('hold')
      row.querySelector('small').textContent = 'Mantén para empezar'
    }
  }
  app.scrollTop = page === 'tutor' ? app.scrollHeight : 0
}
function go(to) {
  const prev = page
  dialog.close()
  page = to
  save()
  render()
  if (reduced.matches) return
  const tabs = ['home', 'route', 'stats']
  const shift =
    to === 'tutor'
      ? 'translateY(22px)'
      : tabs.includes(to) || prev === 'tutor'
        ? 'translateX(-10px)'
        : 'translateX(15px)'
  for (const el of app.children) {
    if (el.matches('nav') || (prev === to && el.matches('.controls,.topic,.steps'))) continue
    el.animate(
      [
        { opacity: 0.24, transform: shift },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 310, easing: 'cubic-bezier(.2,.78,.24,1)' },
    )
  }
}
function popup(html) {
  dialog.innerHTML = html
  if (!dialog.open) dialog.showModal()
}
const sorted = (ids) => [...ids].sort((a, b) => (s.counts[b] || 0) - (s.counts[a] || 0))
function appendItem(r) {
  const item = nextItem(lesson.items, variant, s, r.ids, day())
  r.ids.push(item.id)
  r.reason = item.reason
}
function start(ids, name, mode) {
  const r = (s.run = { ids, name, mode, total: ids.length || 3, index: 0, answers: [], base: s.xp })
  if (!ids.length) appendItem(r)
  if (mode === 'timed') r.end = Date.now() + 420000
  go(mode === 'timed' ? 'timed' : 'practice')
}
function finish() {
  finishRound(s, banco, day(Math.min(Date.now(), s.run.end)), Date.now())
  go('results')
}
function switchTo(newExam, newRoute, id) {
  if (s.run?.end && Date.now() >= s.run.end)
    finishRound(s, banco, day(Math.min(Date.now(), s.run.end)), Date.now())
  save()
  exam = newExam
  variant = newRoute
  selectLesson(id)
  go('home')
}
function settings() {
  const select = (id, opts) =>
    '<select id="' +
    id +
    '">' +
    opts
      .map((t) => '<option ' + (t === profile[id] ? 'selected' : '') + '>' + t + '</option>')
      .join('') +
    '</select>'
  popup(
    '<h2>Mi objetivo</h2><label>Universidad' +
      select('uni', ['UAA', 'UANL', 'Anáhuac', 'Ibero', 'Tec de Monterrey', 'UDEM']) +
      '</label><label>Meta' +
      select('goal', ['Ingreso', 'Mejorar mi puntaje', 'Aspirar a una beca']) +
      '</label><p>La universidad aparece en la lección y la meta se guarda en Progreso. Confirma el examen de tu programa en su convocatoria.</p>' +
      btn('apply', 'Guardar') +
      btn('close', 'Cancelar', 'outline'),
  )
}
function action(a) {
  let [act, arg] = a.split(':'),
    i = Number(arg),
    r = s.run
  dialog.close()
  if (r?.end && Date.now() >= r.end) return finish()
  if (['forward', 'jump', 'submit'].includes(act) && $('#value') && !$('#value').reportValidity()) return
  if (r && ['guide', 'timed', 'errors', 'extra', 'single'].includes(act)) {
    return popup(
      '<h2>Hay una práctica en curso</h2><p>Si empiezas otra, perderás el avance pendiente.</p>' +
        btn('resume', 'Continuar práctica') +
        btn('replace:' + a, 'Empezar otra', 'outline'),
    )
  }
  switch (act) {
    case 'replace':
      s.run = null
      return action(a.slice(8))
    case 'settings':
      return settings()
    case 'lessons':
      return chooseLesson()
    case 'lesson':
      return switchTo(exam, variant, arg)
    case 'switch':
      return switchTo(exam, arg, lesson.key)
    case 'apply':
      profile.uni = $('#uni').value
      profile.goal = $('#goal').value
      return go(page)
    case 'close':
      return
    case 'strategy':
      s.seen = true
      break
    case 'example':
      s.example = true
      break
    case 'guide':
      return start([], 'Práctica ' + label().toLowerCase(), 'guide')
    case 'extra':
      return start([], 'Práctica adicional', 'extra')
    case 'errors':
      return start(sorted(s.errors), 'Corrección', 'errors')
    case 'single':
      return start([arg], 'Práctica', 'single')
    case 'resume':
      return go(r.end ? 'timed' : 'practice')
    case 'pick': {
      if (r.answers[r.index] !== q().opciones[i]) pulse(10)
      r.answers[r.index] = q().opciones[i]
      save()
      app.querySelectorAll('.option').forEach((el, j) => {
        el.classList.toggle('selected', i === j)
        el.setAttribute('aria-pressed', String(i === j))
      })
      const check = app.querySelector('[data-act="check"]')
      if (check) check.disabled = false
      return
    }
    case 'check':
      if (r.checked || !r.answers[r.index]) return
      pulse(correct(q(), r.answers[r.index]) ? 22 : [16, 55, 16])
      record(s, q(), r.answers[r.index], day())
      r.checked = true
      save()
      render()
      app.scrollTop = app.scrollHeight
      autoCoach(q(), r.answers[r.index])
      return
    case 'continue':
      coaching = null
      r.checked = false
      if (++r.index < r.total) {
        if (r.index === r.ids.length) appendItem(r)
        return go('practice')
      }
      s.sessions++
      if (['guide', 'extra'].includes(r.mode)) s[r.mode] = true
      s.finished = r.name
      s.gain = s.xp - r.base
      s.run = null
      return go('celebration')
    case 'timed':
      return start(round(lesson.items, s.rounds), 'Ronda', 'timed')
    case 'exit':
      return popup(
        '<h2>¿Salir de la ronda?</h2><p>El reloj seguirá corriendo. Puedes volver desde Inicio.</p>' +
          btn('close', 'Seguir aquí') +
          btn('home', 'Salir', 'outline'),
      )
    case 'forward':
      r.index++
      return go('timed')
    case 'jump':
      r.index = i
      return go('timed')
    case 'menu':
      return popup(
        '<h2>Preguntas de la ronda</h2>' +
          join(
            r.ids.map((id, j) =>
              row(
                'jump:' + j,
                s.saved.includes(id) ? 'Bookmark' : r.answers[j] ? 'CircleCheck' : 'Pencil',
                'Pregunta ' + (j + 1),
                r.answers[j] ? 'Contestada' : 'Sin responder',
              ),
            ),
          ) +
          btn('close', 'Volver', 'outline'),
      )
    case 'save':
      s.saved = s.saved.includes(arg) ? s.saved.filter((id) => id !== arg) : [...s.saved, arg]
      save()
      return render()
    case 'submit': {
      let missing = 5 - r.answers.filter(Boolean).length
      if (!missing) return finish()
      return popup(
        '<h2>¿Entregar la ronda?</h2><p>Te quedan ' +
          missing +
          ' sin responder. Contarán como errores.</p>' +
          btn('menu', 'Revisar preguntas') +
          btn('finish', 'Entregar de todos modos', 'outline'),
      )
    }
    case 'finish':
      return finish()
    case 'wrong':
      inspecting = s.last.ids.findIndex((id, j) => !correct(banco[id], s.last.answers[j]))
      return go('inspect')
    case 'inspect':
      inspecting = i
      break
    case 'tutor':
      back = page
      chat = []
      waiting = false
      go('tutor')
      return ask('Explica mi respuesta paso a paso.', true)
    case 'return':
      return go(back)
    case 'ask':
      if (i === 3) {
        const x = current(),
          other = lesson.items
            .filter((o) => o.id !== x.id && o.tema === x.tema)
            .sort((a, b) => (s.seenAt[a.id] || 0) - (s.seenAt[b.id] || 0))[0]
        return popup(
          '<h2>Otro ejercicio del banco</h2><p>' +
            other.tema +
            ' · ' +
            other.pregunta +
            '</p>' +
            btn('single:' + other.id, 'Practicar') +
            btn('close', 'Volver', 'outline'),
        )
      }
      return ask(['Paso a paso', 'Otra explicación', '¿En qué estuvo mi error?'][i])
    case 'send':
      return
  }
  go(act)
}
document.addEventListener('click', (e) => {
  let b = e.target.closest('[data-act]')
  if (!b) return
  if (b.classList.contains('hold') && (e.detail > 0 || pressing)) return
  action(b.dataset.act)
})
document.addEventListener('submit', (e) => {
  e.preventDefault()
  ask(e.target.querySelector('input').value)
})
document.addEventListener('change', (e) => {
  if (e.target.id === 'exam') switchTo(e.target.value, variant, lesson.key)
})
document.addEventListener('input', (e) => {
  let el = e.target
  if (el.id === 'haptics') {
    profile.haptics = el.checked
    save()
    if (el.checked) pulse(18)
    return
  }
  if (el.id !== 'value') return
  if (s.run?.end && Date.now() >= s.run.end) return finish()
  let v = el.value.trim()
  s.run.answers[s.run.index] = valid(v) ? v : ''
  el.setCustomValidity(valid(v) || !v ? '' : 'Usa un número o una fracción.')
  let b = $('[data-act=check]')
  if (b) b.disabled = !valid(v)
  save()
})
setInterval(() => {
  if (!s.run?.end) return
  if (Date.now() >= s.run.end) finish()
  else if ($('#clock')) $('#clock').textContent = clock()
}, 500)
save()
if (location.protocol.startsWith('http'))
  fetch('/mode')
    .then((r) => r.json())
    .then((m) => {
      online = m.online
      if (online && page === 'home' && !pressing) render()
    })
    .catch(() => {})
render()
