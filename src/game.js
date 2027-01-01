'use strict'
const $=selector=>document.querySelector(selector)
const world=$('#world'),dialog=$('dialog'),panel=$('#panel')
const copy=value=>JSON.parse(JSON.stringify(value))
const storageMessage='Your garden lives in this browser. Back it up in Settings.'
let opened
try{opened=load(localStorage)}catch{opened={status:'inaccessible'}}
let s=opened.state||start(),confirmed=copy(s),locked=!opened.state
let repairing=false,writer=true,releaseWriter,serial=0,commandNotice=false
let hasStoryMail=false
let cat,camX,camY,target=null,keys=new Set(),dirty=false,lastSave=0
let last=0,lastReport=-1,facing='down',pose='',poseUntil=0,walkBeat=0
const growthFade=Array(6).fill(0)
const readyFade=Array(6).fill(0)
let audio,timer,nearby='',arrivalEarnings=0,elapsedAway=0,refreshPage=null
const motionOff=()=>s.reduce||!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
function warn(message){
  locked=true
  $('#warning').textContent=message+' · Save options'
}
function save(passive=false){
  if(!writer||locked){s=copy(confirmed);return false}
  try{
    if(repairing){
      replaceSave(localStorage,s,null)
      repairing=false;opened={status:'valid',state:s}
      $('#warning').textContent=''
    }else persist(localStorage,s)
    confirmed=copy(s)
    cloudSaved(passive)
    hasStoryMail=newStoryMail()
    dirty=false
    return true
  }catch(error){
    s=copy(confirmed)
    warn(error.code==='stale'?'Another tab changed this world. Reload to continue.':'Saving paused. Your last confirmed world is protected.')
    return false
  }
}
function command(type,payload={}){
  if(locked||!writer){recovery();return false}
  const now=Date.now()
  const result=transact(s,{id:now+'-'+s.revision+'-'+(++serial),type,payload,expectedRevision:s.revision},now)
  if(!result.ok){hint('That action is no longer available.');return false}
  s=result.state
  if(!s.noticeSeen){s.noticeSeen=true;commandNotice=true}
  if(!save()){recovery();return false}
  $('#welcome').hidden=true
  if(type==='DELIVER'||type==='LANTERN')paintWorld()
  if(commandNotice){
    commandNotice=false
    $('#saveNote').hidden=false
  }
  return true
}
function claimWorld(){
  if(!window.navigator?.locks?.request)return
  writer=false
  window.navigator.locks.request(key+'.writer',{ifAvailable:true},lock=>{
    if(!lock){warn('This garden is open in another tab. Close it and reload here.');return}
    writer=true;ready()
    return new Promise(resolve=>{releaseWriter=resolve})
  }).catch(()=>warn('Cannot secure this save. Try opening in your regular browser.'))
}
function tone(hz=600){
  if(s.quiet||!window.AudioContext||!s.volume)return
  try{
    audio??=new AudioContext()
    const o=audio.createOscillator(),g=audio.createGain()
    o.frequency.value=hz
    o.connect(g).connect(audio.destination)
    g.gain.value=s.volume*.001
    g.gain.exponentialRampToValueAtTime(.00001,audio.currentTime+.6)
    o.start();o.stop(audio.currentTime+.61)
  }catch{ /* Audio is optional. */ }
}
function hint(msg){
  clearTimeout(timer)
  $('output').textContent=msg
  if(msg)timer=setTimeout(()=>hint(''),4000)
}
function thumbnail(type,size=26){
  const a=surface(size,size)
  c=a.getContext('2d')
  icon(type,size/2,size/2)
  a.setAttribute('aria-hidden','true')
  return a
}
function update(){
  updateLocation()
  $('#sound').replaceChildren(thumbnail(s.quiet?'Muted':'Sound'))
  $('#sound').setAttribute('aria-label',s.quiet?'Turn sound on':'Mute sound')
}
function reset(){
  hasStoryMail=newStoryMail()
  cat={x:s.x,y:s.y,act:'idle',until:last+5,turn:0}
  for(const [dx,dy] of [[22,10],[-22,10],[0,-24],[0,24],[12,0],[-12,0]]){
    if(!blocked(s.x+dx,s.y+dy,s.inside,s.design)){
      cat.x+=dx;cat.y+=dy;break
    }
  }
  camX=s.x;camY=s.y-(s.inside?42:10)
  target=null;keys.clear();update()
}
function resize(){
  const scale=Math.max(innerWidth/920,innerHeight/620,Math.min(innerWidth/550,innerHeight/350),Math.min(innerHeight/380,innerWidth/224))
  world.width=Math.floor(innerWidth/scale)
  world.height=Math.floor(innerHeight/scale)
}
onresize=resize;resize()
const dist=(a,x,y)=>Math.hypot(a.x-x,a.y-y)
function face(dx,dy){
  // Vertical intent owns diagonal facing so W+A/W+D always use the original
  // back preview and S+A/S+D always use the original front preview.
  if(dy<0)facing='up'
  else if(dy>0)facing='down'
  else if(dx>0)facing='right'
  else if(dx<0)facing='left'
}
function indoorPath(x,y){
  const p=s.design,from=Layout.tile(s.x,s.y),queue=[from],previous=new Map([[from,-1]])
  let closest=from,best=Infinity
  for(const i of queue){
    const [u,v]=Layout.point(i),d=Math.hypot(u-x,v-y)
    if(d<best){closest=i;best=d}
    for(const [edge,j] of Layout.sides(i)){
      if(previous.has(j)||!Layout.passable(p,j)||!Layout.open(p,edge))continue
      previous.set(j,i);queue.push(j)
    }
  }
  const result=[]
  if(!Layout.blocked(p,x,y))result.push([x,y])
  if(closest!==from||!result.length)for(let i=closest;i>=0;i=previous.get(i))result.push(Layout.point(i))
  return result
}
function pathTo(x,y){
  if(s.inside)return indoorPath(x,y)
  const queue=[[Math.round(s.x),Math.round(s.y),null]],seen=new Set()
  let best=Infinity,end
  for(let i=0;i<queue.length;i++){
    const v=queue[i],[a,b]=v
    const d=Math.hypot(a-x,b-y)
    if(d<best){best=d;end=v}
    if(d<5)break
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(dx||dy){
      const X=a+dx*7,Y=b+dy*7,id=X+Y*920
      if(seen.has(id)||blocked(X,Y,false,s.design)||blocked(a+dx*3,b+dy*3,false,s.design))continue
      seen.add(id);queue.push([X,Y,v])
    }
  }
  const steps=[]
  if(!blocked(x,y,false,s.design)&&best<8)steps.push([x,y])
  while(end){steps.push(end);end=end[2]}
  return steps
}
function walk(x,y,done){
  $('#welcome').hidden=true
  if(!s.moved){s.moved=true;hint('')}
  target={steps:pathTo(x,y),done}
}
function visit(type,i){
  if(dialog.open)dialog.close()
  if(type==='Map')return mapMenu()
  if(type==='Bag')return bag()
  if(type==='Cat')return catMenu()
  if(type==='Build')return plan()
  if(type==='Florist')return shop()
  if(type==='Cottage'&&s.inside)return transition()
  if(s.inside)transition()
  if(type==='Garden')walk(229,353,()=>garden(i))
  if(type==='Mail')walk(736,304,mail)
  if(type==='Cottage')walk(636,246,transition)
  if(type==='Cart')walk(540,487,()=>shop())
  if(type==='Lake')walk(280,208,()=>{
    tone(392);hint(s.discoveries[2]?'A copper tail slips beneath the lily pads.':'A ripple slips between the lily pads.')
  })
}
function transition(){
  s.inside=!s.inside
  if(s.inside)[s.x,s.y]=Layout.point(Layout.entrance(s.design))
  else {s.x=636;s.y=251}
  if(!save())return
  reset();hint(s.inside?'Tap Build to decorate. The gold step leads outside.':'Cottage lane')
}
function napSpot(){
  if(!s.inside||s.bond<9)return
  const p=s.design
  for(let e=0;e<p.edges.length;e++)if(p.edges[e]===2){
    const i=Layout.ends(e).find(j=>Layout.passable(p,j))
    if(i!==undefined)return Layout.point(i)
  }
  const bed=p.items.indexOf(4)
  if(bed!==-1){
    const spot=Layout.sides(bed).find(([,j])=>Layout.passable(p,j))
    if(spot)return Layout.point(spot[1])
  }
}
function move(a,x,y,d){
  const k=Math.min(1,d/(dist(a,x,y)||1))
  const X=a.x+(x-a.x)*k,Y=a.y+(y-a.y)*k
  if(!blocked(X,Y,s.inside,s.design)){a.x=X;a.y=Y}
  else if(!blocked(X,a.y,s.inside,s.design))a.x=X
  else if(!blocked(a.x,Y,s.inside,s.design))a.y=Y
}
function tick(t,dt){
  const dx=+keys.has('d')-keys.has('a'),dy=+keys.has('s')-keys.has('w')
  const x=s.x,y=s.y
  if(dx||dy){
    $('#welcome').hidden=true
    if(!s.moved){s.moved=true;hint('')}
    target=null;face(dx,dy);move(s,x+dx*10,y+dy*10,dt*85)
  }else if(target){
    const v=target.steps.at(-1)
    if(!v){
      const fn=target.done;target=null;fn?.()
      return false
    }
    face(v[0]-x,v[1]-y);move(s,v[0],v[1],dt*100)
    if(dist(s,...v)<.1||x===s.x&&y===s.y)target.steps.pop()
  }
  if(x!==s.x||y!==s.y){
    face(s.x-x,s.y-y)
    walkBeat+=Math.hypot(s.x-x,s.y-y)
    dirty=true;updateLocation()
  }
  if(dirty&&t-lastSave>.4){save();lastSave=t;dirty=false}
  if(t>=cat.until){
    if(s.follow&&s.name){
      cat.act='follow'
      if(dist(cat,s.x,s.y)>18)move(cat,s.x,s.y,dt*81)
      if(dist(cat,s.x,s.y)>70){cat.x=s.x;cat.y=s.y}
    }else{
      cat.turn++
      cat.act=['nap','idle','wander','stretch','wander'][cat.turn%5]
      cat.until=t+(cat.act==='wander'?2:5)
      if(cat.act==='nap'){
        const spot=napSpot()
        if(spot){cat.x=spot[0];cat.y=spot[1]}
      }
      cat.X=s.x+Math.cos(cat.turn*2)*24
      cat.Y=s.y+Math.sin(cat.turn)*10
    }
  }
  if(cat.act==='wander')move(cat,cat.X,cat.Y,dt*14)
  if(cat.act==='stretch'&&cat.until-t<3)cat.act='idle'
  return x!==s.x||y!==s.y
}
function updateLocation(){
  $('#locationName').textContent=s.inside?(s.design.floor[Layout.tile(s.x,s.y)]===5?'Balcony':'My cottage'):
    s.y<232&&s.x<340?'Moonlit Lake':s.x<325?'Lily garden':s.y>420?'Flower market':s.x>560?'Cottage lane':'Lily Clearing'
}
function flush(){keys.clear();if(dirty&&writer&&!locked)save()}
onblur=flush
onpagehide=()=>{flush();if(releaseWriter){writer=false;releaseWriter()}}
window.addEventListener?.('pageshow',e=>{if(e.persisted)location.reload()})
document.onvisibilitychange=()=>{if(document.hidden)flush();else if(writer&&!locked&&!repairing)welcomeBack()}
const keyMap={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'}
onkeyup=e=>keys.delete(keyMap[e.key.toLowerCase()]||e.key.toLowerCase())
onkeydown=e=>{
  if(dialog.open||e.ctrlKey||e.metaKey||e.altKey)return
  const k=e.key.toLowerCase()
  if(keyMap[k]||['w','a','s','d'].includes(k)){keys.add(keyMap[k]||k);e.preventDefault()}
  else if(!e.repeat){
    if(k==='escape')settings()
    if(k==='e')visit(contextAction()||'Map')
    if(k==='i')visit('Bag')
    if(k==='b')visit('Build')
    if(k==='m')mapMenu()
  }
}
function contextAction(){
  if(s.inside&&Layout.tile(s.x,s.y)===Layout.entrance(s.design))return 'Cottage'
  if(!s.inside){
    if(dist(s,540,467)<38)return 'Florist'
    if(dist(s,742,292)<38)return 'Mail'
    if(dist(s,636,240)<38)return 'Cottage'
    if(dist(s,230,321)<70)return 'Garden'
    if(dist(s,396,300)<32)return 'Map'
  }
  if(dist(s,cat.x,cat.y)<38)return 'Cat'
  return ''
}
function updateContext(){
  const action=target||keys.size?'':contextAction()
  const label=({Cat:s.name?'Visit '+s.name:'Say hello',Cottage:s.inside?'Leave cottage':'Enter cottage',
    Garden:'Tend lilies',Florist:'Open cart',Mail:'Read mail',Map:'Read signpost'})[action]||''
  const b=$('#nearby')
  if(nearby!==label){b.textContent=label;b.hidden=!label;b.onclick=()=>visit(action);nearby=label}
}
function useDoor(x,y){
  for(let i=0;i<s.design.edges.length;i++){
    if(s.design.edges[i]!==3||!Layout.outside(s.design,i))continue
    const cell=Layout.ends(i).find(j=>s.design.floor[j])
    const [a,b]=Layout.point(cell)
    const d=Layout.sides(cell).findIndex(([e])=>e===i)
    if(Math.hypot(x-a-[0,18,0,-18][d],y-b-[-18,0,18,0][d])<23){
      walk(a,b,transition);return true
    }
  }
  return false
}
let left=0,topY=0
world.onclick=e=>{
  const x=left+e.clientX*world.width/innerWidth,y=topY+e.clientY*world.height/innerHeight
  const near=(a,b,d)=>Math.hypot(x-a,y-b)<d
  if(near(cat.x,cat.y-9,16))return visit('Cat')
  if(s.inside){
    if(useDoor(x,y))return
    if(s.design.items[Layout.tile(x,y)]>=0)return plan('Decor')
  }else{
    if(near(396,285,22))return mapMenu()
    if(near(540,455,35))return visit('Cart')
    if(near(742,272,21))return visit('Mail')
    if(x>563&&x<705&&y>128&&y<247)return visit('Cottage')
    const i=plots.findIndex(([a,b])=>Math.abs(x-a)<13.5&&Math.abs(y-b)<11)
    if(i>=0)return visit('Garden',i)
    if(((x-220)/113)**2+((y-130)/84)**2<1)return visit('Lake')
  }
  walk(x,y)
}
function light(){
  const h=new Date().getHours()
  return s.light==='Auto'?(h<6||h>=21?'Night':h<8||h>=18?'Dusk':'Day'):s.light
}
function growthMarker(x,y,progress,alpha){
  if(alpha<=.01)return
  c.save();c.globalAlpha=alpha
  const left=Math.round(x)-4,top=Math.round(y)-27
  const pixel=(px,py,color)=>{c.fillStyle=color;c.fillRect(left+px,top+py,1,1)}
  const shell='#59463d',glass='#fffaf0',sand='#d7a45f',shade='#b78050'
  // 9 by 11 hourglass silhouette. Every pixel stays inside [0..8] x [0..10].
  for(let px=0;px<9;px++){pixel(px,0,shell);pixel(px,10,shell)}
  for(let py=1;py<10;py++){
    const inset=Math.min(py,10-py,4)
    for(let px=inset;px<9-inset;px++)pixel(px,py,px===inset||px===8-inset?shell:glass)
  }
  const topRows=Math.round((1-progress)*3)
  if(topRows>0){
    for(let row=0;row<topRows;row++){
      const span=5-2*row
      for(let px=4-Math.floor(span/2);px<4-Math.floor(span/2)+span;px++)pixel(px,1+row,sand)
    }
  }
  const bottomRows=Math.round(progress*3)
  if(bottomRows>0){
    for(let row=0;row<bottomRows;row++){
      const span=1+2*row
      for(let px=4-Math.floor(span/2);px<4-Math.floor(span/2)+span;px++)pixel(px,9-row,px===4?shade:sand)
    }
  }
  pixel(4,5,sand)
  c.restore()
}
function readySparkle(x,y,t,alpha){
  if(alpha<=.01)return
  const bob=motionOff()?0:Math.round(Math.sin(t*2.2)*1.5)
  const X=Math.round(x+9),Y=Math.round(y-23+bob)
  c.save();c.globalAlpha=alpha*.72
  r(X,Y-3,1,7,'#f0cf8a');r(X-3,Y,7,1,'#f0cf8a')
  r(X,Y-1,1,3,'#fff1c7');r(X-1,Y,3,1,'#fff1c7')
  r(X-5,Y-4,1,1,'#fff1c7');r(X+4,Y+4,1,1,'#fff1c7')
  c.restore()
}
function draw(t,moving,dt){
  const w=world.width,h=world.height
  const smooth=motionOff()?1:1-Math.exp(-dt*7)
  camX+=((s.x)-camX)*smooth
  camY+=((s.y-(s.inside?38:10))-camY)*smooth
  left=Math.round(Math.max(0,Math.min(920-w,camX-w/2)))
  topY=Math.round(Math.max(0,Math.min((s.inside?810:620)-h,camY-h/2)))
  c=world.getContext('2d')
  c.setTransform(1,0,0,1,-left,-topY)
  c.drawImage(s.inside?interior:landscape,0,0)
  if(!s.inside){
    market(t)
    for(let i=0;i<4;i++){
      const u=(t*6+i*10)%40
      oval(672+Math.sin(u/12)*6,115-u,3+Math.floor(u/10),4,'#fff0da66')
    }
    const now=Math.max(s.settled,Date.now())
    plots.forEach(([x,y],i)=>{
      const p=s.garden[i]
      if(p){
        const remaining=Math.max(0,30000-Math.max(0,now-p.time+p.boost))
        const growing=remaining>0
        const ready=!growing&&s.readyAt[i]<=now
        // Proximity keeps the garden quiet. Suppress markers where the player
        // would occupy the label's small world-space footprint.
        const playerOverlapsMarker=Math.abs(s.x-x)<15&&s.y>y-34&&s.y<y+8
        const close=dist(s,x,y-21)<92&&!playerOverlapsMarker
        const targetAlpha=growing&&close?1:0
        const readyAlpha=ready&&close?1:0
        growthFade[i]+=((targetAlpha-growthFade[i])*(motionOff()?1:1-Math.exp(-dt*8)))
        readyFade[i]+=((readyAlpha-readyFade[i])*(motionOff()?1:1-Math.exp(-dt*5)))
        gardenSprite(x,y,p.kind,stage(p,now),s.readyAt[i]>now)
        if(growing)growthMarker(x,y,1-remaining/30000,growthFade[i])
        else readySparkle(x,y,t,readyFade[i])
      }
      else {r(x-3,y,7,1,milk);r(x,y-3,1,7,milk)}
    })
    if(s.thankYou==='unread'||hasStoryMail)bow(745,269,t)
    if(s.lastWrap){
      box(531,457,14,7,papers[s.lastWrap.paper][1])
      r(537,457,2,7,ribbonRed)
    }
    paintLighting(light())
  }
  if(target?.steps.length)oval(...target.steps[0].slice(0,2),5,2,'#fff8c99e')
  const step=moving&&!motionOff()?[0,1,0,-1][Math.floor(walkBeat/10)%4]:0
  girl(s.x,s.y,step,facing,last<poseUntil?pose:'')
  kitten(cat.x,cat.y,s.coat,cat.act,t,s.bond,s.collar)
  if(cat.act==='pet'){
    sprite(cat.x-5,cat.y-30+Math.sin(t*3),'.rrr..rrr. rrrrrrrrrr rrrrrrrrrr .rrrrrrrr. ..rrrrrr.. ...rrrr... ....rr....',{r:'#c13950'})
  }
}
function frame(ms){
  const t=ms/1000,dt=Math.min(.05,t-last);last=t
  if(t-lastReport>=1){
    if(writer&&!locked&&!repairing&&report()&&dialog.open)dialog.refreshDesign?.()
    lastReport=t
    if(dialog.open){refreshLedger();refreshPage?.()}
    $('#time').textContent=new Date().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})+' · '+light()
  }
  const moving=writer&&!locked&&!dialog.open&&tick(t,dt)
  draw(motionOff()?0:t,moving,dt)
  updateContext()
  requestAnimationFrame(frame)
}
function openPanel(title,html=''){
  $('#welcome').hidden=true
  target=null;flush();refreshPage=null
  const close=$('#close')
  dialog.append(close)
  if(title==='Lily garden'){close.replaceChildren();close.textContent='×'}
  else if(!close.querySelector('canvas'))close.append(thumbnail('Close'))
  panel.innerHTML='<h2 id="heading" tabindex="-1"></h2>'+html
  panel.firstChild.textContent=title
  const seedPicker=title.startsWith('Plant in plot ')
  dialog.classList.toggle('garden-ui',title==='Lily garden'||seedPicker||title.endsWith(' lily'))
  dialog.classList.toggle('seed-picker',seedPicker)
  dialog.classList.toggle('garden-menu',title==='Lily garden')
  if(title==='Lily garden')$('#heading').prepend(thumbnail('Garden',24))
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
  panel.firstChild.focus?.({preventScroll:true})
}
function button(name,fn,parent=panel){
  const b=document.createElement('button')
  b.textContent=name
  b.onclick=()=>{if(!b.disabled){tone(530);fn()}}
  parent.append(b)
  return b
}
function row(){
  const a=document.createElement('div');a.className='row';panel.append(a);return a
}
function finish(msg){dialog.close();hint(msg)}
$('#close').onclick=()=>dialog.close()
dialog.onclick=e=>{
  if(e.target!==dialog)return
  const box=dialog.getBoundingClientRect()
  if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dialog.close()
}
function adoption(){
  openPanel(s.name?'Rename your cat':'A little friend',
    '<label>Name <input maxlength="22" placeholder="Miso" autocomplete="off"></label><div class="row"></div>')
  const input=$('#panel input')
  input.value=s.name
  let coat=s.coat
  if(!s.name)coats.forEach((v,i)=>{
    const b=button(v,()=>{
      coat=i;$('.row .active')?.classList.remove('active');b.classList.add('active')
    },$('.row'))
    const a=surface(28,24)
    c=a.getContext('2d');kitten(13,21,i,'',0,0);b.prepend(a)
    if(i===coat)b.classList.add('active')
    b.classList.add('swatch')
  })
  const b=button(s.name?'Save name':'Adopt cat',()=>{
    if(!command(s.name?'RENAME':'ADOPT',{name:input.value.trim()||'Miso',coat}))return
    cat.act='pet';cat.until=last+2
    finish('Welcome home, '+s.name+'.')
  })
  b.className='primary'
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)b.click()}
}
function catMenu(){
  if(dist(cat,s.x,s.y)>65)reset()
  if(!s.name){
    openPanel('A little friend')
    paragraph('A cat is following the loose end of a red ribbon.')
    button('Pet the cat',()=>{cat.act='pet';cat.until=last+3;finish('A very quiet purr.')})
    button('Choose a name',adoption).className='primary'
    button('Maybe later',()=>dialog.close())
    return
  }
  openPanel(s.name)
  const a=row()
  for(const name of ['Pet','Feed','Play'])button(name,()=>{
    if(!command('CARE',{action:name.toLowerCase()}))return
    cat.act=name.toLowerCase();cat.until=last+3
    finish(s.bond===3?'A rose collar is ready to try on.':s.name+({Pet:' purrs softly.',Feed:' enjoys a little snack.',Play:' chases a ball of yarn!'})[name])
  },a)
  button(s.follow?'Let wander':'Follow me',()=>{
    if(!command('FOLLOW',{follow:!s.follow}))return
    cat.until=0;finish(s.follow?'A walking companion!':'Off to explore.')
  })
  if(s.bond>=3)button(s.collar?'Remove rose collar':'Wear rose collar',()=>{
    if(command('SETTINGS',{collar:!s.collar}))finish(s.collar?'A little flash of red.':'Collar tucked away.')
  })
  button('Rename',adoption)
}
const originalLetters=[
  ['The key is yours','I left the key under the crooked stone. Then I remembered how many crooked stones there are, so I left the door open instead.\n\nThe cottage is yours. Move the bed, pick the flowers, stay up to watch the lights on the lake. Come back whenever you like.'],
  ['A note about the cat','I tried to draw the little cat by the path today. By the time I finished the ears, my subject had fallen asleep on the sketchbook.\n\nI think you’ll get along.']
]
const welcomeLetters=[
  ['A key in the pot','The front step gets the last bit of sun. I left a key in the blue pot, though the door is already open.\n\nThere’s a spool of red ribbon in the drawer. Use as much as you like.'],
  ['A small correction','Yesterday I counted six flower beds and one very small gardener. This morning the gardener was asleep in the empty seed box.\n\nI’ve put a folded towel in there.']
]
function mail(){
  openPanel('Mailbox')
  const letters=[...(s.legacyLetters?originalLetters:welcomeLetters)]
  if(s.thankYou!=='absent')letters.push(['First order','The bouquet made it home in the front basket of my bicycle. I went the long way so the ribbon could fly behind me.\n\nThank you for wrapping it so carefully.'])
  letters.forEach(([title,body],i)=>{
    const read=i===2?s.thankYou==='read':s.read[i]
    button(title+(read?'':' · New'),()=>{
      if(!read&&!command('READ',{i}))return
      openPanel(title)
      paragraph(body,'letter')
      button('Back to mailbox',mail)
    })
  })
  storyMail()
}
function download(raw,name='lilies.json'){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}))
  a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function replaceWorld(data,expected){
  if(!writer||!valid(data))return
  const who=data.name||'No adopted cat'
  if(!confirm('Replace your world with this one?\n'+who+' · '+data.coins+' coins · '+Layout.area(data.design)+' tiles\nLast visit '+new Date(data.settled).toLocaleString()))return
  try{
    data.designRevision=Math.max(s.designRevision,data.designRevision)+1
    replaceSave(localStorage,data,expected)
    s=data;confirmed=copy(s);locked=false
    opened={status:'valid',state:s}
    $('#warning').textContent=''
    $('#saveNote').hidden=true
    cloudSaved()
    paintWorld();reset();finish('World restored')
  }catch{paragraph('The backup could not be installed. Please check available storage and reload.','notice')}
}
function importWorld(expected){
  const f=document.createElement('input');f.type='file';f.accept='.json,application/json'
  f.onchange=async()=>{
    const file=f.files[0]
    if(!file)return
    try{
      const result=file.size<=50000?classify(await file.text()):{status:'unsupported'}
      if(!result.state)throw Error()
      replaceWorld(result.state,expected)
    }catch{paragraph('Please choose a valid backup from this version or earlier.','notice')}
  }
  f.click()
}
function recovery(){
  openPanel('Your saved garden')
  const newer=opened.status==='newer'
  paragraph(newer?'This garden was saved by a newer version. Open the latest game or download the original save.':
    $('#warning').textContent||'The game could not confirm a safe save.')
  if(opened.raw)button('Download original save',()=>download(opened.raw,'lilies-original.json'))
  if(confirmed&&opened.state)button('Export last confirmed world',()=>download(JSON.stringify(confirmed)))
  if(writer&&['corrupt','repair'].includes(opened.status)){
    if(opened.backup)button('Restore previous snapshot',()=>replaceWorld(copy(opened.backup),null))
    if(opened.status==='repair')button('Review old floor plan',repairPlan)
    button('Import another backup',()=>importWorld(null))
  }
  button('Reload game',()=>location.reload())
}
function repairPlan(){
  const old=copy(opened.repair)
  openPanel('Repair a saved plan')
  const preview=surface(666,558)
  c=preview.getContext('2d')
  paintDesign(old.design,9,9,true)
  preview.className='map-art';panel.append(preview)
  paragraph(Layout.check(old.design,old.owned))
  paragraph('Edit a copy of this plan. Only Save will replace the original. Cancel keeps the original.')
  button('Edit a copy',()=>{
    settle(old,Date.now());old.credit*=24
    s=versionFour(old,true);s.inside=false;s.x=445;s.y=322
    repairing=true;locked=false
    plan()
    const onclose=dialog.onclose
    dialog.onclose=()=>{
      onclose?.()
      if(repairing){s=copy(confirmed);locked=true;repairing=false;reset()}
    }
  })
}
function settings(){
  openPanel('Where Lilies Bloom','<label>Light <select>'+['Auto','Day','Dusk','Night'].map(v=>'<option>'+v+'</option>').join('')+'</select></label><label>Sound <input type="checkbox" id="audio"></label><label>Volume <input type="range"></label><label>Reduce motion <input type="checkbox" id="reduce"></label>')
  for(const [q,k,prop] of [['select','light','value'],['#audio','quiet','checked'],['[type=range]','volume','value'],['#reduce','reduce','checked']]){
    const el=$(q)
    el[prop]=k==='quiet'?!s[k]:s[k]
    el.onchange=()=>{
      if(command('SETTINGS',{[k]:k==='quiet'?!el[prop]:k==='volume'?+el.value:el[prop]})){update();tone()}
    }
  }
  paragraph('Tap to walk. On a keyboard use WASD or arrows, E to interact, M for Map, B to build and I for Bag.','sub')
  if(cloudStarted){
    button('Cloud save',()=>{cloudShowCode=false;cloudPanel()})
    paragraph(cloudConflict?'Review changes from another device.':cloudLink?cloudStatus:'Play on another device with a private save code, or keep this garden in this browser.','notice')
  }else paragraph('This garden lives in this browser. Export a backup before clearing site data or switching devices.','notice')
  if(locked||!writer){button('Save options',recovery);return}
  button('Export backup',()=>download(JSON.stringify(s)))
  button('Import backup',()=>importWorld(s.revision))
  try{
    const beforeUpdate=decode(localStorage.getItem(key+'.beforeUpdate'))
    if(beforeUpdate)button('Review pre-update world',()=>replaceWorld(beforeUpdate,s.revision))
    const previous=decode(localStorage.getItem(key+'.beforeImport'))
    if(previous)button('Review pre-import world',()=>replaceWorld(previous,s.revision))
  }catch{}
}
function boot(){
  paintWorld()
  c=$('#logo').getContext('2d')
  lily(13,26,0,17)
  $('#settings').append(thumbnail('Settings'))
  $('#close').append(thumbnail('Close'))
  $('#settings').onclick=settings
  $('#sound').onclick=()=>{
    if(command('SETTINGS',{quiet:!s.quiet})){update();tone();hint(s.quiet?'Sound off':'Sound on')}
  }
  $('#warning').onclick=recovery
  $('#warning').onkeydown=e=>{if(e.key==='Enter')recovery()}
  $('#saveNote').onclick=()=>{$('#saveNote').hidden=true}
  for(const label of ['Map','Florist','Build','Bag']){
    const b=button(label,()=>visit(label),$('nav'))
    b.prepend(thumbnail(label,28))
    b.id=label.toLowerCase()
  }
  reset()
  if(locked){
    warn(({newer:'This save belongs to a newer version.',inaccessible:'Storage is unavailable. Try your regular browser.',repair:'Your old floor plan needs review.'})[opened.status]||'Your save needs attention.')
    recovery()
  }else{
    claimWorld()
    if(writer)ready()
  }
  requestAnimationFrame(frame)
}
// A return is an invitation. Walking or opening a menu dismisses it.
function welcomeBack(){
  onReturn()
  const welcome=$('#welcome')
  if(locked||dialog.open||elapsedAway<15*60000||!$('#saveNote').hidden)return
  const ready=s.garden.filter((_,i)=>canCut(s,i,Date.now())).length
  const messages=[]
  if(arrivalEarnings)messages.push('+'+arrivalEarnings+' coins')
  if(ready)messages.push(ready===1?'1 cutting ready':ready+' cuttings ready')
  const hasMail=newStoryMail()||s.thankYou==='unread'
  if(hasMail)messages.push('New mail')
  if(!messages.length)return
  welcome.textContent='Welcome back · '+messages.join(' · ')+' →'
  welcome.onclick=()=>visit(hasMail?'Mail':ready?'Garden':'Florist')
  welcome.hidden=false
}
function ready(){
  if(locked)return
  try{
    protectUpdate(localStorage,opened,$('meta[name="game-release"]')?.content)
  }catch{
    warn('Could not back up your garden before updating. Your original save is untouched.')
    recovery()
    return
  }
  if(['absent','migratable'].includes(opened.status)&&!save())return
  cloudStart()
  welcomeBack()
  if(!s.moved&&!arrivalEarnings&&!newStoryMail())hint('Tap the path to walk, or say hello to the cat.')
}
boot()
