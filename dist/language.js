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
    ear: 'Guess the sound',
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
  document
    .querySelectorAll('#quality button')
    .forEach((el, i) => (el.textContent = ['Major', 'Minor'][i]))
}

if (english) {
  document.getElementById('difficulty').setAttribute('aria-label', 'Difficulty')
  document
    .querySelectorAll('#difficulty option')
    .forEach(
      (el, i) => (el.textContent = ['Easy', 'Intermediate', 'Advanced'][i]),
    )
}
