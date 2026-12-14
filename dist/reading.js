let readingMode = false,
  readingLevel = 0,
  readingNote,
  readingSet = []
const readingLevels = document.getElementById('readingLevels')
const readingButtons = Array.from(readingLevels.children)
readingLevels.setAttribute('aria-label', t('Difficulty', 'Dificultad'))
readingButtons.forEach((button, i) => {
  button.textContent = t(
    ['Easy', 'Intermediate', 'Advanced', 'Expert'],
    ['Fácil', 'Intermedio', 'Avanzado', 'Experto'],
  )[i]
  button.onclick = () => {
    if (readingLevel === i) return
    function change() {
      readingLevel = i
      start(false)
    }
    if (round > 1 || answered)
      modal(
        t(
          '<h2>Change difficulty?</h2><p>This starts a new game.</p>',
          '<h2>¿Cambiar de dificultad?</h2><p>Empezarás una partida nueva.</p>',
        ),
        t('New game', 'Nueva partida'),
        change,
      )
    else change()
  }
})
function readingHelp() {
  modal(
    t(
      '<h2>Read the note</h2><p>Check the clef, then tap the piano key for the written note. Any octave works.</p><p>From bottom to top, the lines are E, G, B, D, F in treble clef and G, B, D, F, A in bass clef. A sharp raises the note by one semitone. A flat lowers it by one.</p><p>Each of ten rounds is worth 100 points. You lose 15 points per semitone away.</p>',
      '<h2>Lee la nota</h2><p>Fíjate en la clave y pulsa la tecla de la nota escrita. Vale cualquier octava.</p><p>De abajo arriba, las líneas son Mi, Sol, Si, Re y Fa en clave de sol, y Sol, Si, Re, Fa y La en clave de fa. Un sostenido sube un semitono y un bemol lo baja.</p><p>Cada una de las diez rondas vale 100 puntos. Se restan 15 por cada semitono de distancia.</p>',
    ),
    t('Got it', 'Entendido'),
  )
}
// A step is one diatonic position. Zero is E4 (treble) or G2 (bass).
// Playback is relative to C4. The bass staff starts on G2.
function staffSemitones({ bass, step, alter }) {
  const degree = (bass ? -10 : 2) + step
  return 12 * Math.floor(degree / 7) + naturals[((degree % 7) + 7) % 7] + alter
}
function staffPitch(bass, step, alter) {
  const degree = (step + (bass ? 4 : 2) + 7) % 7
  return (naturals[degree] + alter + 12) % 12
}
function shuffled(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[items[i], items[j]] = [items[j], items[i]]
  }
  return items
}
function readingDeck(difficulty) {
  const clefs = shuffled([0, 1, 0, 1, 0, 1, 0, 1, 0, 1])
  const changes = shuffled([0, 1, -1, 0, 1, -1, 0, 1, -1, 0])
  const outside = shuffled([-4, -3, -2, 10, 11, 12, null, null, null, null])
  const deck = []
  for (let i = 0; i < 10; i++) {
    const bass = !!difficulty && !!clefs[i]
    const alter = difficulty >= 2 ? changes[i] : 0
    const edge = difficulty === 3 ? outside[i] : null
    const steps =
      edge === null
        ? [0, 1, 2, 3, 4, 5, 6, 7, 8]
        : edge < 0
          ? [-4, -3, -2]
          : [10, 11, 12]
    const options = steps
      .map((step) => ({
        bass,
        step,
        alter,
        pitch: staffPitch(bass, step, alter),
      }))
      .filter((n) => !alter || !naturals.includes(n.pitch))
    const fresh = options.filter(
      (n) =>
        !deck.some(
          (d) => d.step === n.step && d.bass === bass && d.alter === alter,
        ),
    )
    const different = (n) => n.pitch !== deck.at(-1)?.pitch
    const note =
      fresh.find((n) => n.step === edge && different(n)) ||
      shuffled(fresh).find(different) ||
      shuffled(options).find(different) ||
      options[0]
    deck.push(note)
  }
  return deck
}
function staffMarkup({ bass, step, alter }) {
  const y = 158 - step * 10
  const line = (left, right, y, width = 1.6) =>
    '<path d="M' +
    left +
    ' ' +
    y +
    'H' +
    right +
    '" stroke="currentColor" stroke-width="' +
    width +
    '"/>'
  const glyph = (name, x, y) =>
    '<path transform="translate(' +
    x +
    ' ' +
    y +
    ') scale(.08 -.08)" d="' +
    glyphs[name] +
    '"/>'
  let drawing = ''
  for (let i = 0; i < 5; i++) drawing += line(8, 352, 78 + i * 20)
  drawing += glyph(bass ? 'bass' : 'treble', 25, bass ? 98 : 138)
  for (let pos = -2; pos >= step; pos -= 2)
    drawing += line(192, 236, 158 - pos * 10, 2)
  for (let pos = 10; pos <= step; pos += 2)
    drawing += line(192, 236, 158 - pos * 10, 2)
  if (alter) drawing += glyph(alter > 0 ? 'sharp' : 'flat', 166, y)
  drawing += glyph('head', 202, y)
  const x = step < 4 ? 224.6 : 203
  drawing +=
    '<path stroke="currentColor" stroke-width="2.2" d="M' +
    x +
    ' ' +
    y +
    'v' +
    (step < 4 ? -68 : 68) +
    '"/>'
  return drawing
}
function readingAnswer() {
  return (readingNote.alter < 0 ? flats : sharps)[readingNote.pitch]
}
function prepareReading() {
  if (round === 1) readingSet = readingDeck(readingLevel)
  readingNote = readingSet[round - 1]
  target = readingNote.pitch
  readingButtons.forEach((button, i) => {
    button.classList.toggle('on', i === readingLevel)
    button.setAttribute('aria-pressed', i === readingLevel)
  })
  $('quality').hidden = true
  $('rules').textContent = t(
    [
      'Treble clef · Natural notes',
      'Treble and bass clefs · Natural notes',
      'Both clefs · Sharps and flats',
      'Both clefs · Accidentals and ledger lines',
    ],
    [
      'Clave de sol · Notas naturales',
      'Claves de sol y fa · Notas naturales',
      'Ambas claves · Sostenidos y bemoles',
      'Ambas claves · Alteraciones y líneas adicionales',
    ],
  )[readingLevel]
  $('question').textContent = t('Which note is it?', '¿Qué nota es?')
  $('hint').textContent = t(
    'Read the staff and tap the matching key.',
    'Lee el pentagrama y pulsa la tecla correspondiente.',
  )
  $('staff').innerHTML = staffMarkup(readingNote)
  const { bass, step, alter } = readingNote
  $('staff').setAttribute(
    'aria-label',
    (bass ? t('Bass clef', 'Clave de fa') : t('Treble clef', 'Clave de sol')) +
      t(
        ', diatonic steps from the bottom line: ',
        ', pasos desde la línea inferior: ',
      ) +
      step +
      (alter === 1
        ? t(', sharp', ', sostenido')
        : alter === -1
          ? t(', flat', ', bemol')
          : ''),
  )
  keys.forEach((b, i) => {
    b.disabled = readingLevel < 2 && !naturals.includes(i)
    b.classList.toggle('inactive', b.disabled)
  })
  spellKeys()
}
