const fs = require('node:fs')
const assert = require('node:assert/strict')
const { JSDOM } = require('jsdom')
async function run(lang) {
  const { window: w } = new JSDOM(fs.readFileSync('dist/index.html', 'utf8'), {
    url: 'https://example.com/?lang=' + lang,
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  })
  let ended = 0
  const track = {
    stop() {
      ended++
    },
  }
  w.navigator.mediaDevices = {
    getUserMedia: async () => ({
      getTracks: () => [track],
      getAudioTracks: () => [track],
    }),
  }
  w.AudioContext = class {
    currentTime = 0
    sampleRate = 48000
    async resume() {}
    createGain() {
      return { gain: {}, connect() {}, disconnect() {} }
    }
    createBuffer(channels, length, rate) {
      const samples = new Float32Array(length)
      return { duration: length / rate, getChannelData: () => samples }
    }
    createBufferSource() {
      return {
        playbackRate: {},
        connect() {},
        disconnect() {},
        start(at, offset) {
          this.offset = offset
        },
        stop() {
          this.stopped = true
        },
      }
    }
    createMediaStreamSource() {
      return { connect() {}, disconnect() {} }
    }
    createAnalyser() {
      return {
        getFloatTimeDomainData(data) {
          for (let i = 0; i < data.length; i++)
            data[i] = 0.2 * Math.sin((i * 2 * Math.PI * 110) / 48000)
        },
      }
    }
  }
  w.requestAnimationFrame = (cb) => {
    w.lastFrame = cb
    return 5
  }
  w.assert = assert
  const scripts = [...w.document.scripts].map((script) =>
    fs.readFileSync('dist/' + script.getAttribute('src').split('?')[0], 'utf8'),
  )
  try {
    await w.eval(
      scripts.join('\n') +
        `
 ;(async()=>{
 $('utilities').click()
 assert($('games').hidden&&!$('toolbox').hidden)
 assert.equal($('utilities').getAttribute('aria-current'),'page')
 assert.equal($('metroTitle').textContent,english?'Metronome':'Metrónomo')
 tapTempo(500);tapTempo(1000)
 assert.equal($('tempo').value,'120')
 for(const button of $('signatures').children){
 button.click()
 assert.equal(beats,parseInt(button.textContent))
 }
 await startBeat()
 const initial=beatSource
 assert(initial.loop)
 assert.equal(initial.buffer.duration,3)
 assert.equal(clickBus.gain.value,.85)
 const samples=initial.buffer.getChannelData(0)
 for(let i=0;i<6;i++){
 const hz=i===0?1450:i===3?1100:810
 const click=samples.subarray(i*24000,(i+1)*24000)
 assert(Math.max(...click)>.9)
 assert(Math.abs(click[120]-.92*Math.sin(2*Math.PI*hz*120/48000))<.00001)
 assert(click.subarray(3600).every(v=>v===0))
 }
 function hideTab(hidden){
 Object.defineProperty(document,'hidden',{value:hidden,configurable:true})
 document.dispatchEvent(new Event('visibilitychange'))
 }
 hideTab(true)
 ctx.currentTime=61.25
 hideTab(false)
 window.lastFrame()
 assert(!initial.stopped)
 assert($('beatLights').children[2].classList.contains('lit'))
 $('clickVolume').value=0
 $('clickVolume').oninput()
 assert.equal(clickBus.gain.value,0)
 setTempo(60)
 assert(initial.stopped)
 assert.equal(beatSource.offset,2.5)
 $('accent').click()
 const plain=beatSource.buffer.getChannelData(0)
 assert.deepEqual(plain.slice(0,3600),plain.slice(48000,51600))
 selectMeter(3)
 assert.equal(beatSource.buffer.duration,3)
 const last=beatSource
 $('startBeat').click()
 assert(last.stopped&&!clickBus)
 await startBeat()
 $('tuneTab').click()
 assert(!clickBus)
 for(const rate of [44100,48000,96000]){
 for(const [index,hz] of [82.407,110,146.832,196,246.942,329.628].entries()){
 for(const cents of [-33,0,25]){
 const delta=2*Math.PI*hz*2**(cents/1200)/rate
 const data=Float32Array.from({length:rate>60000?8192:4096},(_,i)=>.1*Math.sin(delta*i)+.055*Math.sin(2*delta*i))
 const result=tuningFor(measure(data,rate).frequency,-1)
 assert.equal(result.index,index)
 assert(Math.abs(result.cents-cents)<=2)
 }
 }
 }
 await activateTuner()
 for(let n=100;n<=400;n+=100)window.lastFrame(n)
 assert($('tunePanel').classList.contains('in-tune'))
 assert.equal($('stringNote').textContent,english?'A2':'La2')
 $('strings').lastElementChild.click()
 displayTuning(325)
 assert.equal($('stringNote').textContent,english?'E4':'Mi4')
 assert($('tuneStatus').textContent.includes(english?'low':'Grave'))
 hideTab(true)
 assert(!tuneStream)
 $('ear').click()
 assert(!tuneStream&&$('toolbox').hidden&&!$('games').hidden)
 assert.equal($('ear').getAttribute('aria-current'),'page')
 })()`,
    )
    assert.equal(ended, 1)
  } finally {
    w.close()
  }
}
Promise.all(['en', 'es'].map(run)).then(() => console.log('Utilities passed'))
