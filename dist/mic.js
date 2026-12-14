let stream,input,analyser,frame,loop,advance,request=0,tries=[],listening=false
const tracker=new Tracker(),awards=[100,70,40]
const meter=$('meter').firstElementChild
const originalHelp=$('help').onclick
const micIcon=$('perform').querySelector('svg').outerHTML
const playIcon=$('play').querySelector('svg').outerHTML
function status(){
 $('connection').textContent=stream?'Conectado':'Sin conectar'
 $('detach').hidden=!stream
 $('led').classList.toggle('active',!!stream)
 $('play').querySelector('svg').outerHTML=liveMode&&!stream?micIcon:playIcon
 $('action').textContent=liveMode&&!stream?'Conectar micro':'Escuchar'
}
function pauseInput(){
 listening=false
 cancelAnimationFrame(loop)
 meter.style.width='0%'
 tracker.reset()
}
function disconnect(){
 if($('tuner')&&dialog.open)dialog.close()
 request++
 pauseInput()
 stop()
 stream?.getTracks().forEach(t=>t.stop())
 stream=null
 input?.disconnect()
 input=analyser=null
 $('testMic').disabled=false
 $('play').disabled=false
 status()
 if(liveMode&&!answered)$('hint').textContent='Conecta el micrófono para escuchar la nota.'
}
function changePage(toMic){
 if(toMic===liveMode)return
 const change=()=>{
 clearTimeout(advance)
 disconnect()
 liveMode=toMic
 document.body.classList.toggle('performing',toMic)
 $('tabs').hidden=$('keys').hidden=toMic
 $('studio').hidden=$('micStatus').hidden=!toMic
 $('ear').removeAttribute('aria-current')
 $('perform').removeAttribute('aria-current')
 $(toMic?'perform':'ear').setAttribute('aria-current','page')
 tries=[]
 start(false)
 }
 if(round>1||answered||tries.length)modal('<h2>¿Cambiar de sección?</h2><p>Se terminará la partida actual.</p>','Cambiar de sección',change)
 else change()
}
$('perform').onclick=()=>changePage(true)
$('ear').onclick=()=>changePage(false)
$('detach').onclick=disconnect
window.addEventListener('pagehide',()=>{if(liveMode)disconnect()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&liveMode&&stream)disconnect()})
$('help').onclick=()=>liveMode?modal('<h2>Toca la nota</h2><p>Conecta el micrófono y escucha la nota del instrumento elegido. Cuando veas <b>Tu turno</b>, toca la misma nota en cualquier octava.</p><p>Toca una sola nota cada vez. Si la repites, deja un breve silencio entre intentos. Puedes volver a escuchar el ejemplo gratis.</p><p>Ganas <b>100, 70 o 40 puntos</b> según cuándo aciertes. Al tercer fallo, la ronda vale 0 y el juego avanza solo.</p><p>Usa auriculares y busca un lugar tranquilo. El micrófono se desconecta al salir de esta sección.</p>','Entendido'):originalHelp()
function renderAttempts(){
 $('attempts').textContent='Intentos · '+tries.length+' de 3'
 Array.from($('slots').children).forEach((el,i)=>{
 const used=i<tries.length,hit=tries[i]===target
 el.className=used?(hit?'hit':'miss'):i===tries.length&&!answered?'active':''
 el.innerHTML='<b>'+(used?names[tries[i]]:'—')+'</b>'+(used?(hit?'Acierto':'Fallo'):answered?'Sin usar':awards[i]+' pts')
 })
}
function prepareMic(){
 clearTimeout(advance)
 pauseInput()
 tries=[]
 $('question').textContent='Toca la nota'
 $('hint').textContent=stream?'Escucha la nota y repítela en tu instrumento.':'Conecta el micrófono para escuchar la nota.'
 $('play').hidden=false
 $('tip').textContent='El audio se analiza en tu dispositivo y no se guarda.'
 status()
 renderAttempts()
}
async function connect(test=false){
 if(!navigator.mediaDevices?.getUserMedia){
 $('hint').textContent='Abre la página en un navegador con acceso al micrófono.'
 return
 }
 const id=++request
 $('testMic').disabled=true
 $('play').disabled=true
 $('hint').textContent='Permite el acceso al micrófono en tu navegador.'
 try{
 ctx??=new AudioContext()
 await ctx.resume()
 const audio=await navigator.mediaDevices.getUserMedia({audio:{autoGainControl:false,echoCancellation:false,noiseSuppression:false}})
 if(id!==request){audio.getTracks().forEach(t=>t.stop());return}
 stream=audio
 stream.getAudioTracks()[0].onended=()=>{if(stream===audio)disconnect()}
 input=ctx.createMediaStreamSource(audio)
 analyser=ctx.createAnalyser()
 analyser.fftSize=ctx.sampleRate>60000?8192:4096
 frame=new Float32Array(analyser.fftSize)
 input.connect(analyser)
 status()
 if(test)runTest()
 else play()
 }catch(err){
 if(id!==request)return
 disconnect()
 $('hint').textContent=err.name==='NotAllowedError'?'Activa el permiso del micrófono en tu navegador y vuelve a intentarlo.':'Comprueba que el micrófono esté conectado y disponible.'
 }finally{if(id===request){$('testMic').disabled=false;$('play').disabled=false}}
}
$('play').onclick=()=>liveMode&&!stream?connect():play()
function listen(){
 if(!stream||answered)return
 $('wave').className=''
 $('question').textContent='Tu turno'
 $('hint').textContent='Toca una nota en tu instrumento.'
 $('tip').textContent='Puedes tocar en cualquier octava. Deja una pausa entre notas.'
 listening=true
 let prev=-Infinity
 function tick(now){
 if(!listening)return
 loop=requestAnimationFrame(tick)
 if(dialog.open||document.hidden){tracker.reset();return}
 if(now-prev<24)return
 prev=now
 analyser.getFloatTimeDomainData(frame)
 const info=measure(frame,ctx.sampleRate)
 meter.style.width=Math.min(100,info.level*800)+'%'
 const note=tracker.feed(info,now)
 if(note!=null)attempt(note%12)
 }
 loop=requestAnimationFrame(tick)
}
function attempt(note){
 if(!listening||answered)return
 tries.push(note)
 const hit=note===target
 answered=hit||tries.length===3
 renderAttempts()
 if(!answered){
 $('hint').textContent='Has tocado '+names[note]+'. '+(tries.length===1?'Quedan 2 intentos.':'Queda 1 intento.')
 return
 }
 pauseInput()
 const pts=hit?awards[tries.length-1]:0
 total+=pts
 if(hit)exact++
 $('points').textContent=total
 $('question').textContent=hit?'¡Correcto!':'Era '+names[target]
 $('hint').textContent=names[target]+' · +'+pts+' puntos'
 $('play').hidden=true
 $('tip').textContent=hit?'¡Nota acertada!':round<10?'Siguiente ronda en unos segundos…':'Partida terminada.'
 $('next').textContent=round===10?'Ver resultado':'Siguiente ronda'
 $('result').hidden=false
 if(!hit)advance=setTimeout(autoNext,2400)
}
function autoNext(){
 if(dialog.open||document.hidden){advance=setTimeout(autoNext,400);return}
 advanceMic()
}
function advanceMic(){
 clearTimeout(advance)
 if(round===10){
 disconnect()
 modal('<h2>'+total+' de 1000 puntos</h2><p>Has tocado correctamente '+exact+' de 10 notas.</p>','Volver a jugar',()=>start(false))
 }else{
 round++
 prepare()
 if(stream)play()
 }
}
$('testMic').onclick=()=>stream?runTest():connect(true)
function runTest(){
 pauseInput()
 stop()
 if(!answered){
 $('question').textContent='Toca la nota'
 $('hint').textContent='Pulsa Escuchar para jugar.'
 $('action').textContent='Escuchar'
 }
 modal('<div id="tuner"><h2>Prueba de micrófono</h2><p>Toca una nota y mantenla un instante.</p><output id="reading" aria-live="polite">—</output><p id="detected">Esperando sonido…</p><div id="signal"><div></div></div><small>Esta prueba no consume intentos ni suma puntos.</small></div>','Volver al juego')
 const detector=new Tracker()
 detector.reset()
 let previous=-Infinity,lastSound=-Infinity,animation
 function update(now){
 if(!dialog.open||!stream||!$('tuner'))return
 animation=requestAnimationFrame(update)
 if(now-previous<25)return
 previous=now
 analyser.getFloatTimeDomainData(frame)
 const info=measure(frame,ctx.sampleRate)
 $('signal').firstElementChild.style.width=Math.min(100,info.level*800)+'%'
 const note=detector.feed(info,now)
 if(info.note!=null)lastSound=now
 if(note!=null){
 $('reading').textContent=names[note%12]+(Math.floor(note/12)-1)
 $('detected').textContent='Nota detectada'
 }else if(now-lastSound>700){
 $('detected').textContent=info.level>.005?'Toca una sola nota':'Esperando sonido…'
 }
 }
 dialog.addEventListener('close',()=>cancelAnimationFrame(animation),{once:true})
 animation=requestAnimationFrame(update)
}
