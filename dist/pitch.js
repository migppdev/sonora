// YIN. Average adjacent samples before estimating the first periodic minimum.
function measure(frame, rate) {
  const stride = Math.max(1, Math.floor(rate / 12000)),
    n = Math.floor(frame.length / stride)
  const data = new Float32Array(n)
  let energy = 0
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < stride; j++) data[i] += frame[i * stride + j] / stride
    energy += data[i] ** 2
  }
  const level = Math.sqrt(energy / n)
  if (level < 0.005) return { level }
  const hz = rate / stride,
    max = Math.min(Math.floor(hz / 55), n >> 1)
  const d = new Float32Array(max + 1)
  let sum = 0,
    best = 1
  for (let lag = 1; lag <= max; lag++) {
    let diff = 0
    for (let i = 0; i < n - max; i++) diff += (data[i] - data[i + lag]) ** 2
    sum += diff
    d[lag] = sum ? (diff * lag) / sum : 1
    if (lag < hz / 1500) continue
    if (d[lag] < d[best]) best = lag
    if (d[best] < 0.14 && lag > best) break
  }
  if (d[best] > 0.22 || best === max || best === 1) return { level }
  const a = d[best - 1],
    b = d[best],
    c = d[best + 1]
  const period = best + (0.5 * (a - c)) / (a + c - 2 * b || 1)
  const midi = 69 + 12 * Math.log2(hz / period / 440)
  return { level, note: Math.round(midi), frequency: hz / period }
}
// Require stable pitch. A rest or a fresh attack re-arms a repeated note.
class Tracker {
  reset() {
    this.last = this.pending = null
    this.quiet = this.since = this.floor = this.at = undefined
  }
  feed({ note, level }, time) {
    if (note == null) {
      this.pending = null
      this.quiet ??= time
      if (time - this.quiet >= 105) this.last = null
      return
    }
    this.quiet = undefined
    if (
      this.last != null &&
      time - this.at > 240 &&
      level > Math.max(0.018, this.floor * 3.5)
    )
      this.last = null
    if (this.last != null) this.floor = Math.min(this.floor, level)
    if (this.last === note) {
      this.pending = null
      return
    }
    if (this.pending !== note) {
      this.pending = note
      this.since = time
      return
    }
    if (time - this.since < 105 || time - this.at < 235) return
    this.at = time
    this.last = note
    this.pending = null
    this.floor = level
    return note
  }
}
