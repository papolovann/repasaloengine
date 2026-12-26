// El mismo evaluador se usa en el navegador y en el servidor del tutor.
export function fraction(value) {
  const text = String(value ?? '')
    .trim()
    .replace(',', '.')
  if (text.length > 12 || !/^-?(?:\d+\/[1-9]\d*|\d+|\d*\.\d+)$/.test(text)) return null
  if (text.includes('/')) return text.split('/').map(BigInt)
  const decimals = text.split('.')[1]?.length || 0
  return [BigInt(text.replace('.', '')), 10n ** BigInt(decimals)]
}

export function correct(item, value) {
  if (item.opciones) return value === item.respuesta
  const given = fraction(value)
  const [n, d] = fraction(item.respuesta)
  return !!given && given[0] * d === given[1] * n
}

export function explain(item, value) {
  if (!value) return 'Quedó en blanco. ' + item.pista
  if (!correct(item, value)) {
    const error = item.errores[value]
    return (error ? error + ' ' : '') + item.pasos.join(' ')
  }
  return item.pasos.join(' ')
}

export function initial() {
  return {
    xp: 0,
    days: [],
    earned: [],
    errors: [],
    counts: {},
    saved: [],
    wins: [],
    rounds: 0,
    skills: {},
    seenAt: {},
    attempts: 0,
    sessions: 0,
    run: null,
  }
}

export function record(state, item, value, day) {
  const { id, tema } = item
  const skill = (state.skills[tema] ??= { tries: 0, hits: 0, streak: 0 })
  state.seenAt[id] = ++state.attempts
  skill.tries++
  if (!state.days.includes(day)) state.days.push(day)
  if (correct(item, value)) {
    const tag = day + '/' + id
    if (!state.earned.includes(tag)) {
      state.earned.push(tag)
      state.xp += 10
    }
    state.errors = state.errors.filter((k) => k !== id)
    skill.hits++
    if (skill.lastDay !== day || !skill.streak) skill.streak++
    skill.due = day + [1, 3, 7, 14][Math.min(3, skill.streak - 1)]
  } else {
    state.counts[id] = (state.counts[id] || 0) + 1
    if (!state.errors.includes(id)) state.errors.push(id)
    skill.streak = 0
    skill.due = day
  }
  skill.lastDay = day
}

// A sigue el orden de la lección. B recalcula después de cada respuesta.
// Cada sesión usa tres preguntas. Los empates conservan el orden del banco.
export function nextItem(items, route, state, used, day) {
  const available = items.filter((x) => !used.includes(x.id))
  if (!available.length) return null
  const history = used.map((id) => items.find((x) => x.id === id))
  const previous = history.at(-1)
  const retry = previous && state.errors.includes(previous.id)
  function priority(x) {
    if (route === 'A') return x.slot === used.length % 3 ? 0 : 1
    const progress = state.skills[x.tema]
    const repeats = history.filter((item) => item.tema === x.tema).length
    if (repeats >= 2) return 6
    if (retry && x.tema === previous.tema) return 0
    if (progress?.due <= day) return 1
    if (!progress) return 2
    return 3 + progress.hits / progress.tries
  }
  const age = (x) => state.seenAt[x.id] || 0
  const item = available.sort((a, b) => priority(a) - priority(b) || age(a) - age(b))[0]
  const reason =
    route === 'A'
      ? 'Paso ' + (used.length + 1)
      : priority(item) === 0
        ? 'Refuerzo tras el error'
        : priority(item) === 1
          ? 'Repaso pendiente'
          : priority(item) === 2
            ? 'Habilidad nueva'
            : 'Consolidación'
  return { id: item.id, reason }
}

// En la ronda ambas rutas reciben la misma serie para el mismo número de ronda.
export function round(items, index) {
  const groups = [0, 1, 2].map((slot) => items.filter((x) => x.slot === slot))
  return Array.from({ length: 5 }, (_, i) => {
    const group = groups[(i + index) % 3]
    return group.at(-1 - ((index + Math.floor(i / 3)) % group.length)).id
  })
}

export function finishRound(state, bank, day, now) {
  const r = state.run
  if (!r?.end) return
  let score = 0
  r.ids.forEach((id, i) => {
    record(state, bank[id], r.answers[i], day)
    if (correct(bank[id], r.answers[i])) score++
  })
  if (score >= 4 && !state.wins.includes(day) && state.wins.length < 3) state.wins.push(day)
  state.last = {
    ...r,
    expired: now >= r.end,
    score,
    gain: state.xp - r.base,
    time: Math.min(420, Math.max(0, 420 - Math.ceil((r.end - now) / 1000))),
  }
  state.run = null
  state.rounds++
}
