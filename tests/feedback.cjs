const assert = require('node:assert/strict')
const fs = require('node:fs')
const { JSDOM } = require('jsdom')

async function testFeedback() {
  const { window } = new JSDOM(fs.readFileSync('dist/index.html', 'utf8'), {
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  })
  const played = []
  window.fetch = async (file) => ({ arrayBuffer: async () => file })
  window.AudioContext = class {
    currentTime = 0
    async resume() {}
    async decodeAudioData(file) {
      return file
    }
    createGain() {
      return {
        gain: { setValueAtTime() {}, linearRampToValueAtTime() {} },
        connect() {},
        disconnect() {},
      }
    }
    createBufferSource() {
      return {
        playbackRate: {},
        connect() {},
        stop() {},
        start() {
          played.push([this.buffer, this.playbackRate.value])
        },
      }
    }
  }
  window.assert = assert
  window.played = played
  window.flush = () => new Promise((resolve) => setImmediate(resolve))
  const scripts = Array.from(window.document.scripts, (script) =>
    fs.readFileSync('dist/' + script.getAttribute('src').split('?')[0], 'utf8'),
  )
  try {
    await window.eval(
      scripts.join('\n') +
        `
    ;(async()=>{
      for (let i=0;i<3;i++) {
        $('instrument').selectedIndex=i
        for (const correct of [false,true]) {
          level=2
          start(false)
          target=21
          await play()
          await play()
          assert(limited())
          const count=played.length
          setType(correct?1:0)
          keys[correct?9:2].click()
          await flush()
          assert.equal(played.length,count+1)
          assert.deepEqual(played.at(-1),played[count-1])
          assert.equal(total===100,correct)
        }
      }
      start(true)
      await play()
      const count=played.length
      keys[0].click()
      await flush()
      assert.equal(played.length,count)
      readingMode=true
      start(false)
      readingNote={bass:true,step:0,alter:0}
      target=7
      await play()
      assert.equal(played.length,count)
      keys[2].click()
      await flush()
      assert.equal(played.length,count+1)
      assert.equal(played.at(-1)[0],'pianoC4.mp3'); assert.equal(played.at(-1)[1],2**(-17/12))
      assert.equal(staffSemitones({bass:false,step:2,alter:1}),8)
      assert.equal(staffSemitones({bass:true,step:10,alter:0}),0)
    })()`,
    )
  } finally {
    window.close()
  }
  console.log('Correct-note feedback passed')
}
testFeedback()
