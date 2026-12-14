const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const { measure, Tracker } = vm.runInNewContext(
  fs.readFileSync('dist/pitch.js', 'utf8') + '\n;({measure,Tracker})',
)
for (const rate of [44100, 48000, 96000]) {
  const size = rate > 60000 ? 8192 : 4096
  assert.equal(measure(new Float32Array(size), rate).note, undefined)
  for (let midi = 36; midi <= 84; midi++) {
    const step = (2 * Math.PI * 440 * 2 ** ((midi - 69) / 12)) / rate
    const frame = Float32Array.from(
      { length: size },
      (_, i) => 0.1 * Math.sin(i * step) + 0.065 * Math.sin(i * step * 2),
    )
    assert.equal(measure(frame, rate).note, midi)
  }
}
const tracker = new Tracker()
tracker.reset()
let time = 0
const notes = []
function sustain(note, length) {
  for (let i = 0; i < length; i += 30) {
    const value = tracker.feed({ note, level: note ? 0.1 : 0 }, time)
    if (value != null) notes.push(value)
    time += 30
  }
}
sustain(60, 2000)
sustain(undefined, 240)
sustain(60, 500)
sustain(64, 500)
sustain(67, 60)
assert.deepEqual(notes, [60, 60, 64])
console.log('Pitch and note tracking passed')
