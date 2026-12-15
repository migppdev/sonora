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
  const style = w.document.createElement('style')
  style.textContent = fs.readFileSync('dist/style.css', 'utf8')
  w.document.head.append(style)
  w.assert = assert
  w.HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  w.HTMLDialogElement.prototype.close = function () {
    this.open = false
    this.dispatchEvent(new w.Event('close'))
  }
  w.eval(
    ['language', 'pitch', 'pickers', 'repeat', 'glyphs', 'reading', 'game', 'mic', 'utilities']
      .map((f) => fs.readFileSync('dist/' + f + '.js', 'utf8'))
      .join('\n') +
      `
assert.equal(names[9],english?'A':'La')
for(const id of ['instrument','difficulty']){
 const toggle=$(id).nextElementSibling
 const list=toggle.nextElementSibling
 assert.equal(toggle.querySelectorAll('svg').length,2)
 toggle.click()
 assert(!list.hidden)
 assert.equal(list.querySelectorAll('button > svg:first-child').length,3)
 document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'End',bubbles:true}))
 assert.equal(document.activeElement,list.lastElementChild)
 document.activeElement.click()
 assert(list.hidden)
 assert.equal($(id).selectedIndex,2)
 assert.equal(toggle.textContent,$(id).options[2].textContent)
 toggle.click()
 document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))
 assert.equal(document.activeElement,toggle)
 assert(list.hidden)
 toggle.click()
 list.children[id==='instrument'?0:1].click()
}
assert.equal(document.querySelector('header .row').children.length,3)
assert.equal($('language').textContent,english?'Español':'English')
assert.equal($('ear').textContent,english?'Guess the sound':'Adivina el sonido')
assert(!$('help').closest('header'))
$('help').click()
assert(dialog.open)
assert.equal(dialog.querySelector('h2').textContent,english?'How to play':'Cómo jugar')
$('close').click()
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
$('help').click()
assert(dialog.open)
assert.equal(dialog.querySelector('h2').textContent,english?'Play the note':'Toca la nota')
$('close').click()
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
function choose(index){
 $('difficulty').selectedIndex=index
 $('difficulty').onchange()
}
choose(0)
start(true)
for(let n=0;n<50;n++){
 prepare()
 assert(naturals.includes(target))
 assert.equal(quality,0)
 assert($('quality').hidden)
 assert(keys[1].disabled)
}
choose(2)
assert.equal(names[1],english?'C♯':'Do♯')
$('notation').click()
assert.equal(names[1],english?'D♭':'Re♭')
for(let q=0;q<4;q++){
 start(true)
 quality=q
 target=2
 assert.deepEqual(Array.from(referenceTones()),[[2,6,9],[2,5,9],[2,5,8],[2,6,9,12]][q])
 heard=true
 types[q].click()
 guess(2)
 assert.equal(total,100)
}
start(false)
target=13
heard=true
guess(1)
assert.equal(total,70)
start(false)
target=23
assert.equal(referenceTones()[0],23)
heard=true
types[1].click()
guess(11)
assert.equal(total,100)
start(false)
assert.equal(keys[1].disabled,false)
assert(!$('quality').hidden)
plays=1
assert(!limited())
plays=2
assert(limited())
$('perform').click()
assert(!limited())
target=13
listening=true
attempt(61)
assert(!answered)
attempt(73)
assert.equal(total,70)
choose(0)
assert(dialog.open)
$('close').click()
assert.equal(level,2)
assert.equal($('difficulty').nextElementSibling.textContent,english?'Advanced':'Avanzado')
assert.equal(total,70)
choose(0)
$('confirm').click()
assert.equal(total,0)
assert.equal(level,0)
listening=true
attempt(target+48)
assert.equal(total,100)
$('scales').click()
$('confirm').click()
assert(scaleMode&&!liveMode)
assert.equal($('scales').getAttribute('aria-current'),'page')
$('help').click()
assert.equal(dialog.querySelector('h2').textContent,english?'Repeat the scale':'Repite la escala')
$('close').click()
const times=[]
ctx={currentTime:0,createGain:()=>({gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}}),
 createBufferSource:()=>({playbackRate:{},connect(){},start(at){times.push(at)},stop(){}})}
pianoBank=Array.from({length:24},()=>[{},1])
scheduleSounds(referenceTones().map(()=>[{},1]),0)
assert.equal(times.length,8)
assert(times.every((v,i)=>!i||v>times[i-1]))
function listenOnce(){
 assert(!limited())
 beginListening()
 assert(keys.every(k=>k.disabled))
 plays++
 finishListening()
}
function solve(){for(const n of referenceTones())keys[n%12].click()}
for(let difficulty=0;difficulty<3;difficulty++){
 start(false)
 choose(difficulty)
 const count=[2,4,6][difficulty]
 assert($('quality').hidden)
 for(let n=0;n<10;n++){
   assert(target>=0&&target<12)
   if(!level)assert(naturals.includes(target))
   assert(quality<count)
   quality=n%count
   const tones=referenceTones()
   assert.equal(tones.length,8)
   assert.equal(tones[0],target)
   assert.equal(tones[7],target+12)
   assert(tones.every((v,i)=>!i||v>tones[i-1]))
   assert.equal(plays,0)
   assert.equal(used,0)
   listenOnce()
   solve()
   assert.equal(total,(n+1)*100)
   if(n!==9)$('next').click()
 }
 $('next').click()
 assert(dialog.textContent.includes(english?'Scales':'Escalas'))
 $('confirm').click()
}
for(let misses=0;misses<=5;misses++){
 start(false)
 keys[1].click()
 assert.equal(take.length,0)
 listenOnce()
 listenOnce()
 listenOnce()
 assert(limited())
 assert($('play').disabled)
 $('instrument').onchange()
 for(let n=0;n<misses;n++){
   keys[0].click()
   assert(!$('abort').disabled)
   if(n%2===0)$('abort').click()
   else for(let j=1;j<8;j++)keys[0].click()
   assert.equal(take.length,0)
   assert.equal(used,n+1)
   assert($('abort').disabled)
   assert.equal(plays,3)
 }
 solve()
 assert(answered)
 assert.equal(total,100-20*misses)
 assert.equal(used,Math.min(misses+1,5))
 assert.equal($('sequence').querySelectorAll('.solution').length,8)
}
$('ear').click()
$('confirm').click()
assert(!scaleMode&&!liveMode)
assert(!$('tabs').hidden)
$('read').click()
assert(readingMode)
assert(!$('staff').hasAttribute('hidden'))
assert.notEqual(getComputedStyle($('staff')).display,'none')
assert.equal($('read').getAttribute('aria-current'),'page')
$('help').click()
assert.equal(dialog.querySelector('h2').textContent,english?'Read the note':'Lee la nota')
$('close').click()
for(const [bass,pitches] of [[false,[0,2,4,5,7,9,11,0,2,4,5,7,9]],[true,[4,5,7,9,11,0,2,4,5,7,9,11,0]]]){
 pitches.forEach((pitch,i)=>{
 for(const shift of [-1,0,1])assert.equal(staffPitch(bass,i-2,shift),(pitch+shift+12)%12)
 })
}
for(let difficulty=0;difficulty<4;difficulty++){
 readingButtons[difficulty].click()
 assert.equal(readingLevel,difficulty)
 assert.notEqual(getComputedStyle($('staff')).display,'none')
 assert.equal(readingSet.filter(n=>n.bass).length,difficulty?5:0)
 assert.equal(readingSet.filter(n=>n.alter).length,difficulty>=2?6:0)
 assert.equal(readingSet.filter(n=>n.step<0||n.step>8).length,difficulty===3?6:0)
 for(let n=1;n<=10;n++){
 assert.equal(round,n)
 assert(!heard)
 assert($('quality').hidden)
 assert.equal($('staff').querySelectorAll('path').length,8+Number(!!readingNote.alter)+Math.floor(Math.max(-readingNote.step,readingNote.step-8,0)/2))
 const correct=staffPitch(readingNote.bass,readingNote.step,readingNote.alter)
 assert.equal(correct,target)
 assert(!keys[correct].disabled)
 keys[correct].click()
 assert.equal(total,n*100)
 $('next').click()
 }
 assert(dialog.open)
 assert(dialog.textContent.includes(english?'Reading':'Lectura'))
 $('confirm').click()
}
keys[(target+1)%12].click()
assert.equal(total,85)
$('ear').click()
$('confirm').click()
assert(!readingMode&&$('staff').hasAttribute('hidden'))
assert.equal(getComputedStyle($('staff')).display,'none')
console.log('Passed',document.documentElement.lang)
`,
  )
  w.close()
}
