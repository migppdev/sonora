const { JSDOM } = require('jsdom'),
  assert = require('node:assert/strict'),
  fs = require('fs')
for (const lang of ['en', 'es']) {
  const dom = new JSDOM(fs.readFileSync('dist/index.html', 'utf8'), {
    url: 'https://example.com/?lang=' + lang,
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  })
  const w = dom.window
  w.assert = assert
  w.HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  w.HTMLDialogElement.prototype.close = function () {
    this.open = false
    this.dispatchEvent(new w.Event('close'))
  }
  w.eval(
    ['language', 'pitch', 'game', 'mic']
      .map((f) => fs.readFileSync('dist/' + f + '.js', 'utf8'))
      .join('\n') +
      `
assert.equal(names[9],english?'A':'La')
for(let mode of [true,false]){
 start(mode)
 guess(2);assert(!answered)
 for(let n=1;n<=10;n++){
 heard=true
 setType(quality)
 guess(target)
 guess(target)
 assert.equal(total,n*100)
 if(n!==10){round++;prepare()}
 }
 assert.equal(exact,10)
}
start(false)
$('perform').click()
assert(liveMode)
assert.equal($('action').textContent,english?'Connect mic':'Conectar micro')
let frameCallback
window.requestAnimationFrame=fn=>{frameCallback=fn;return 1}
ctx={sampleRate:48000}
analyser={getFloatTimeDomainData(){}}
frame=Float32Array.from({length:4096},(_,i)=>.1*Math.sin(2*Math.PI*440*i/48000))
stream={getTracks:()=>[]}
$('testMic').click()
for(let n=0;n<800;n+=30)frameCallback(n)
assert.equal($('reading').textContent,english?'A4':'La4')
assert.equal(tries.length,0)
$('confirm').click()
target=1
listen()
for(let n=0;n<1200;n+=30)frameCallback(n)
assert.equal(tries.length,1)
attempt(3);attempt(7);attempt(1)
assert.equal(tries.length,3)
assert.equal(total,0)
stream=null
autoNext()
assert.equal(round,2)
for(let n=0;n<3;n++){
 start(false)
 listening=true
 for(let j=0;j<n;j++)attempt((target+1)%12)
 attempt(target)
 assert.equal(total,[100,70,40][n])
}
$('ear').click()
$('confirm').click()
assert(!liveMode)
assert(!$('play').hidden)
console.log('Passed',document.documentElement.lang)
`,
  )
  w.close()
}
