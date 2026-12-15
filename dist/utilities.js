if (english) {
  for (const [id, title] of Object.entries({
    metroTitle: 'Metronome',
    timeLabel: 'Time signature',
    accentLabel: 'Accent the first beat',
    tapBeat: 'Tap tempo',
    tuneTitle: 'Acoustic guitar',
    tuneIntro: 'Standard tuning · A4 = 440 Hz',
    tunePrivacy: 'Audio is analyzed on your device and never stored.',
  }))
    $(id).textContent = title
  $('metroTab').lastElementChild.textContent = 'Metronome'
  $('tuneTab').lastElementChild.textContent = 'Tuner'
  for (const [id, title] of Object.entries({
    slower: 'Decrease tempo',
    faster: 'Increase tempo',
    clickVolume: 'Volume',
    strings: 'Guitar strings',
  }))
    $(id).setAttribute('aria-label', title)
}
function setUtilities(open) {
  stopTools()
  $('toolbox').hidden = !open
  $('games').hidden = open
  $('utilities').removeAttribute('aria-current')
  const label = open ? t('Help', 'Ayuda') : t('How to play', 'Cómo jugar')
  $('help').lastElementChild.textContent = label
  $('help').setAttribute('aria-label', label)
}
function toolHelp() {
  const message = $('metroPanel').hidden
    ? t(
        '<h2>Acoustic guitar tuner</h2><p>Allow microphone access and pluck one open string at a time. Mute the others. Auto selects the nearest string. Choose a string manually if the guitar is far out of tune.</p><p>The sixth string is the thickest. Tune slowly toward the center. A green indicator means you are within 5 cents of the target.</p>',
        '<h2>Afinador de guitarra acústica</h2><p>Activa el micrófono y toca una cuerda al aire. Silencia las demás. El modo automático elige la más cercana. Si la guitarra está muy desafinada, selecciona la cuerda a mano.</p><p>La sexta cuerda es la más gruesa. Ajusta poco a poco hasta centrar la aguja. El verde indica que estás a 5 cents o menos del objetivo.</p>',
      )
    : t(
        '<h2>Metronome</h2><p>Adjust BPM or tap the tempo at least twice. Press Start to hear the pulse. Choose the time signature and optionally accent the first beat.</p><p>In 6/8 each click is an eighth note, with a lighter accent on the fourth click when accents are enabled.</p>',
        '<h2>Metrónomo</h2><p>Ajusta los pulsos por minuto o pulsa «Marcar tempo» al menos dos veces. Pulsa «Iniciar» para escuchar el ritmo. Puedes elegir el compás y acentuar el primer pulso.</p><p>En 6/8 cada clic es una corchea. Si activas el acento, el cuarto clic lleva un acento secundario.</p>',
      )
  modal(message, t('Got it', 'Entendido'))
}
function switchTool(tuning) {
  stopTools()
  $('metroPanel').hidden = tuning
  $('tunePanel').hidden = !tuning
  ;[$('metroTab'), $('tuneTab')].forEach((el, i) => {
    el.classList.toggle('on', !!i === tuning)
    el.setAttribute('aria-pressed', !!i === tuning)
  })
}
$('metroTab').onclick = () => {
  if ($('metroPanel').hidden) switchTool(false)
}
$('tuneTab').onclick = () => {
  if ($('tunePanel').hidden) switchTool(true)
}
function stopTools() {
  stopBeat()
  stopTuner()
}
window.addEventListener('pagehide', stopTools)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopTuner()
  else if (clickBus && ctx.state !== 'running')
    ctx.resume().catch(() => stopBeat())
})

// Schedule against the audio clock. Animation frames only update the beat lights.
let beats = 4,
  beatSource,
  barStart,
  beatDuration,
  litBeat,
  beatFrame,
  clickBus,
  beatSession = 0,
  taps = []
function setTempo(value) {
  $('tempo').value = Math.max(30, Math.min(240, Math.round(value)))
  $('tempoNumber').textContent = $('tempo').value
  if (clickBus && beatDuration !== 60 / +$('tempo').value) loopBar()
}
$('tempo').oninput = () => setTempo(+$('tempo').value)
$('slower').onclick = () => setTempo(+$('tempo').value - 1)
$('faster').onclick = () => setTempo(+$('tempo').value + 1)
function tapTempo(now) {
  if (now - taps.at(-1) > 2000) taps = []
  taps.push(now)
  taps = taps.slice(-5)
  if (taps.length > 1) setTempo((60000 * (taps.length - 1)) / (now - taps[0]))
  $('beatMessage').textContent =
    taps.length === 1 ? t('Tap again', 'Pulsa otra vez') : ''
}
$('tapBeat').onclick = () => tapTempo(performance.now())
function selectMeter(value) {
  beats = value
  if (clickBus) loopBar()
  $('beatLights').replaceChildren(
    ...Array.from({ length: beats }, () => document.createElement('i')),
  )
  for (const button of $('signatures').children) {
    const selected = parseInt(button.textContent) === beats
    button.classList.toggle('on', selected)
    button.setAttribute('aria-pressed', selected)
  }
}
for (const button of $('signatures').children)
  button.onclick = () => selectMeter(parseInt(button.textContent))
$('clickVolume').oninput = () => {
  if (clickBus) clickBus.gain.value = +$('clickVolume').value / 100
}
$('accent').onchange = () => {
  if (clickBus) loopBar()
}

// Let Web Audio repeat a whole bar even when background timers are throttled.
function loopBar() {
  const period = 60 / +$('tempo').value
  const rate = ctx.sampleRate
  const buffer = ctx.createBuffer(1, Math.round(beats * period * rate), rate)
  const samples = buffer.getChannelData(0)
  const accented = $('accent').checked
  for (let i = 0; i < beats; i++) {
    const hz =
      accented && i === 0
        ? 1450
        : accented && beats === 6 && i === 3
          ? 1100
          : 810
    const start = Math.round(i * period * rate)
    for (let j = 0; j < rate * 0.075; j++) {
      const time = j / rate
      const envelope =
        Math.min(1, time / 0.002) * Math.exp(-120 * Math.max(0, time - 0.006))
      samples[start + j] = 0.92 * envelope * Math.sin(2 * Math.PI * hz * time)
    }
  }
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.loop = true
  source.playbackRate.value = buffer.duration / (beats * period)
  source.connect(clickBus)

  // Preserve the position within the beat when adjusting live controls.
  const now = ctx.currentTime
  const position = beatSource ? ((now - barStart) / beatDuration) % beats : 0
  beatSource?.stop()
  beatSource?.disconnect()
  barStart = now - position * period
  beatDuration = period
  litBeat = -1
  source.start(now, (position * buffer.duration) / beats)
  beatSource = source
}
function lightBeat() {
  if (!beatSource) return
  const current =
    Math.floor((ctx.currentTime - barStart) / beatDuration) % beats
  if (litBeat !== current) {
    litBeat = current
    Array.from($('beatLights').children).forEach((el, i) =>
      el.classList.toggle('lit', i === current),
    )
  }
  beatFrame = requestAnimationFrame(lightBeat)
}
function stopBeat() {
  beatSession++
  beatSource?.stop()
  beatSource?.disconnect()
  beatSource = null
  cancelAnimationFrame(beatFrame)
  clickBus?.disconnect()
  clickBus = null
  taps = []
  $('beatMessage').textContent = ''
  $('startBeat').textContent = t('Start', 'Iniciar')
  $('startBeat').disabled = false
  selectMeter(beats)
}
async function startBeat() {
  const id = ++beatSession
  $('startBeat').disabled = true
  try {
    ctx ??= new AudioContext()
    await ctx.resume()
    if (id !== beatSession) return
    clickBus = ctx.createGain()
    clickBus.connect(ctx.destination)
    $('clickVolume').oninput()
    loopBar()
    lightBeat()
    $('startBeat').textContent = t('Stop', 'Detener')
    $('startBeat').disabled = false
    $('beatMessage').textContent = ''
  } catch {
    if (id !== beatSession) return
    stopBeat()
    $('beatMessage').textContent = t(
      'Audio unavailable. Try again.',
      'Audio no disponible. Inténtalo de nuevo.',
    )
  }
}
$('startBeat').onclick = () => (clickBus ? stopBeat() : startBeat())

const guitarStrings = [40, 45, 50, 55, 59, 64].map((midi, i) => ({
  label:
    t(['E', 'A', 'D', 'G', 'B', 'E'], ['Mi', 'La', 'Re', 'Sol', 'Si', 'Mi'])[
      i
    ] +
    (Math.floor(midi / 12) - 1),
  frequency: 440 * 2 ** ((midi - 69) / 12),
}))
let tuningPending = false,
  fixedString = -1,
  tuneStream,
  tuneSource,
  tuneFrame,
  tuneSession = 0
function tuningFor(hz, selected) {
  const offsets = guitarStrings.map(
    (string) => 1200 * Math.log2(hz / string.frequency),
  )
  const index =
    selected < 0
      ? offsets.reduce(
          (best, n, i) => (Math.abs(n) < Math.abs(offsets[best]) ? i : best),
          0,
        )
      : selected
  return { index, cents: Math.round(offsets[index]) }
}
function displayTuning(hz) {
  const active = hz ? tuningFor(hz, fixedString) : null
  const index = active?.index ?? fixedString
  const cents = active?.cents ?? 0
  const tuned = active && Math.abs(cents) <= 5
  $('stringNote').textContent = index < 0 ? '—' : guitarStrings[index].label
  $('needle').style.transform =
    'rotate(' + Math.max(-65, Math.min(65, cents * 1.3)) + 'deg)'
  $('needle').style.opacity = active ? '1' : '.2'
  $('tunePanel').classList.toggle('in-tune', !!tuned)
  $('pitchInfo').textContent = active
    ? hz.toFixed(1) + ' Hz · ' + (cents > 0 ? '+' : '') + cents + ' cents'
    : index < 0
      ? '— Hz'
      : guitarStrings[index].frequency.toFixed(1) + ' Hz'
  const statusText = !active
    ? tuneStream
      ? t('Pluck an open string', 'Toca una cuerda al aire')
      : t('Connect your microphone', 'Conecta el micrófono')
    : tuned
      ? t('In tune', 'Afinada')
      : Math.abs(cents) > 180
        ? t('Check the selected string', 'Comprueba la cuerda')
        : cents < 0
          ? t('Too low · Tune up', 'Grave · Sube el tono')
          : t('Too high · Tune down', 'Aguda · Baja el tono')
  if ($('tuneStatus').textContent !== statusText)
    $('tuneStatus').textContent = statusText
  Array.from($('strings').children).forEach((b, i) => {
    b.setAttribute('aria-pressed', i === fixedString + 1)
    b.classList.toggle('on', i === fixedString + 1)
    b.classList.toggle('detected', !!active && i === index + 1)
  })
}
for (let i = -1; i < 6; i++) {
  const button = document.createElement('button')
  button.innerHTML =
    i < 0 ? 'Auto' : '<small>' + (6 - i) + '</small>' + guitarStrings[i].label
  button.onclick = () => {
    fixedString = i
    displayTuning(null)
  }
  $('strings').append(button)
}
for (let i = -10; i <= 10; i++) {
  $('ticks').insertAdjacentHTML(
    'beforeend',
    '<path transform="rotate(' +
      i * 6.4 +
      ' 170 192)" d="M170 44v' +
      (i % 5 === 0 ? 14 : 7) +
      '"/>',
  )
}
function stopTuner() {
  tuningPending = false
  tuneSession++
  cancelAnimationFrame(tuneFrame)
  tuneSource?.disconnect()
  tuneStream?.getTracks().forEach((track) => track.stop())
  tuneSource = tuneStream = null
  $('tuneMic').textContent = t('Connect mic', 'Conectar micro')
  displayTuning(null)
}
async function activateTuner() {
  tuningPending = true
  const id = ++tuneSession
  $('tuneMic').textContent = t('Cancel', 'Cancelar')
  $('tuneStatus').textContent = t(
    'Allow microphone access',
    'Permite el acceso al micrófono',
  )
  try {
    ctx ??= new AudioContext()
    await ctx.resume()
    if (id !== tuneSession) return
    const audio = await navigator.mediaDevices.getUserMedia({
      audio: {
        autoGainControl: false,
        noiseSuppression: false,
        echoCancellation: false,
      },
    })
    if (id !== tuneSession) {
      audio.getTracks().forEach((track) => track.stop())
      return
    }
    tuningPending = false
    tuneStream = audio
    audio.getAudioTracks()[0].onended = () => {
      if (id === tuneSession) stopTuner()
    }
    tuneSource = ctx.createMediaStreamSource(audio)
    const detector = ctx.createAnalyser()
    detector.fftSize = ctx.sampleRate > 60000 ? 8192 : 4096
    const data = new Float32Array(detector.fftSize)
    tuneSource.connect(detector)
    $('tuneMic').textContent = t('Disconnect', 'Desconectar')
    let last = 0,
      signal = 0,
      history = []
    function scan(now) {
      if (id !== tuneSession) return
      tuneFrame = requestAnimationFrame(scan)
      if (now - last < 55) return
      last = now
      detector.getFloatTimeDomainData(data)
      const { frequency } = measure(data, ctx.sampleRate)
      if (frequency >= 65 && frequency <= 400) {
        signal = now
        history.push(frequency)
        history = history.slice(-5)
        if (history.length >= 3)
          displayTuning(
            [...history].sort((a, b) => a - b)[Math.floor(history.length / 2)],
          )
      } else if (now - signal > 500) {
        history = []
        displayTuning(null)
      }
    }
    displayTuning(null)
    tuneFrame = requestAnimationFrame(scan)
  } catch (error) {
    if (id !== tuneSession) return
    stopTuner()
    $('tuneStatus').textContent =
      error.name === 'NotAllowedError'
        ? t(
            'Allow microphone access and try again.',
            'Activa el permiso del micrófono y vuelve a intentarlo.',
          )
        : t(
            'Check your microphone and try again.',
            'Comprueba el micrófono y vuelve a intentarlo.',
          )
  }
}
$('tuneMic').onclick = () =>
  tuneStream || tuningPending ? stopTuner() : activateTuner()
switchTool(false)
