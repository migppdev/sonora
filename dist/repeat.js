let take = [],
  used = 0,
  previous = [],
  playingScale = false,
  pianoBank = [],
  pianoVoice
function silencePiano() {
  pianoVoice?.disconnect()
  pianoVoice = null
}
function soundKey(note) {
  const [buffer, rate] = pianoBank[note]
  if (ctx.state === 'suspended') ctx.resume()
  const at = ctx.currentTime
  const src = ctx.createBufferSource()
  src.buffer = buffer
  src.playbackRate.value = rate
  pianoVoice ??= ctx.createGain()
  pianoVoice.connect(master)
  const envelope = ctx.createGain()
  envelope.gain.setValueAtTime(0.8, at)
  envelope.gain.exponentialRampToValueAtTime(0.001, at + 0.86)
  src.connect(envelope)
  envelope.connect(pianoVoice)
  src.start(at)
  src.stop(at + 0.88)
}
function resetTake() {
  playingScale = false
  take = []
  previous = []
  used = 0
  $('question').textContent = t('Repeat the scale', 'Repite la escala')
  $('hint').textContent = t(
    'Listen, then play the eight notes in order.',
    'Escucha y toca las ocho notas en orden.',
  )
  renderTake()
}
function renderTake() {
  $('listens').textContent = t('Listens ', 'Escuchas ') + plays + '/3'
  $('takes').textContent =
    t('Attempts left ', 'Intentos restantes ') + (5 - used) + '/5'
  $('abort').disabled = !take.length || answered
  $('play').disabled = limited()
  $('action').textContent = playingScale
    ? t('Listening…', 'Escuchando…')
    : plays >= 3
      ? t('Limit reached', 'Sin escuchas')
      : plays
        ? t('Replay', 'Repetir')
        : t('Listen', 'Escuchar')
  keys.forEach((key) => (key.disabled = !heard || playingScale || answered))
  const notes = answered
    ? referenceTones().map((n) => n % 12)
    : take.length
      ? take
      : previous
  $('sequence').replaceChildren()
  for (let i = 0; i < 8; i++) {
    const cell = document.createElement('span')
    cell.textContent = notes[i] == null ? '·' : names[notes[i]]
    if (answered) cell.className = 'solution'
    else if (take.length && i < take.length) cell.className = 'entered'
    else if (!take.length && previous.length) cell.className = 'previous'
    else if (heard && !playingScale && i === take.length)
      cell.className = 'waiting'
    $('sequence').append(cell)
  }
}
function beginListening() {
  playingScale = true
  previous = []
  $('hint').textContent = t(
    'Listen to the full scale…',
    'Escucha la escala completa…',
  )
  renderTake()
}
function finishListening() {
  playingScale = false
  heard = true
  $('wave').className = ''
  $('hint').textContent = t(
    'Play all eight notes. The octave changes automatically.',
    'Toca las ocho notas. La octava cambia sola.',
  )
  renderTake()
}
function enterNote(note) {
  if (!scaleMode || !heard || playingScale || answered) return
  previous = []
  const pitch = note + (take.length && note <= take[0] ? 12 : 0)
  soundKey(pitch)
  take.push(note)
  if (take.length === 8) return endTake(false)
  $('hint').textContent = t(
    'Play the remaining notes or abort this attempt.',
    'Sigue tocando o aborta este intento.',
  )
  renderTake()
}
function endTake(aborted) {
  if (!scaleMode || answered || !take.length) return
  const expected = referenceTones()
  const hit =
    !aborted &&
    take.length === 8 &&
    take.every((note, i) => note === expected[i] % 12)
  used++
  previous = aborted ? [] : take
  take = []
  if (aborted) silencePiano()
  if (!hit && used < 5) {
    $('hint').textContent = aborted
      ? t(
          'Attempt aborted. Start again.',
          'Intento abortado. Empieza de nuevo.',
        )
      : t(
          'Try again from the first note.',
          'Inténtalo de nuevo desde la primera nota.',
        )
    renderTake()
    return
  }
  answered = true
  const pts = hit ? 120 - 20 * used : 0
  if (hit) exact++
  total += pts
  $('points').textContent = total
  $('question').textContent = hit
    ? t('Correct!', '¡Correcto!')
    : t('Out of attempts', 'Sin intentos')
  $('hint').textContent =
    names[target] +
    ' ' +
    scales[quality][0].toLowerCase() +
    ' · +' +
    pts +
    t(' points', ' puntos')
  $('notation').disabled = true
  $('next').textContent =
    round === 10
      ? t('See results', 'Ver resultado')
      : t('Next round', 'Siguiente ronda')
  $('result').hidden = false
  renderTake()
}
document.getElementById('abort').onclick = () => endTake(true)
