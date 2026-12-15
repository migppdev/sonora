const english = new URLSearchParams(location.search).get('lang') === 'en'
const t = (en, es) => (english ? en : es)
if (english) {
  document.documentElement.lang = 'en'
  document.title = 'Sonora · Train your ear'
  const language = document.getElementById('language')
  language.textContent = 'Español'
  language.lang = 'es'
  language.href = '?lang=es'
  const labels = {
    utilities: 'Utilities',
    read: 'Read the note',
    ear: 'Guess the sound',
    abort: 'Abort attempt',
    scales: 'Repeat the scale',
    perform: 'Play the note',
    help: 'How to play',
    notes: 'Notes',
    chords: 'Chords',
    detach: 'Disconnect',
    testMic: 'Test mic',
    reset: 'Restart',
    connection: 'Mic off',
    next: 'Next round',
    confirm: 'Got it',
    tip: 'Audio is analyzed on your device and never stored.',
  }
  for (const [id, value] of Object.entries(labels))
    document.getElementById(id).lastChild.textContent = value
  for (const [id, value] of Object.entries({
    menu: 'Sections',
    instrument: 'Instrument',
    keys: 'Keyboard',
    volume: 'Volume',
    close: 'Close',
  })) {
    document.getElementById(id).setAttribute('aria-label', value)
  }
  document.getElementById('round').parentNode.firstChild.textContent = 'Round '
  document
    .querySelectorAll('#instrument option')
    .forEach((el, i) => (el.textContent = ['Piano', 'Guitar', 'Violin'][i]))
}

if (english) {
  document.getElementById('difficulty').setAttribute('aria-label', 'Difficulty')
  document
    .querySelectorAll('#difficulty option')
    .forEach(
      (el, i) => (el.textContent = ['Easy', 'Intermediate', 'Advanced'][i]),
    )
}

for (const [id, short] of [
  ['utilities', t('Tools', 'Utilidades')],
  ['read', t('Read', 'Lee')],
  ['ear', t('Sounds', 'Sonidos')],
  ['scales', t('Scales', 'Escalas')],
  ['perform', t('Play', 'Toca')],
]) {
  const button = document.getElementById(id)
  const full = button.textContent.trim()
  button.setAttribute('aria-label', full)
  button.lastChild.textContent = ''
  button.dataset.short = short
  const rest = document.createElement('span')
  rest.textContent = full
  button.append(rest)
}
const helpButton = document.getElementById('help')
helpButton.setAttribute('aria-label', helpButton.textContent.trim())
