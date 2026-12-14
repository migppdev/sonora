const $=id=>document.getElementById(id)
const names='Do Do♯ Re Re♯ Mi Fa Fa♯ Sol Sol♯ La La♯ Si'.split(' ')
const keys=names.map((n,i)=>{
 const b=document.createElement('button')
 b.textContent=n
 if(n.includes('♯')){
 b.className='black'
 b.style.left=([1,3,6,8,10].indexOf(i)+(i<5?1:2))*100/7+'%'
 b.ariaLabel=n.replace('♯',' sostenido')
 }
 b.onclick=()=>guess(i)
 $('keys').append(b)
 return b
})
;[6,10,19,12,24,38,21,32,49,56,31,17,26,13,9,21,37,24,44,32,18,24,12,9,16,7,5].forEach((h,i)=>{
 const bar=document.createElement('i')
 bar.style.cssText='height:'+h+'px;animation-delay:-'+i*.137+'s'
 $('wave').append(bar)
})
let chord=false,minor=false,target,quality,heard,answered,round,total,exact,ctx,master,voice,version=0,timer
let liveMode=false
const cache={}
const dialog=document.querySelector('dialog')
function modal(html,label,fn){
 $('content').innerHTML=html
 $('confirm').textContent=label
 $('confirm').onclick=()=>{dialog.close();fn?.()}
 dialog.showModal()
}
$('close').onclick=()=>dialog.close()
$('help').onclick=()=>modal('<h2>Cómo jugar</h2><p>Elige un instrumento y pulsa <b>Escuchar</b>. Puedes repetir el sonido tantas veces como quieras.</p><p>En <b>Notas</b>, pulsa la tecla que has oído. En <b>Acordes</b>, selecciona mayor o menor y pulsa la nota fundamental del acorde.</p><p>Un acierto suma 100 puntos. Se restan 15 por cada semitono de distancia dentro de la octava y 30 si confundes mayor y menor. El mínimo es 0.</p><p>Juega 10 rondas por modo. Cambiar de modo inicia otra partida.</p><p><small>Muestras de <a href="https://github.com/nbrosowsky/tonejs-instruments">Tone.js Instruments</a>, recortadas y normalizadas bajo <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>.</small></p>','Entendido')
function stop(){
 version++
 voice?.disconnect()
 clearTimeout(timer)
 $('wave').className=''
}
function load(file){
 if(!cache[file])cache[file]=fetch(file).then(r=>r.arrayBuffer()).then(a=>ctx.decodeAudioData(a)).catch(e=>{delete cache[file];throw e})
 return cache[file]
}
async function play(){
 if(liveMode){pauseInput();$('question').textContent="Toca la nota";$('hint').textContent="Preparando la nota…"}
 stop()
 const id=version
 try{
 ctx??=new AudioContext()
 if(!master){master=ctx.createGain();master.connect(ctx.destination)}
 await ctx.resume()
 const inst=$('instrument').value
 const tones=(chord?[0,quality?3:4,7]:[0]).map(x=>target+x)
 const sounds=await Promise.all(tones.map(async t=>{
 const base=(inst==='guitar-acoustic'?[0,4,7,12]:[0,4,7,12,16,19]).reduce((a,b)=>Math.abs(a-t)<Math.abs(b-t)?a:b)
 const file=inst+({0:'C',4:'E',7:'G'})[base%12]+(base<12?4:5)+'.mp3'
 return [await load(file),2**((t-base)/12)]
 }))
 if(version!==id)return
 master.gain.value=$('volume').value/100
 voice=ctx.createGain()
 voice.connect(master)
 const now=ctx.currentTime+.015
 voice.gain.setValueAtTime(1/tones.length,now)
 voice.gain.setValueAtTime(1/tones.length,now+1.32)
 voice.gain.linearRampToValueAtTime(0,now+1.82)
 sounds.forEach(([buffer,rate])=>{
 const src=ctx.createBufferSource()
 src.buffer=buffer;src.playbackRate.value=rate
 src.connect(voice);src.start(now);src.stop(now+1.84)
 })
 if(liveMode){
   $('wave').className='live'
   $('hint').textContent='Escucha y espera tu turno…'
   $('action').textContent='Repetir'
   timer=setTimeout(()=>{if(id===version)listen()},2200)
   return
 }
 heard=true
 $('wave').className='live'
 $('action').textContent='Repetir'
 if(!answered)$('hint').textContent=chord?'Elige el tipo y pulsa la fundamental.':'Elige la tecla que has oído.'
 timer=setTimeout(()=>$('wave').className='',1830)
 }catch(e){if(version===id){if(liveMode)$('action').textContent='Reintentar';$('hint').textContent='No se pudo reproducir. Inténtalo de nuevo.'}}
}
$('volume').oninput=()=>{if(master)master.gain.value=$('volume').value/100}
$('play').onclick=play
$('instrument').onchange=()=>{
 $('icon').innerHTML=['<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M8 5v15m8-15v15M6 4v9h3V4m5 0v9h3V4" fill="currentColor"/>','<path d="M14 9L21 2l1 2-7 7q2 4-2 5-2 7-8 4t-1-10q4 0 5-2t5 1Z"/><circle cx="10" cy="13" r="2"/>','<path d="M11 8l7-7 2 2-7 7q4 2 1 4-3-1-3 2 0 6-6 4t-1-8q3 1 3-2-2-4 4-2ZM5 17l8-8M15 22l7-12"/>'][$('instrument').selectedIndex]
 if(liveMode){if(stream&&!answered)play()}else if(heard)play()
}
$('instrument').onchange()
const types=[...$('quality').children]
function setType(m){
 minor=m
 types.forEach((b,i)=>{b.classList.toggle('on',!!i===m);b.setAttribute('aria-pressed',!!i===m)})
}
types.forEach((b,i)=>b.onclick=()=>setType(!!i))
function prepare(){
 stop()
 heard=answered=false
 target=Math.floor(Math.random()*12)
 quality=Math.random()<.5
 $('round').textContent=round
 $('progress').innerHTML='<i class="done"></i>'.repeat(round-1)+'<i class="current"></i>'+'<i></i>'.repeat(10-round)
 $('question').textContent=chord?'¿Qué acorde suena?':'¿Qué nota suena?'
 $('hint').textContent=chord?'Escucha y elige el tipo y la nota fundamental.':'Escucha el sonido y elige una tecla.'
 $('action').textContent='Escuchar'
 $('result').hidden=true
 keys.forEach(b=>{b.classList.remove('right','wrong');b.disabled=false})
 types.forEach(b=>b.disabled=false)
 setType(false)
 if(liveMode)prepareMic()
}
function start(mode){
 $('play').hidden=false
 chord=mode
 round=1;total=exact=0
 $('points').textContent=0
 $('quality').hidden=!mode
 ;[$('notes'),$('chords')].forEach((b,i)=>{b.classList.toggle('on',!!i===mode);b.setAttribute('aria-pressed',!!i===mode)})
 prepare()
}
function restart(mode){
 if(answered||round>1||(liveMode&&tries.length))modal('<h2>¿Empezar de nuevo?</h2><p>Perderás los puntos de esta partida.</p>','Nueva partida',()=>start(mode))
 else start(mode)
}
$('reset').onclick=()=>restart(chord)
$('notes').onclick=()=>chord&&restart(false)
$('chords').onclick=()=>!chord&&restart(true)
function score(d,error){return Math.max(0,100-15*Math.min(d,12-d)-(error?30:0))}
function guess(i){
 if(answered)return
 if(!heard){$('hint').textContent='Pulsa Escuchar antes de responder.';$('play').focus();return}
 answered=true
 const pts=score(Math.abs(i-target),chord&&minor!==quality)
 total+=pts
 if(pts===100)exact++
 $('points').textContent=total
 $('question').textContent=pts===100?'¡Correcto!':pts>=70?'¡Casi!':'Era '+names[target]+(chord?(quality?' menor':' mayor'):'')
 const answer=names[target]+(chord?(quality?' menor':' mayor'):'')
 $('hint').textContent=(pts>=70?answer+' · ':'')+'+'+pts+' puntos'
 keys[i].classList.add(pts===100?'right':'wrong')
 if(i!==target)keys[target].classList.add('right')
 ;[...keys,...types].forEach(b=>b.disabled=true)
 $('result').hidden=false
 $('next').textContent=round===10?'Ver resultado':'Siguiente ronda'
}
$('next').onclick=()=>{
 if(liveMode)return advanceMic()
 if(round===10)modal('<h2>'+total+' de 1000 puntos</h2><p>Has acertado '+exact+' de 10 en el modo '+(chord?'Acordes':'Notas')+'.</p>','Volver a jugar',()=>start(chord))
 else{round++;prepare();play()}
}
start(false)
