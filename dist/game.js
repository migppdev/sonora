const $ = (id) => document.getElementById(id)
const sharps = t(
  'C C♯ D D♯ E F F♯ G G♯ A A♯ B',
  'Do Do♯ Re Re♯ Mi Fa Fa♯ Sol Sol♯ La La♯ Si',
).split(' ')
const flats = t(
  'C D♭ D E♭ E F G♭ G A♭ A B♭ B',
  'Do Re♭ Re Mi♭ Mi Fa Sol♭ Sol La♭ La Si♭ Si',
).split(' ')
const naturals = [0, 2, 4, 5, 7, 9, 11]
let names = sharps,
  level = 1,
  plays = 0
const keys = names.map((n, i) => {
  const b = document.createElement('button')
  b.textContent = n
  if (n.includes('♯')) {
    b.className = 'black'
    b.style.left =
      (([1, 3, 6, 8, 10].indexOf(i) + (i < 5 ? 1 : 2)) * 100) / 7 + '%'
    b.ariaLabel = n.replace('♯', t(' sharp', ' sostenido'))
  }
  b.onclick = () => (scaleMode ? enterNote(i) : guess(i))
  $('keys').append(b)
  return b
})
;[
  6, 10, 19, 12, 24, 38, 21, 32, 49, 56, 31, 17, 26, 13, 9, 21, 37, 24, 44, 32,
  18, 24, 12, 9, 16, 7, 5,
].forEach((h, i) => {
  const bar = document.createElement('i')
  bar.style.cssText = 'height:' + h + 'px;animation-delay:-' + i * 0.137 + 's'
  $('wave').append(bar)
})
let chord = false,
  selection = 0,
  target,
  quality,
  heard,
  answered,
  round,
  total,
  exact,
  ctx,
  master,
  voice,
  version = 0,
  timer
let scaleMode = false
let liveMode = false
const cache = {}
const dialog = document.querySelector('dialog')
function modal(html, label, fn) {
  $('content').innerHTML = html
  $('confirm').textContent = label
  $('confirm').onclick = () => {
    dialog.close()
    fn?.()
  }
  dialog.showModal()
}
$('close').onclick = () => dialog.close()
$('help').onclick = () =>
  modal(
    t(
      '<h2>How to play</h2><p>Choose an instrument and tap <b>Listen</b>. Advanced uses two octaves for notes, four chord types for chords and one replay per round. Easy uses natural notes and major chords.</p><p>In <b>Notes</b>, tap the key you heard. In <b>Chords</b>, choose the chord type and tap the root note.</p><p>Earn 100 points for a perfect match. Lose 15 for each semitone away within the octave and 30 for a wrong chord type or octave. Scores start at zero and never go negative.</p><p>Each game has 10 rounds. Switching modes starts a new game.</p><p><small>Samples from <a href="https://github.com/nbrosowsky/tonejs-instruments">Tone.js Instruments</a>, trimmed and normalized under <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>.</small></p>',
      '<h2>Cómo jugar</h2><p>Elige un instrumento y pulsa <b>Escuchar</b>. En avanzado hay dos octavas para notas, cuatro tipos de acordes y una repetición por ronda. En fácil solo hay notas naturales y acordes mayores.</p><p>En <b>Notas</b>, pulsa la tecla que has oído. En <b>Acordes</b>, selecciona el tipo de acorde y pulsa la nota fundamental del acorde.</p><p>Un acierto suma 100 puntos. Se restan 15 por cada semitono de distancia dentro de la octava y 30 si fallas el tipo de acorde o la octava. El mínimo es 0.</p><p>Juega 10 rondas por modo. Cambiar de modo inicia otra partida.</p><p><small>Muestras de <a href="https://github.com/nbrosowsky/tonejs-instruments">Tone.js Instruments</a>, recortadas y normalizadas bajo <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>.</small></p>',
    ),
    t('Got it', 'Entendido'),
  )
function stop() {
  version++
  silencePiano()
  voice?.disconnect()
  clearTimeout(timer)
  $('wave').className = ''
}
function load(file) {
  if (!cache[file])
    cache[file] = fetch(file)
      .then((r) => r.arrayBuffer())
      .then((a) => ctx.decodeAudioData(a))
      .catch((e) => {
        delete cache[file]
        throw e
      })
  return cache[file]
}
let referenceAudio
function output(sounds) {
  master.gain.value = $('volume').value / 100
  voice = ctx.createGain()
  voice.connect(master)
  return scheduleSounds(sounds, ctx.currentTime + 0.015)
}
function replayAnswer() {
  stop()
  const id = version
  const started = (sounds) => {
    if (version !== id) return
    const duration = output(sounds)
    $('wave').className = 'live'
    timer = setTimeout(() => ($('wave').className = ''), duration * 1000)
  }
  const failed = () => {
    if (version === id)
      $('hint').textContent += t(
        ' · Audio unavailable',
        ' · Audio no disponible',
      )
  }
  try {
    if (referenceAudio && ctx.state !== 'closed') {
      if (ctx.state !== 'running') ctx.resume().catch(failed)
      started(referenceAudio)
    } else {
      play()
    }
  } catch {
    failed()
  }
}
function limited() {
  if (scaleMode)
    return answered || plays >= 3 || playingScale || take.length > 0
  return !liveMode && level === 2 && !answered && plays >= 2
}
async function play() {
  if ((readingMode && !answered) || limited()) return
  if (answered && referenceAudio && !chord && !liveMode) return replayAnswer()
  if (liveMode) {
    pauseInput()
    $('question').textContent = t('Play the note', 'Toca la nota')
    $('hint').textContent = t('Getting the note ready…', 'Preparando la nota…')
  }
  stop()
  const id = version
  if (scaleMode) beginListening()
  try {
    if (!ctx || ctx.state === 'closed') {
      ctx = new AudioContext()
      master = null
    }
    if (!master) {
      master = ctx.createGain()
      master.connect(ctx.destination)
    }
    await ctx.resume()
    const inst = readingMode ? 'piano' : $('instrument').value
    const tones = referenceTones()
    const [sounds, keyboard] = await Promise.all([
      Promise.all(tones.map((note) => sample(inst, note))),
      scaleMode
        ? Promise.all(
            Array.from({ length: 24 }, (_, note) => sample('piano', note)),
          )
        : null,
    ])
    if (version !== id) return
    if (!scaleMode && !chord && !liveMode) referenceAudio = sounds
    const duration = output(sounds)
    if (scaleMode) {
      pianoBank = keyboard
      plays++
      renderTake()
      $('wave').className = 'live'
      timer = setTimeout(() => {
        if (id === version) finishListening()
      }, duration * 1000)
      return
    }
    if (liveMode) {
      $('wave').className = 'live'
      $('hint').textContent = t(
        'Listen and wait for your turn…',
        'Escucha y espera tu turno…',
      )
      $('action').textContent = t('Replay', 'Repetir')
      timer = setTimeout(() => {
        if (id === version) listen()
      }, 2200)
      return
    }
    heard = true
    plays++
    $('wave').className = 'live'
    $('action').textContent = t('Replay', 'Repetir')
    if (limited()) {
      $('play').disabled = true
      $('action').textContent = t('No replays', 'Sin repeticiones')
    }
    if (!answered)
      $('hint').textContent =
        chord && level === 0
          ? t(
              'Tap the root of the major chord.',
              'Pulsa la fundamental del acorde mayor.',
            )
          : chord
            ? t(
                'Select the chord type and tap the root note.',
                'Elige el tipo y pulsa la fundamental.',
              )
            : t('Tap the key you heard.', 'Elige la tecla que has oído.')
    if (!answered && !chord && level === 2) $('hint').textContent = octaveHint

    timer = setTimeout(() => ($('wave').className = ''), duration * 1000)
  } catch (e) {
    if (version === id) {
      if (scaleMode) {
        playingScale = false
        renderTake()
      }
      if (answered) {
        $('hint').textContent += t(
          ' · Audio unavailable',
          ' · Audio no disponible',
        )
        return
      }
      if (liveMode) $('action').textContent = t('Retry', 'Reintentar')
      $('hint').textContent = t(
        'Playback failed. Please try again.',
        'No se pudo reproducir. Inténtalo de nuevo.',
      )
    }
  }
}
$('volume').oninput = () => {
  if (master) master.gain.value = $('volume').value / 100
}
$('play').onclick = play
$('instrument').onchange = () => {
  referenceAudio = null
  if (liveMode) {
    if (stream && !answered) play()
  } else if (heard && !scaleMode) play()
}
$('instrument').onchange()
const types = [...$('quality').children]
function setType(m) {
  selection = m
  types.forEach((b, i) => {
    b.classList.toggle('on', i === m)
    b.setAttribute('aria-pressed', i === m)
  })
}
types.forEach((b, i) => (b.onclick = () => setType(i)))
const chordIntervals = [
  [0, 4, 7],
  [0, 3, 7],
  [0, 3, 6],
  [0, 4, 7, 10],
]
const labels = t(
  ['Major', 'Minor', 'Diminished', 'Dominant 7th'],
  ['Mayor', 'Menor', 'Disminuido', '7ª dominante'],
)
const octaveHint = t(
  'Choose an octave, then tap a key.',
  'Elige la octava y pulsa una tecla.',
)
const scales = [
  [t('Major', 'Mayor'), [0, 2, 4, 5, 7, 9, 11, 12]],
  [t('Natural minor', 'Menor natural'), [0, 2, 3, 5, 7, 8, 10, 12]],
  [t('Harmonic minor', 'Menor armónica'), [0, 2, 3, 5, 7, 8, 11, 12]],
  [t('Dorian', 'Dórica'), [0, 2, 3, 5, 7, 9, 10, 12]],
  [t('Lydian', 'Lidia'), [0, 2, 4, 6, 7, 9, 11, 12]],
  [t('Mixolydian', 'Mixolidia'), [0, 2, 4, 5, 7, 9, 10, 12]],
]
async function sample(instrument, note) {
  const bases =
    instrument === 'guitar-acoustic' ? [0, 4, 7, 12] : [0, 4, 7, 12, 16, 19]
  const base = bases.reduce((a, b) =>
    Math.abs(a - note) < Math.abs(b - note) ? a : b,
  )
  const file =
    instrument +
    { 0: 'C', 4: 'E', 7: 'G' }[base % 12] +
    (base < 12 ? 4 : 5) +
    '.mp3'
  return [await load(file), 2 ** ((note - base) / 12)]
}
function scheduleSounds(sounds, now) {
  const step = scaleMode ? 0.36 : 0
  const length = scaleMode ? 0.72 : 1.82
  sounds.forEach(([buffer, rate], i) => {
    const src = ctx.createBufferSource()
    src.buffer = buffer
    src.playbackRate.value = rate
    const gain = ctx.createGain()
    const at = now + i * step
    const duration = scaleMode && i < sounds.length - 1 ? step + 0.035 : length
    const volume = scaleMode ? 1 : 1 / sounds.length
    gain.gain.setValueAtTime(volume, at)
    gain.gain.setValueAtTime(volume, at + duration - (scaleMode ? 0.09 : 0.5))
    gain.gain.linearRampToValueAtTime(0, at + duration)
    src.connect(gain)
    gain.connect(voice)
    src.start(at)
    src.stop(at + duration + 0.02)
  })
  return (sounds.length - 1) * step + length + 0.015
}
function referenceTones() {
  if (readingMode) return [staffSemitones(readingNote)]
  if (scaleMode) return scales[quality][1].map((offset) => target + offset)
  return chord
    ? chordIntervals[quality].map((offset) => target + offset)
    : [target]
}
function spellKeys() {
  keys.forEach((b, i) => {
    b.textContent = b.classList.contains('inactive') ? '' : names[i]
    b.ariaLabel = names[i]
      .replace('♯', t(' sharp', ' sostenido'))
      .replace('♭', t(' flat', ' bemol'))
  })
  $('notation').innerHTML = names === sharps ? '<b>♯</b> / ♭' : '♯ / <b>♭</b>'
  $('notation').ariaLabel =
    names === sharps
      ? t('Use flats', 'Usar bemoles')
      : t('Use sharps', 'Usar sostenidos')
}
$('notation').onclick = () => {
  names = names === sharps ? flats : sharps
  spellKeys()
  if (liveMode) renderAttempts()
  if (scaleMode) renderTake()
}
function prepare() {
  referenceAudio = null
  document.body.classList.remove('reading-answered')
  stop()
  heard = answered = false
  plays = 0
  $('play').disabled = false
  $('notation').disabled = false
  target =
    level === 0
      ? naturals[Math.floor(Math.random() * 7)]
      : Math.floor(
          Math.random() * (level === 2 && !chord && !scaleMode ? 24 : 12),
        )
  const pool = [
    t('7 natural notes', '7 notas naturales'),
    chord
      ? t('Major and minor', 'Mayores y menores')
      : t('12 notes', '12 notas'),
    chord
      ? t('4 chord types · 12 roots', '4 tipos de acorde · 12 fundamentales')
      : t('24 notes · C4–B5', '24 notas · Do4–Si5'),
  ][level]
  const rule = liveMode
    ? level === 2
      ? t('Match the octave', 'Octava exacta')
      : t('Any octave', 'Cualquier octava')
    : level === 2
      ? t('One replay per round', 'Una repetición por ronda')
      : t('Unlimited replays', 'Repeticiones ilimitadas')
  $('rules').textContent = pool + ' · ' + rule
  if (chord && level === 0)
    $('rules').textContent = t(
      '7 natural roots · Major chords only · Unlimited replays',
      '7 fundamentales naturales · Solo acordes mayores · Repeticiones ilimitadas',
    )
  const count = scaleMode ? [2, 4, 6][level] : [1, 2, 4][level]
  if (scaleMode)
    $('rules').textContent =
      count +
      t(' scale types · ', ' tipos de escala · ') +
      (level === 0 ? 7 : 12) +
      t(' tonics · 8 notes', ' tónicas · 8 notas')
  $('quality').hidden =
    liveMode || scaleMode || (chord ? level === 0 : level !== 2)
  quality = chord || scaleMode ? Math.floor(Math.random() * count) : 0
  types.forEach((b, i) => {
    b.hidden = i >= (chord || scaleMode ? count : 2)
    b.textContent = scaleMode
      ? scales[i][0]
      : chord
        ? labels[i]
        : t('Octave ', 'Octava ') + (4 + i)
    b.classList.remove('solution')
  })
  $('round').textContent = round
  $('progress').innerHTML =
    '<i class="done"></i>'.repeat(round - 1) +
    '<i class="current"></i>' +
    '<i></i>'.repeat(10 - round)
  $('question').textContent = chord
    ? t('Which chord is it?', '¿Qué acorde suena?')
    : t('Which note is it?', '¿Qué nota suena?')
  $('hint').textContent =
    chord && level === 0
      ? t(
          'Tap the root of the major chord.',
          'Pulsa la fundamental del acorde mayor.',
        )
      : chord
        ? t(
            'Listen, then choose the chord type and root note.',
            'Escucha y elige el tipo y la nota fundamental.',
          )
        : t(
            'Listen to the sound and choose a key.',
            'Escucha el sonido y elige una tecla.',
          )
  $('action').textContent = t('Listen', 'Escuchar')
  $('result').hidden = true
  keys.forEach((b, i) => {
    b.classList.remove('right', 'wrong')
    b.disabled = !scaleMode && level === 0 && !naturals.includes(i)
    b.classList.toggle('inactive', b.disabled)
  })
  spellKeys()
  if (level === 2 && !chord) $('hint').textContent = octaveHint
  types.forEach((b) => (b.disabled = false))
  setType(0)
  $('practice').hidden = !scaleMode
  if (scaleMode) resetTake()
  if (liveMode) prepareMic()
  if (readingMode) prepareReading()
}
function start(mode) {
  $('play').hidden = false
  chord = mode
  round = 1
  total = exact = 0
  $('points').textContent = 0
  $('quality').hidden = !mode
  ;[$('notes'), $('chords')].forEach((b, i) => {
    b.classList.toggle('on', !!i === mode)
    b.setAttribute('aria-pressed', !!i === mode)
  })
  prepare()
}
function restart(mode) {
  if (
    answered ||
    round > 1 ||
    (liveMode && tries.length) ||
    (scaleMode && plays)
  )
    modal(
      t(
        '<h2>Start over?</h2><p>You will lose your current score.</p>',
        '<h2>¿Empezar de nuevo?</h2><p>Perderás los puntos de esta partida.</p>',
      ),
      t('New game', 'Nueva partida'),
      () => start(mode),
    )
  else start(mode)
}
$('reset').onclick = () => restart(chord)
$('notes').onclick = () => chord && restart(false)
$('chords').onclick = () => !chord && restart(true)
function score(d, error) {
  return Math.max(0, 100 - 15 * Math.min(d, 12 - d) - (error ? 30 : 0))
}
function guess(i) {
  if (answered) return
  if (!heard && !readingMode) {
    $('hint').textContent = t(
      'Tap Listen before answering.',
      'Pulsa Escuchar antes de responder.',
    )
    $('play').focus()
    return
  }
  answered = true
  if (readingMode) document.body.classList.add('reading-answered')
  if (!chord && !liveMode && !scaleMode) replayAnswer()
  $('play').disabled = false
  $('action').textContent = t('Replay', 'Repetir')
  const root = target % 12
  const expected = chord ? quality : Math.floor(target / 12)
  const pts = score(Math.abs(i - root), selection !== expected)
  $('notation').disabled = true
  if (!$('quality').hidden) types[expected].classList.add('solution')
  total += pts
  if (pts === 100) exact++
  $('points').textContent = total
  const answer = readingMode
    ? readingAnswer()
    : names[root] +
      (chord
        ? ' ' + labels[quality].toLowerCase()
        : level === 2
          ? 4 + expected
          : '')
  $('question').textContent =
    pts === 100
      ? t('Correct!', '¡Correcto!')
      : pts >= 70
        ? t('So close!', '¡Casi!')
        : t('It was ', 'Era ') + answer
  $('hint').textContent =
    (pts >= 70 ? answer + ' · ' : '') + '+' + pts + t(' points', ' puntos')
  keys[i].classList.add(i === root ? 'right' : 'wrong')
  if (i !== root) keys[root].classList.add('right')
  ;[...keys, ...types].forEach((b) => (b.disabled = true))
  $('result').hidden = false
  $('next').textContent =
    round === 10
      ? t('See results', 'Ver resultado')
      : t('Next round', 'Siguiente ronda')
}
$('next').onclick = () => {
  if (liveMode) return advanceMic()
  if (round === 10)
    modal(
      '<h2>' +
        total +
        t(
          ' out of 1,000 points</h2><p>You scored ',
          ' de 1000 puntos</h2><p>Has acertado ',
        ) +
        exact +
        t(' out of 10 in ', ' de 10 en el modo ') +
        (readingMode
          ? t('Reading', 'Lectura')
          : scaleMode
            ? t('Scales', 'Escalas')
            : chord
              ? t('Chords', 'Acordes')
              : t('Notes', 'Notas')) +
        '.</p>',
      t('Play again', 'Volver a jugar'),
      () => start(chord),
    )
  else {
    round++
    prepare()
    if (!scaleMode && !readingMode) play()
  }
}
start(false)

$('difficulty').onchange = () => {
  const selected = $('difficulty').selectedIndex
  const apply = () => {
    level = selected
    $('difficulty').selectedIndex = level
    refreshDifficulty()
    start(chord)
  }
  if (
    round > 1 ||
    answered ||
    (liveMode && tries.length) ||
    (scaleMode && plays)
  ) {
    $('difficulty').selectedIndex = level
    refreshDifficulty()
    modal(
      t(
        '<h2>Change difficulty?</h2><p>This starts a new game.</p>',
        '<h2>¿Cambiar de dificultad?</h2><p>Empezarás una partida nueva.</p>',
      ),
      t('New game', 'Nueva partida'),
      apply,
    )
  } else apply()
}
