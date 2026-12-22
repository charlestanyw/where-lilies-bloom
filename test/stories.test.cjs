const test=require('node:test')
const assert=require('node:assert/strict')
const {start,storyOrders,transact,persist,restore,key,load,classify}=require('../src/model.js')
const {sell,earn}=require('../src/florist.js')
function memory(){
  const data=new Map()
  return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
}
function mature(){
  const s=start(0)
  s.flowers=[20,20,20]
  for(let recipe=0;recipe<4;recipe++)assert.ok(sell(s,recipe,0))
  earn(s,900)
  return s
}
let serial=0
const run=(s,type,payload,now=s.settled)=>transact(s,{type,payload,id:String(++serial),expectedRevision:s.revision},now)
const send=(s,id,recipe=3,paper=1)=>run(s,'DELIVER',{id,recipe,paper})
const ids=s=>storyOrders(s).map(order=>order.id)

test('existing v4 save keeps its home, earnings and unlocked requests with a recoverable original',()=>{
  const s=mature(),db=memory()
  delete s.stories
  const raw=JSON.stringify(s)
  db.setItem(key,raw)
  const opened=load(db)
  assert.equal(opened.status,'migratable')
  const {stories,...old}=opened.state
  assert.deepEqual(old,s)
  assert.deepEqual(ids(opened.state),['picnic','market','garden.0'])
  persist(db,opened.state)
  assert.equal(db.getItem(key+'.original'),raw)
  assert.deepEqual(restore(db),opened.state)
})

test('a return can unlock multiple commissions and a viewed request never expires',()=>{
  const s=start(0)
  assert.deepEqual(ids(s),[])
  assert.equal(send(s,'market').ok,false)
  const later=run(s,'SEE_REQUEST',{id:'market'},900*3600000).state
  assert.deepEqual(ids(later),['market','garden.0'])
  const next=run(later,'SEE_REQUEST',{id:'garden.0'},1800*3600000).state
  assert.deepEqual(storyOrders(next).map(x=>x.seen),[true,true])
  assert.equal(run(next,'SEE_REQUEST',{id:'garden.0'}).ok,false)
  assert.equal(send(next,'garden.0',0).ok,false)
})

test('picnic needs all four recipes and keeps the chosen bouquet through later sales',()=>{
  const s=mature()
  s.pressed[0]=false
  assert.equal(send(s,'picnic').ok,false)
  const unlocked=run(s,'WRAP',{recipe:0,paper:1}).state
  const claimed=send(unlocked,'picnic',1,2).state
  assert.equal(claimed.coins,unlocked.coins+12)
  assert.equal(send(claimed,'picnic').ok,false)
  const read=run(claimed,'READ_STORY',{id:'picnic'}).state
  const sale=run(read,'WRAP',{recipe:2,paper:0}).state
  assert.deepEqual(sale.stories.picnic,{id:'picnic',recipe:1,paper:2,read:true})
  assert.equal(run(sale,'READ_STORY',{id:'picnic'}).ok,false)
})

test('a failed write cannot split stems and payment from the lantern unlock',()=>{
  const db=memory(),s=mature()
  persist(db,s)
  assert.equal(run(s,'LANTERN',{finish:2}).ok,false)
  const draft=send(s,'market').state
  const broken={...db,setItem(k,v){if(k===key)throw Error('full');db.setItem(k,v)}}
  assert.throws(()=>persist(broken,draft))
  assert.deepEqual(restore(db),s)
  const paid=send(restore(db),'market').state
  persist(db,paid)
  assert.deepEqual(paid.flowers,s.flowers.map(n=>n-1))
  assert.equal(paid.coins,s.coins+24)
  assert.equal(send(restore(db),'market').ok,false)
  assert.equal(run(paid,'LANTERN',{finish:3}).ok,false)
  for(const finish of [2,1,0]){
    const next=run(restore(db),'LANTERN',{finish}).state
    persist(db,next)
    assert.equal(restore(db).stories.lantern,finish)
    assert.equal(next.coins,paid.coins)
  }
})

test('repeat orders rotate on delivery, reward once and reject previous cycles',()=>{
  let s=mature()
  for(const [i,name] of ['garden','shop','home','garden'].entries()){
    const id=name+'.'+i
    assert.ok(ids(s).includes(id))
    assert.equal(send(s,id,3).ok,false)
    const viewed=run(s,'SEE_REQUEST',{id}).state
    const next=send(viewed,id,i%3).state
    assert.equal(next.coins,s.coins+24)
    assert.equal(next.earned,s.earned+24)
    assert.equal(next.stories.completed,i+1)
    assert.equal(next.stories.latest.id,id)
    assert.equal(storyOrders(next).at(-1).seen,false)
    assert.equal(send(next,'garden.0',0).ok,false)
    s=next
  }
})

test('malformed and future stories are protected from silent rewrites',()=>{
  const s=mature()
  for(const change of [{lantern:1},{completed:1},{seen:['bad']},{market:{id:'market'}}]){
    assert.equal(classify(JSON.stringify({...s,stories:{...s.stories,...change}})).status,'corrupt')
  }
  s.stories.version=2
  assert.equal(classify(JSON.stringify(s)).status,'newer')
})
