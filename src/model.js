'use strict'
const life=typeof module==='undefined'?null:require('./florist.js')
const grid=typeof module==='undefined'?Layout:require('./layout.js')
const colors = ['Crimson', 'Blush', 'Ivory']
const coats = ['Ginger','Snow','Midnight']
const furniture = ['Bed','Lamp','Table','Fern','Cat bed',...(life?life.extras:extras)]
const plots = Array.from({length:6},(_,i)=>[202+i%3*27,312+Math.floor(i/3)*22])
const slots = Array.from({length:6},(_,i)=>[216+i%3*64,143+Math.floor(i/3)*72])
const start = (now=Date.now()) => versionFour(modernize({
  version:2, revision:0, x:280,y:190, inside:false,
  name:'',coat:0,bond:0,follow:false,
  seeds:[4,4,4],flowers:[0,0,0],garden:plots.map(()=>null),
  ...(life||{newLife}).newLife([0,1,3,2,null,4],now),read:[false,false],
  light:'Auto', quiet:true,volume:35,reduce:false, moved:false
}),false)
function modernize(s){
  s.design=grid.migrate(s.rooms)
  s.version=3
  if(s.inside)[s.x,s.y]=grid.point(grid.entrance(s.design))
  else {s.x=445;s.y=322}
  return s
}
function blocked(x,y,inside,design){
  if(design){
    if(inside)return grid.blocked(design,x,y)
    return x<78||x>842||y<82||y>550||
      ((x-220)/113)**2+((y-130)/84)**2<1||
      (x>569&&x<702&&y>120&&y<237)||
      (x>179&&x<279&&y>275&&y<296)||
      (Math.abs(x-742)<10&&Math.abs(y-292)<9)||
      (Math.abs(x-540)<29&&y>443&&y<475)
  }
  if(inside) return x<185||x>375||y<122||y>248||
    slots.some(([a,b])=>Math.abs(x-a)<21&&y>b-24&&y<b+6)
  return x<69||x>491||y<60||y>320||
    ((x-134)/113)**2+((y-63)/84)**2<1||
    (x>309&&x<442&&y<167)||
    (x>99&&x<199&&y>165&&y<186)||
    (Math.abs(x-451)<10&&Math.abs(y-192)<9)
}
const rules=life||{settle,upgrade,sell,earn,milestones}
// Story progress is a versioned extension of the existing local world.
// Unlocks are derived, so an old save or a long absence cannot skip a request.
const postcardCount=9
function newStories(){
  return {version:1,picnic:null,market:null,completed:0,latest:null,lantern:0,seen:[],album:[]}
}
function commission(n){
  const recipe=n%3
  return {id:['garden','shop','home'][recipe]+'.'+n,recipe,bonus:12}
}
function storyOrders(s){
  const result=[]
  if(s.pressed.every(Boolean)&&!s.stories.picnic)result.push({id:'picnic',recipe:null,bonus:0})
  if(s.discoveries[1]&&!s.stories.market)result.push({id:'market',recipe:null,bonus:0})
  if(s.discoveries[2])result.push(commission(s.stories.completed))
  return result.map(order=>({...order,seen:s.stories.seen.includes(order.id)}))
}
function validStories(s,count){
  const t=s.stories
  const reply=(r,id)=>!!r&&r.id===id&&typeof r.read==='boolean'&&
    Number.isInteger(r.recipe)&&s.pressed[r.recipe]===true&&[0,1,2].includes(r.paper)
  if(!t||t.version!==1||!count(t.completed)||![0,1,2].includes(t.lantern))return false
  if(t.picnic!==null&&(!s.pressed.every(Boolean)||!reply(t.picnic,'picnic')))return false
  if(t.market===null?t.lantern!==0:(!s.discoveries[1]||!reply(t.market,'market')))return false
  if(!Array.isArray(t.seen)||t.seen.length>3||new Set(t.seen).size!==t.seen.length)return false
  const available=storyOrders(s)
  if(t.seen.some(id=>!available.some(order=>order.id===id)))return false
  if(!Array.isArray(t.album)||t.album.length!==Math.min(t.completed,postcardCount)||
     !t.album.every((paper,i)=>[0,1,2].includes(paper)&&s.pressed[i%3]))return false
  if(!t.completed)return t.latest===null
  if(t.completed<=postcardCount&&t.album.at(-1)!==t.latest?.paper)return false
  const previous=commission(t.completed-1)
  return s.discoveries[2]&&reply(t.latest,previous.id)&&t.latest.recipe===previous.recipe
}
function deliverStory(s,{id,recipe,paper}){
  const request=storyOrders(s).find(order=>order.id===id)
  if(!request||!Number.isInteger(paper)||(request.recipe!==null&&recipe!==request.recipe))return false
  if(!rules.sell(s,recipe,paper))return false
  s.stories.seen=s.stories.seen.filter(value=>value!==id)
  const reply={id,recipe,paper,read:false}
  if(id==='picnic'||id==='market')s.stories[id]=reply
  else{
    // Keep the original wrapping for each postcard, plus the latest reply.
    // The sequence number stays unique even after all cards have been found.
    if(s.stories.completed<postcardCount)s.stories.album.push(paper)
    rules.earn(s,request.bonus)
    s.stories.latest=reply
    s.stories.completed++
  }
  return true
}
function versionFour(s,legacyLetters){
  return Object.assign(s,{
    version:4,stories:newStories(),designRevision:0,readyAt:Array(6).fill(0),
    discoveries:rules.milestones.map(t=>s.earned>=t),pressed:Array(4).fill(false),
    legacyLetters,thankYou:'absent',lastWrap:null,collar:false,noticeSeen:false,lastCommand:null
  })
}
function validFour(s,count,list){
  const flags=v=>typeof v==='boolean'
  const wrap=s.lastWrap
  return validStories(s,count)&&count(s.designRevision)&&list(s.readyAt,6,n=>Number.isSafeInteger(n)&&n>=0&&n<9e15)&&
    list(s.pressed,4,flags)&&list(s.discoveries,3,flags)&&
    s.discoveries.every((v,i)=>v===(s.earned>=rules.milestones[i]))&&
    ['absent','unread','read'].includes(s.thankYou)&&
    (wrap===null?!s.pressed.some(Boolean)&&s.thankYou==='absent':
      !!wrap&&count(wrap.recipe)&&s.pressed[wrap.recipe]===true&&count(wrap.paper)&&wrap.paper<3&&s.thankYou!=='absent')&&
    [s.collar,s.noticeSeen,s.legacyLetters].every(flags)&&
    (s.lastCommand===null||typeof s.lastCommand==='string'&&s.lastCommand.length<=128)
}
function valid(s){
  try{return !!validateRecord(s)}catch{return false}
}
function validateRecord(s){
  const count=n=>Number.isSafeInteger(n)&&n>=0&&n<1e12
  const list=(a,n,f)=>Array.isArray(a)&&a.length===n&&a.every(f)
  return !!s&&[1,2,3,4].includes(s.version)&&count(s.revision)&&count(s.bond)&&
    ['inside','quiet','reduce','follow','moved'].every(k=>typeof s[k]==='boolean')&&
    [s.x,s.y].every(Number.isFinite)&&
    typeof s.name==='string'&&s.name.length<=22&&count(s.coat)&&s.coat<3&&
    list(s.seeds,3,count)&&list(s.flowers,3,count)&&list(s.read,2,b=>typeof b==='boolean')&&
    list(s.garden,6,p=>p===null||p&&count(p.kind)&&p.kind<3&&Number.isSafeInteger(p.time)&&p.time>=0&&p.time<9e15&&count(p.boost)&&p.boost<=30000)&&
    (s.version>=2?(life||{validLife}).validLife(s,count,list):
    list(s.room,6,i=>i===null||count(i)&&i<5)&&
    new Set(s.room.filter(i=>i!==null)).size===s.room.filter(i=>i!==null).length)&&
    (s.version<3||!grid.check(s.design,s.owned))&&
    (s.version!==4||validFour(s,count,list))&&
    !blocked(s.x,s.y,s.inside,s.version>=3?s.design:null)&&
    ['Auto','Day','Dusk','Night'].includes(s.light)&&count(s.volume)&&s.volume<=100
}
function stage(p,now){
  return Math.min(3,Math.floor((Math.max(0,now-p.time)+p.boost)/10000))
}
function plant(s,i,kind,now){
  if(!Number.isInteger(i)||s.garden[i]!==null||!Number.isInteger(kind)||!(s.seeds[kind]>0))return false
  if(s.version===4)rules.settle(s,now)
  s.garden[i]={kind,time:Math.max(now,s.settled||0),boost:0}
  s.seeds[kind]--
  return true
}
function plantTrio(s,now){
  const empty=plots.map((_,i)=>i).filter(i=>!s.garden[i])
  if(empty.length<3||s.seeds.some(n=>n<1))return false
  for(let k=0;k<3;k++)plant(s,empty[k],k,now)
  return true
}
function water(s,i,now){
  const p=s.garden[i]
  if(!Number.isInteger(i)||!p||p.boost||stage(p,Math.max(now,s.settled))===3)return false
  rules.settle(s,now)
  p.boost=10000
  return true
}
function canCut(s,i,now){
  const t=Math.max(now,s.settled)
  return Number.isInteger(i)&&!!s.garden[i]&&stage(s.garden[i],t)===3&&s.readyAt[i]<=t
}
function cut(s,i,now){
  if(!canCut(s,i,now)||s.flowers[s.garden[i].kind]>=1e12-1)return false
  if(Math.max(now,s.settled)+1800000>=9e15)throw new RangeError('Unsupported clock')
  rules.settle(s,now)
  s.flowers[s.garden[i].kind]++
  s.readyAt[i]=s.settled+1800000
  return true
}
function harvest(s,i,now){return cut(s,i,now)}
function lift(s,i,now){
  const p=s.garden[i]
  if(!Number.isInteger(i)||!p||s.seeds[p.kind]>=1e12-1)return false
  rules.settle(s,now)
  s.seeds[p.kind]++
  s.garden[i]=null
  return true
}
function care(s,action){
  if(!s.name||!['pet','feed','play'].includes(action)||s.bond>=1e12-1)return false
  s.bond++
  return true
}
function project(s,now){
  const next=JSON.parse(JSON.stringify(s))
  rules.settle(next,now)
  return next
}
// A successful draft carries the input revision until persist confirms its write.
function transact(s,cmd,now){
  const reject=code=>({ok:false,code,state:s})
  if(!cmd||typeof cmd.id!=='string'||!cmd.id||cmd.id.length>128)return reject('invalid')
  if(cmd.expectedRevision!==s.revision||cmd.id===s.lastCommand)return reject('stale')
  const p=cmd.payload||{}
  try{
    const next=project(s,now)
    let accepted=true
    switch(cmd.type){
      case 'PLANT': accepted=plant(next,p.i,p.kind,now);break
      case 'PLANT_TRIO': accepted=plantTrio(next,now);break
      case 'CUT_ALL': {
        const ready=plots.map((_,i)=>i).filter(i=>canCut(next,i,now))
        accepted=ready.length>0&&ready.every(i=>cut(next,i,now))
        break
      }
      case 'CUT': accepted=cut(next,p.i,now);break
      case 'WATER': accepted=water(next,p.i,now);break
      case 'LIFT': accepted=lift(next,p.i,now);break
      case 'WRAP': accepted=rules.sell(next,p.recipe,p.paper);break
      case 'SEE_REQUEST':
        if(!storyOrders(next).some(order=>order.id===p.id&&!order.seen))return reject('invalid')
        next.stories.seen.push(p.id)
        break
      case 'DELIVER': accepted=deliverStory(next,p);break
      case 'READ_STORY': {
        const {picnic,market,latest}=next.stories
        const reply=[picnic,market,latest].find(r=>r&&r.id===p.id)
        if(!reply||reply.read)return reject('invalid')
        reply.read=true
        break
      }
      case 'LANTERN':
        if(!next.stories.market||![0,1,2].includes(p.finish))return reject('invalid')
        next.stories.lantern=p.finish
        break
      case 'UPGRADE': accepted=rules.upgrade(next,now);break
      case 'CARE': accepted=care(next,p.action);break
      case 'ADOPT':
      case 'RENAME':
        if((cmd.type==='ADOPT')===!!s.name||typeof p.name!=='string'||!p.name.trim())return reject('invalid')
        next.name=p.name.trim()
        if(cmd.type==='ADOPT')next.coat=p.coat
        break
      case 'FOLLOW': if(!next.name)return reject('invalid');next.follow=p.follow;break
      case 'READ':
        if(p.i===2&&next.thankYou==='unread')next.thankYou='read'
        else if([0,1].includes(p.i)&&!next.read[p.i])next.read[p.i]=true
        else return reject('invalid')
        break
      case 'SETTINGS':
        for(const k of Object.keys(p)){
          if(!['quiet','volume','light','reduce','noticeSeen','collar'].includes(k)||k==='collar'&&p[k]&&s.bond<3)return reject('invalid')
          next[k]=p[k]
        }
        break
      default:return reject('unknown')
    }
    next.lastCommand=cmd.id
    if(!accepted||!valid(next))return reject('invalid')
    const events=[]
    next.garden.forEach((p,i)=>{
      if(p&&stage(p,next.settled)===3&&s.garden[i]&&stage(s.garden[i],s.settled)<3)
        events.push('bloom.'+i)
    })
    next.discoveries.forEach((v,i)=>{if(v&&!s.discoveries[i])events.push('discovery.'+i)})
    next.pressed.forEach((v,i)=>{if(v&&!s.pressed[i])events.push('pressed.'+i)})
    if(next.thankYou!==s.thankYou)events.push('letter.'+next.thankYou)
    if(next.bond!==s.bond&&[3,9,18].includes(next.bond))events.push('bond.'+next.bond)
    return {ok:true,state:next,events}
  }catch{return reject('unsupported')}
}
function place(s,item,slot){
  if(!Number.isInteger(item)||!furniture[item]||slot!==null&&(!Number.isInteger(slot)||s.rooms[s.current].items[slot]!==null))return false
  if(item>=5&&!s.owned[item-5])return false
  const room=s.rooms[s.current]
  room.items=room.items.map(v=>v===item?null:v)
  if(slot!==null)s.rooms[s.current].items[slot]=item
  return true
}

const key='lilies.v4'
const legacyKey='lilies.v1'
class SaveError extends Error{
  constructor(code,message){super(message);this.name='SaveError';this.code=code}
}
function classify(raw,now=Date.now()){
  if(raw===null)return {status:'absent'}
  if(typeof raw!=='string'||raw.length>50000)return {status:'unsupported',raw}
  let s
  try{s=JSON.parse(raw)}catch{return {status:'corrupt',raw}}
  if(s?.version>4||s?.version===4&&s.stories?.version>1)return {status:'newer',raw}
  const addStories=s?.version===4&&!Object.hasOwn(s,'stories')
  if(addStories)s.stories=newStories()
  if(!valid(s)){
    if(s?.version===3&&grid.structured(s.design)&&grid.check(s.design,s.owned||[])){
      // Retain the exact geometry for an explicit repair preview.
      const safe={...s,design:start(now).design,inside:false,x:445,y:322}
      if(valid(safe))return {status:'repair',raw,repair:s}
    }
    return {status:'corrupt',raw}
  }
  if(s.version===4)return {status:addStories?'migratable':'valid',raw,state:s}
  try{
    if(s.version===1){
      Object.assign(s,(life||{newLife}).newLife(s.room,now),{version:2})
      delete s.room
      if(!valid(s))throw new Error()
    }
    if(s.version===2)modernize(s)
    if(!valid(s))throw new Error()
    rules.settle(s,now)
    s.credit*=24
    versionFour(s,true)
    if(!valid(s))throw new Error()
    return {status:'migratable',raw,state:s}
  }catch{return {status:'unsupported',raw}}
}
function decode(raw,now=Date.now()){return classify(raw,now).state}
// This adapter is synchronous. The browser controller must serialize writers
// across tabs. A revision check alone does not provide mutual exclusion.
function load(storage,now=Date.now()){
  try{
    const current=storage.getItem(key)
    const old=current===null?storage.getItem(legacyKey):null
    const previous=storage.getItem(key+'.backup')
    const snapshot=storage.getItem(key+'.original')
    const imported=storage.getItem(key+'.beforeImport')
    const update=storage.getItem(key+'.beforeUpdate')
    const raw=current??(previous===null&&snapshot===null&&imported===null&&update===null?old:null)
    const result=classify(raw,now)
    if(result.status==='valid'||result.status==='migratable')return result
    const candidates=[previous,update,imported,snapshot,storage.getItem(legacyKey+'.backup')].filter(raw=>raw!==null)
    const backupRaw=candidates.find(raw=>decode(raw,now))??candidates[0]??null
    if(result.status==='absent'){
      if(backupRaw===null)return {status:'absent',state:start(now)}
      result.status='corrupt'
    }
    return {...result,backupRaw,backup:decode(backupRaw,now)}
  }catch{return {status:'inaccessible'}}
}
function restore(storage,now=Date.now()){
  const result=load(storage,now)
  if(!result.state)throw new SaveError(result.status,'Cannot open save: '+result.status)
  return result.state
}
function writeChecked(storage,k,raw){
  try{storage.setItem(k,raw)}
  catch(e){
    if(storage.getItem(k)!==raw)throw new SaveError(e.name==='QuotaExceededError'?'quota':'inaccessible','Save write failed')
  }
  if(storage.getItem(k)!==raw)throw new SaveError('uncertain','Cannot confirm save')
}
// Preserve the last playable world across releases, independently of the
// rolling save backup. Mark the release only after verifying the snapshot.
function protectUpdate(storage,opened,release){
  if(!release||!opened.state||storage.getItem(key+'.release')===release)return
  if(opened.raw!==undefined){
    const raw=storage.getItem(key)??storage.getItem(legacyKey)
    if(raw!==opened.raw)throw new SaveError('stale','World changed during update')
    writeChecked(storage,key+'.beforeUpdate',raw)
  }
  writeChecked(storage,key+'.release',release)
}
function commitWorld(storage,s,expected,replacing){
  if(s.version!==4||!valid(s))throw new SaveError('invalid','Invalid world')
  const source=load(storage)
  if(!source.state&&!(replacing&&expected===null&&['corrupt','repair'].includes(source.status)))
    throw new SaveError(source.status,'Save requires recovery')
  const revision=source.state?.revision??null
  if(expected!==revision)throw new SaveError('stale','Changed in another tab')
  const next={...s,revision:(revision??0)+1}
  const raw=JSON.stringify(next)
  if(raw.length>50000||classify(raw).status!=='valid')throw new SaveError('unsupported','Unsupported save range')
  if((source.status==='migratable'||source.status==='repair')&&storage.getItem(key+'.original')===null)
    writeChecked(storage,key+'.original',source.raw)
  if(source.raw!==undefined){
    const checkpoint=source.state?'.backup':'.damaged'
    writeChecked(storage,key+checkpoint,source.raw)
    if(replacing&&source.state)writeChecked(storage,key+'.beforeImport',source.raw)
  }
  // Check again after checkpoint writes. The controller still owns the browser lock.
  const latest=storage.getItem(key)
  if( (latest!==null&&latest!==source.raw)||
      (latest===null&&source.raw!==undefined&&storage.getItem(legacyKey)!==source.raw))
    throw new SaveError('stale','Changed while saving')
  writeChecked(storage,key,raw)
  s.revision=next.revision
  return s
}
function persist(storage,s){
  try{return commitWorld(storage,s,s.revision,false)}
  catch(e){if(e instanceof SaveError)throw e;throw new SaveError('inaccessible','Storage unavailable')}
}
function replaceSave(storage,s,expectedRevision){
  try{return commitWorld(storage,s,expectedRevision,true)}
  catch(e){if(e instanceof SaveError)throw e;throw new SaveError('inaccessible','Storage unavailable')}
}
if(typeof module!=='undefined')module.exports={
  start,blocked,valid,stage,plant,plantTrio,water,canCut,cut,harvest,lift,care,place,
  protectUpdate,storyOrders,project,transact,classify,decode,load,restore,persist,replaceSave,key,legacyKey,SaveError
}
