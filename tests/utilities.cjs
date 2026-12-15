const fs = require('node:fs')
const assert = require('node:assert/strict')
const { JSDOM } = require('jsdom')
async function run(lang) {
  const { window: w } = new JSDOM(fs.readFileSync('dist/index.html', 'utf8'), {
    url: 'https://example.com/?lang=' + lang,
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  })
  const clicks = []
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
      return {
        gain: {
          setValueAtTime() {},
          linearRampToValueAtTime() {},
          exponentialRampToValueAtTime() {},
        },
        connect() {},
        disconnect() {},
      }
    }
    createOscillator() {
      return {
        frequency: {},
        connect() {},
        start(at) {
          clicks.push([at, this.frequency.value])
        },
        stop() {},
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
  w.clicks = clicks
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
 for(let i=1;i<=6;i++){
 ctx.currentTime=i*.5
 scheduleBeats()
 }
 assert.equal(clicks.length,7)
 for(let i=0;i<7;i++){
 assert.equal(clicks[i][0],.04+i*.5)
 assert.equal(clicks[i][1],i%6===0?1450:i===3?1100:810)
 }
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
