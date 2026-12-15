let stream,
  input,
  analyser,
  frame,
  loop,
  advance,
  request = 0,
  tries = [],
  listening = false
const tracker = new Tracker(),
  awards = [100, 70, 40]
const meter = $('meter').firstElementChild
const originalHelp = $('help').onclick
const micIcon = $('perform').querySelector('svg').outerHTML
const playIcon = $('play').querySelector('svg').outerHTML
function status() {
  $('connection').textContent = stream
    ? t('Connected', 'Conectado')
    : t('Mic off', 'Sin conectar')
  $('detach').hidden = !stream
  $('led').classList.toggle('active', !!stream)
  $('play').querySelector('svg').outerHTML =
    liveMode && !stream ? micIcon : playIcon
  $('action').textContent =
    liveMode && !stream
      ? t('Connect mic', 'Conectar micro')
      : t('Listen', 'Escuchar')
}
function pauseInput() {
  listening = false
  cancelAnimationFrame(loop)
  meter.style.width = '0%'
  tracker.reset()
}
function disconnect() {
  if ($('tuner') && dialog.open) dialog.close()
  request++
  pauseInput()
  stop()
  stream?.getTracks().forEach((t) => t.stop())
  stream = null
  input?.disconnect()
  input = analyser = null
  $('testMic').disabled = false
  $('play').disabled = false
  status()
  if (liveMode && !answered)
    $('hint').textContent = t(
      'Connect your microphone to hear the note.',
      'Conecta el micrófono para escuchar la nota.',
    )
}
function changePage(
  toMic,
  toScales = false,
  toReading = false,
  toolsPage = false,
) {
  if (toolsPage && !$('toolbox').hidden) return
  if (
    !toolsPage &&
    $('toolbox').hidden &&
    toMic === liveMode &&
    toScales === scaleMode &&
    toReading === readingMode
  )
    return
  const change = () => {
    clearTimeout(advance)
    disconnect()
    setUtilities(toolsPage)
    liveMode = toMic
    scaleMode = toScales
    readingMode = toReading
    document.body.classList.toggle('reading', readingMode)
    $('readingLevels').hidden = !readingMode
    $('staff').toggleAttribute('hidden', !readingMode)
    document.body.classList.toggle('scaling', scaleMode)
    document.body.classList.toggle('performing', toMic)
    $('tabs').hidden = toMic || scaleMode || readingMode
    $('keys').hidden = toMic
    $('studio').hidden = $('micStatus').hidden = !toMic
    $('ear').removeAttribute('aria-current')
    $('perform').removeAttribute('aria-current')
    $('scales').removeAttribute('aria-current')
    $('read').removeAttribute('aria-current')
    $(
      toolsPage
        ? 'utilities'
        : readingMode
          ? 'read'
          : toMic
            ? 'perform'
            : scaleMode
              ? 'scales'
              : 'ear',
    ).setAttribute('aria-current', 'page')
    tries = []
    start(false)
  }
  if (round > 1 || answered || tries.length || (scaleMode && plays))
    modal(
      t(
        '<h2>Switch games?</h2><p>This will end your current game.</p>',
        '<h2>¿Cambiar de sección?</h2><p>Se terminará la partida actual.</p>',
      ),
      t('Switch games', 'Cambiar de sección'),
      change,
    )
  else change()
}
$('utilities').onclick = () => changePage(false, false, false, true)
$('perform').onclick = () => changePage(true)
$('ear').onclick = () => changePage(false)
$('read').onclick = () => changePage(false, false, true)
$('scales').onclick = () => changePage(false, true)
$('detach').onclick = disconnect
window.addEventListener('pagehide', () => {
  if (liveMode) disconnect()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && liveMode) disconnect()
})
$('help').onclick = () =>
  !$('toolbox').hidden
    ? toolHelp()
    : readingMode
      ? readingHelp()
      : scaleMode
        ? modal(
            t(
              '<h2>Repeat the scale</h2><p>Listen up to three times per round. Play all eight notes in order on the piano. Go back to the left when you reach the end of the keyboard. The octave changes automatically.</p><p>Each full sequence or aborted attempt uses one of five tries. You can listen again between attempts. Timing does not affect your score.</p><p>Earn 100, 80, 60, 40 or 20 points for a correct sequence. After five misses you get zero and see the answer.</p>',
              '<h2>Repite la escala</h2><p>Escucha hasta tres veces por ronda. Toca las ocho notas en orden en el piano. Al llegar al extremo derecho, continúa por la izquierda. La octava cambia automáticamente.</p><p>Tienes cinco intentos. Completar la secuencia o abortarla consume uno. Puedes volver a escuchar entre intentos. El ritmo no afecta a la puntuación.</p><p>Ganas 100, 80, 60, 40 o 20 puntos según cuándo aciertes. Tras cinco fallos verás la solución y sumarás cero puntos.</p>',
            ),
            t('Got it', 'Entendido'),
          )
        : liveMode
          ? modal(
              t(
                '<h2>Play the note</h2><p>Connect your microphone and listen to the reference note. When you see <b>Your turn</b>, play the same note. Advanced requires the exact octave.</p><p>Play one note at a time. Pause briefly before repeating a note. Replays are free.</p><p>Earn <b>100, 70 or 40 points</b> on your first, second or third try. Three misses score zero and the game moves on automatically.</p><p>Use headphones in a quiet room. Leaving this section disconnects your microphone.</p>',
                '<h2>Toca la nota</h2><p>Conecta el micrófono y escucha la nota del instrumento elegido. Cuando veas <b>Tu turno</b>, toca la misma nota. En avanzado debe coincidir también la octava.</p><p>Toca una sola nota cada vez. Si la repites, deja un breve silencio entre intentos. Puedes volver a escuchar el ejemplo gratis.</p><p>Ganas <b>100, 70 o 40 puntos</b> según cuándo aciertes. Al tercer fallo, la ronda vale 0 y el juego avanza solo.</p><p>Usa auriculares y busca un lugar tranquilo. El micrófono se desconecta al salir de esta sección.</p>',
              ),
              t('Got it', 'Entendido'),
            )
          : originalHelp()
function matches(note) {
  return level === 2 ? note === 60 + target : note % 12 === target
}
function noteName(note) {
  return (
    names[note % 12] + (level === 2 ? String(Math.floor(note / 12) - 1) : '')
  )
}
function renderAttempts() {
  $('attempts').textContent =
    t('Attempts · ', 'Intentos · ') + tries.length + t(' of 3', ' de 3')
  Array.from($('slots').children).forEach((el, i) => {
    const used = i < tries.length,
      hit = matches(tries[i])
    el.className = used
      ? hit
        ? 'hit'
        : 'miss'
      : i === tries.length && !answered
        ? 'active'
        : ''
    el.innerHTML =
      '<b>' +
      (used ? noteName(tries[i]) : '—') +
      '</b>' +
      (used
        ? hit
          ? t('Correct', 'Acierto')
          : t('Miss', 'Fallo')
        : answered
          ? t('Unused', 'Sin usar')
          : awards[i] + ' pts')
  })
}
function prepareMic() {
  clearTimeout(advance)
  pauseInput()
  tries = []
  $('question').textContent = t('Play the note', 'Toca la nota')
  $('hint').textContent = stream
    ? t(
        'Listen and play the same note on your instrument.',
        'Escucha la nota y repítela en tu instrumento.',
      )
    : t(
        'Connect your microphone to hear the note.',
        'Conecta el micrófono para escuchar la nota.',
      )
  $('play').hidden = false
  $('tip').textContent = t(
    'Audio is analyzed on your device and never stored.',
    'El audio se analiza en tu dispositivo y no se guarda.',
  )
  status()
  renderAttempts()
}
async function connect(test = false) {
  if (!navigator.mediaDevices?.getUserMedia) {
    $('hint').textContent = t(
      'Open this page in a browser with microphone access.',
      'Abre la página en un navegador con acceso al micrófono.',
    )
    return
  }
  const id = ++request
  $('testMic').disabled = true
  $('play').disabled = true
  $('hint').textContent = t(
    'Allow microphone access in your browser.',
    'Permite el acceso al micrófono en tu navegador.',
  )
  try {
    ctx ??= new AudioContext()
    await ctx.resume()
    const audio = await navigator.mediaDevices.getUserMedia({
      audio: {
        autoGainControl: false,
        echoCancellation: false,
        noiseSuppression: false,
      },
    })
    if (id !== request) {
      audio.getTracks().forEach((t) => t.stop())
      return
    }
    stream = audio
    stream.getAudioTracks()[0].onended = () => {
      if (stream === audio) disconnect()
    }
    input = ctx.createMediaStreamSource(audio)
    analyser = ctx.createAnalyser()
    analyser.fftSize = ctx.sampleRate > 60000 ? 8192 : 4096
    frame = new Float32Array(analyser.fftSize)
    input.connect(analyser)
    status()
    if (test) runTest()
    else play()
  } catch (err) {
    if (id !== request) return
    disconnect()
    $('hint').textContent =
      err.name === 'NotAllowedError'
        ? t(
            'Allow microphone access in your browser and try again.',
            'Activa el permiso del micrófono en tu navegador y vuelve a intentarlo.',
          )
        : t(
            'Make sure your microphone is connected and available.',
            'Comprueba que el micrófono esté conectado y disponible.',
          )
  } finally {
    if (id === request) {
      $('testMic').disabled = false
      $('play').disabled = false
    }
  }
}
$('play').onclick = () => (liveMode && !stream ? connect() : play())
function listen() {
  if (!stream || answered) return
  $('wave').className = ''
  $('question').textContent = t('Your turn', 'Tu turno')
  $('hint').textContent = t(
    'Play one note on your instrument.',
    'Toca una nota en tu instrumento.',
  )
  $('tip').textContent =
    level === 2
      ? t(
          'Match the exact octave. Pause between notes.',
          'Toca en la octava exacta. Haz una pausa entre notas.',
        )
      : t(
          'Any octave works. Pause briefly between notes.',
          'Puedes tocar en cualquier octava. Deja una pausa entre notas.',
        )
  listening = true
  let prev = -Infinity
  function tick(now) {
    if (!listening) return
    loop = requestAnimationFrame(tick)
    if (dialog.open || document.hidden) {
      tracker.reset()
      return
    }
    if (now - prev < 24) return
    prev = now
    analyser.getFloatTimeDomainData(frame)
    const info = measure(frame, ctx.sampleRate)
    meter.style.width = Math.min(100, info.level * 800) + '%'
    const note = tracker.feed(info, now)
    if (note != null) attempt(note)
  }
  loop = requestAnimationFrame(tick)
}
function attempt(note) {
  if (!listening || answered) return
  tries.push(note)
  const hit = matches(note)
  answered = hit || tries.length === 3
  $('notation').disabled = answered
  renderAttempts()
  if (!answered) {
    $('hint').textContent =
      t('You played ', 'Has tocado ') +
      noteName(note) +
      '. ' +
      (tries.length === 1
        ? t('2 attempts left.', 'Quedan 2 intentos.')
        : t('1 attempt left.', 'Queda 1 intento.'))
    return
  }
  pauseInput()
  const pts = hit ? awards[tries.length - 1] : 0
  total += pts
  if (hit) exact++
  $('points').textContent = total
  $('question').textContent = hit
    ? t('Correct!', '¡Correcto!')
    : t('It was ', 'Era ') + noteName(60 + target)
  $('hint').textContent =
    noteName(60 + target) + ' · +' + pts + t(' points', ' puntos')
  $('play').hidden = true
  $('tip').textContent = hit
    ? t('You matched the note!', '¡Nota acertada!')
    : round < 10
      ? t('Next round in a few seconds…', 'Siguiente ronda en unos segundos…')
      : t('Game over.', 'Partida terminada.')
  $('next').textContent =
    round === 10
      ? t('See results', 'Ver resultado')
      : t('Next round', 'Siguiente ronda')
  $('result').hidden = false
  if (!hit) advance = setTimeout(autoNext, 2400)
}
function autoNext() {
  if (dialog.open || document.hidden) {
    advance = setTimeout(autoNext, 400)
    return
  }
  advanceMic()
}
function advanceMic() {
  clearTimeout(advance)
  if (round === 10) {
    disconnect()
    modal(
      '<h2>' +
        total +
        t(
          ' out of 1,000 points</h2><p>You matched ',
          ' de 1000 puntos</h2><p>Has tocado correctamente ',
        ) +
        exact +
        t(' out of 10 notes.</p>', ' de 10 notas.</p>'),
      t('Play again', 'Volver a jugar'),
      () => start(false),
    )
  } else {
    round++
    prepare()
    if (stream) play()
  }
}
$('testMic').onclick = () => (stream ? runTest() : connect(true))
function runTest() {
  pauseInput()
  stop()
  if (!answered) {
    $('question').textContent = t('Play the note', 'Toca la nota')
    $('hint').textContent = t(
      'Tap Listen to play.',
      'Pulsa Escuchar para jugar.',
    )
    $('action').textContent = t('Listen', 'Escuchar')
  }
  modal(
    t(
      '<div id="tuner"><h2>Microphone test</h2><p>Play a note and hold it briefly.</p><output id="reading" aria-live="polite">—</output><p id="detected">Waiting for sound…</p><div id="signal"><div></div></div><small>This test does not affect your attempts or score.</small></div>',
      '<div id="tuner"><h2>Prueba de micrófono</h2><p>Toca una nota y mantenla un instante.</p><output id="reading" aria-live="polite">—</output><p id="detected">Esperando sonido…</p><div id="signal"><div></div></div><small>Esta prueba no consume intentos ni suma puntos.</small></div>',
    ),
    t('Back to game', 'Volver al juego'),
  )
  const detector = new Tracker()
  detector.reset()
  let previous = -Infinity,
    lastSound = -Infinity,
    animation
  function update(now) {
    if (!dialog.open || !stream || !$('tuner')) return
    animation = requestAnimationFrame(update)
    if (now - previous < 25) return
    previous = now
    analyser.getFloatTimeDomainData(frame)
    const info = measure(frame, ctx.sampleRate)
    $('signal').firstElementChild.style.width =
      Math.min(100, info.level * 800) + '%'
    const note = detector.feed(info, now)
    if (info.note != null) lastSound = now
    if (note != null) {
      $('reading').textContent = names[note % 12] + (Math.floor(note / 12) - 1)
      $('detected').textContent = t('Note detected', 'Nota detectada')
    } else if (now - lastSound > 700) {
      $('detected').textContent =
        info.level > 0.005
          ? t('Play one note at a time', 'Toca una sola nota')
          : t('Waiting for sound…', 'Esperando sonido…')
    }
  }
  dialog.addEventListener('close', () => cancelAnimationFrame(animation), {
    once: true,
  })
  animation = requestAnimationFrame(update)
}
