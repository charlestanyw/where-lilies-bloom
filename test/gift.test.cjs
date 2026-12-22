const test=require('node:test')
const assert=require('node:assert/strict')
const {start,plantTrio,water,lift,plant,cut,transact,persist,load,restore,key,legacyKey,replaceSave}=require('../src/model.js')
const {settle}=require('../src/florist.js')
const vectors=require('../docs/first-gift/acceptance.json')
function memory(){
  const records=new Map()
  return {records,getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v)}
}
const epoch=200000
for(const [i,v] of vectors.income.entries())test('gift income vector '+i,()=>{
  const s={...start(epoch),tier:v.tier,credit:v.creditIn}
  for(let k=0;k<v.plots;k++)s.garden[k]={time:epoch+v.bloomOffsetMs-30000,boost:0,kind:k%3}
  assert.equal(settle(s,epoch+v.elapsedMs),v.coins)
  assert.equal(s.credit,v.creditOut)
  assert.equal(settle(s,epoch+v.elapsedMs),0)
})
test('quarterly return equals 2160 hourly visits and unlocks all scenery without adoption',()=>{
  const s=start(epoch)
  plantTrio(s,epoch);plantTrio(s,epoch)
  const daily=structuredClone(s)
  for(let i=1;i<=2160;i++)settle(daily,epoch+i*3600000)
  settle(s,epoch+2160*3600000)
  assert.deepEqual(s,daily)
  assert.deepEqual(s.discoveries,[true,true,true])
})
test('trio and cut all are atomic and slot cooldown survives lift, replant and rollback',()=>{
  const s=start(0)
  assert.ok(plantTrio(s,0))
  assert.ok(water(s,0,20000))
  assert.equal(water(s,0,20000),false)
  assert.equal(water(s,1,30000),false)
  assert.ok(cut(s,0,20000))
  assert.ok(lift(s,0,1000))
  assert.ok(plant(s,0,2,1000))
  assert.equal(s.garden[0].time,20000)
  const cmd={type:'CUT_ALL',id:'all',expectedRevision:0}
  const receipt=transact(s,cmd,50000)
  assert.ok(receipt.ok)
  assert.deepEqual(s.flowers,[1,0,0])
  assert.deepEqual(receipt.state.flowers,[1,1,1])
  assert.equal(transact(receipt.state,{...cmd,id:'none'},50000).ok,false)
  assert.equal(cut(s,0,1819999),false)
  assert.equal(cut(s,0,1820000),true)
  s.seeds[2]=0
  const snapshot=structuredClone(s)
  assert.equal(plantTrio(s,1900000),false)
  assert.deepEqual(s,snapshot)
})
test('two bouquets worth of stems cannot be charged twice by retry',()=>{
  const s=start(0),db=memory()
  s.flowers=[2,2,2]
  const cmd={type:'WRAP',id:'sell',expectedRevision:0,payload:{recipe:3,paper:2}}
  const first=transact(s,cmd,0)
  assert.ok(first.ok)
  assert.equal(first.state.coins,84)
  assert.equal(first.state.thankYou,'unread')
  assert.equal(first.state.pressed[3],true)
  assert.equal(transact(first.state,cmd,0).ok,false)
  persist(db,first.state)
  assert.equal(transact(restore(db),cmd,0).ok,false)
  const read=transact(first.state,{type:'READ',id:'mail',expectedRevision:1,payload:{i:2}},0)
  assert.equal(read.state.thankYou,'read')
  const second=transact(read.state,{...cmd,id:'another',expectedRevision:1},0)
  assert.equal(second.state.thankYou,'read')
  assert.equal(second.state.coins,108)
})
test('old client cannot affect migrated world, old rate and remainder settle once',()=>{
  const db=memory()
  const old={...start(0),version:3,credit:299999,revision:9}
  old.garden[0]={kind:0,time:0,boost:30000}
  db.setItem(legacyKey,JSON.stringify(old))
  const state=restore(db,300000)
  assert.equal(state.credit,299999*24)
  assert.equal(state.coins,66)
  assert.equal(state.legacyLetters,true)
  assert.equal(state.garden[0].boost,30000)
  assert.equal(db.records.size,1)
  persist(db,state)
  assert.equal(db.getItem(key+'.original'),db.getItem(legacyKey))
  db.setItem(legacyKey,'overwritten by old game')
  assert.deepEqual(restore(db),state)
})
test('future, damaged, inaccessible and failed writes never silently replace a save',()=>{
  const db=memory()
  db.setItem(key+'.backup',JSON.stringify(start()))
  for(const [raw,status] of [['{"version":5}','newer'],['{','corrupt']]){
    db.setItem(key,raw)
    assert.equal(load(db).status,status)
    assert.throws(()=>persist(db,start()),{code:status})
    assert.equal(db.getItem(key),raw)
  }
  const recovered=load(db).backup
  replaceSave(db,recovered,null)
  assert.equal(db.getItem(key+'.damaged'),'{')
  const before=db.getItem(key)
  const fail={...db,setItem(k,v){
    if(k===key)throw Object.assign(new Error(),{name:'QuotaExceededError'})
    db.setItem(k,v)
  }}
  const next=restore(db)
  next.coins=0
  assert.throws(()=>persist(fail,next),{code:'quota'})
  assert.equal(db.getItem(key),before)
  assert.equal(load({getItem(){throw Error()}}).status,'inaccessible')
})
test('a late competing write survives and no future data is overwritten',()=>{
  const db=memory(),s=start(0)
  persist(db,s)
  const future='{"version":12}'
  const competing={...db,setItem(k,v){
    db.setItem(k,v)
    if(k===key+'.backup')db.setItem(key,future)
  }}
  assert.throws(()=>persist(competing,s),{code:'stale'})
  assert.equal(db.getItem(key),future)
})
test('care only counts completed commands and invalid clock jumps preserve input',()=>{
  const s=start(0)
  s.name='Iris'
  const cmd={type:'CARE',expectedRevision:0,id:'paw',payload:{action:'pet'}}
  const next=transact(s,cmd,0).state
  assert.equal(next.bond,1)
  assert.equal(transact(next,cmd,0).ok,false)
  assert.equal(transact(s,cmd,1e16).code,'unsupported')
  assert.equal(s.bond,0)
})
