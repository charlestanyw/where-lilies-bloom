const test=require('node:test')
const assert=require('node:assert/strict')
const L=require('../src/layout.js')
const {start,valid,restore,key}=require('../src/model.js')
const {buildRoom}=require('../src/florist.js')
const owns=Array(6).fill(false)
const at=L.index

test('every boundary edge has the same identity from either side',()=>{
  for(let i=0;i<L.n;i++){
    assert.equal(L.tile(...L.point(i)),i)
    L.sides(i).forEach(([e,j],d)=>{
      assert.ok(L.ends(e).includes(i))
      if(j>=0)assert.equal(L.edge(j,(d+2)%4),e)
    })
  }
})
test('a drawn room gets an exit and grows without losing the original entrance',()=>{
  const p=L.blank()
  L.extend(p,L.rectangle(at(6,8),at(11,12)),1,true)
  assert.equal(L.value(p),0)
  assert.equal(L.entrance(p),at(11,12))
  L.extend(p,L.rectangle(at(8,7),at(6,6)),5,true)
  assert.equal(L.check(p,owns),'')
  assert.equal(L.value(p),18)
  assert.equal(L.area(p),36)
  for(const i of L.rectangle(at(6,6),at(8,7)))L.clear(p,i)
  assert.equal(L.check(p,owns),'')
  assert.equal(L.value(p),0)
})
test('windows and walls block walking, doors allow passage, furniture cannot block doors',()=>{
  const p=L.blank()
  const a=at(6,6),b=at(7,6)
  L.extend(p,[a,b],1,true)
  const e=L.edge(a,1),[x,y]=L.point(a)
  for(const v of [1,2]){
    p.edges[e]=v
    assert.ok(L.blocked(p,x+17,y))
    assert.match(L.check(p,owns),/connecting door/)
  }
  p.edges[e]=3
  assert.equal(L.check(p,owns),'')
  assert.equal(L.blocked(p,x+17,y),false)
  p.items[a]=1
  assert.match(L.check(p,owns),/furniture/)
  p.items[a]=-1;p.edges[L.edge(b,2)]=1
  assert.match(L.check(p,owns),/outside wall/)
})
test('protect plots and reject invalid edges, geometry, and locked items',()=>{
  const s=start()
  for(const [k,i,v] of [['yard',at(6,6),1],['edges',1,2],['items',at(6,12),5],['floor',1,6],['rugs',0,1]]){
    const bad=structuredClone(s)
    bad.design[k][i]=v
    assert.equal(valid(bad),false)
  }
})
test('a full previous house migrates with furnishings, floors and connected doors',()=>{
  const s=start()
  delete s.design
  Object.assign(s,{version:2,inside:true,x:280,y:180,coins:1500})
  for(const i of [4,1,0,2,3,5,6,8]){
    buildRoom(s,i,1)
    s.rooms[i].items=[0,1,2,3,4,null]
    s.rooms[i].floor=i%4
  }
  assert.ok(valid(s))
  const next=restore({getItem:k=>k===key?JSON.stringify(s):null})
  assert.equal(next.version,start().version)
  assert.equal(L.area(next.design),270)
  assert.equal(next.design.items.filter(i=>i!==-1).length,45)
  assert.equal(next.design.floor[at(12,0)],3)
  assert.ok(valid(next))
})
test('preview attaches a sunroom with a door and window, and pinpoints a sealed room',()=>{
  const s=start(),p=structuredClone(s.design)
  const q=L.propose(p)
  assert.ok(L.add(p,q))
  assert.equal(L.area(p),42)
  const quote=L.quoteDesign(s,p)
  assert.equal(quote.total,36)
  assert.deepEqual(quote.errors,[])
  const door=p.edges.findIndex((v,i)=>v===3&&!L.outside(p,i))
  assert.ok(door>=0)
  assert.ok(p.edges.some((v,i)=>v===2&&L.outside(p,i)&&i<18*10))
  p.edges[door]=2
  const [err]=L.quoteDesign(s,p).errors
  assert.ok(L.ends(err.edge).every(j=>p.floor[j]))
  assert.match(err.message,/connecting door/)
})
test('quotes count each new design once and reverse tentative purchases',()=>{
  const s=start(),p=structuredClone(s.design)
  const ids=p.items.map((_,i)=>i).filter(i=>L.passable(p,i))
  p.items[ids[0]]=p.items[ids[1]]=5
  assert.equal(L.quoteDesign(s,p).total,30)
  p.items[ids[0]]=p.items[ids[1]]=-1
  assert.equal(L.quoteDesign(s,p).total,0)
  assert.equal(s.owned[0],false)
})
test('a balcony costs 18, has railings around a walkable deck and cannot replace the house',()=>{
  const s=start(),p=structuredClone(s.design)
  L.add(p,L.propose(p,2,3),5)
  assert.equal(L.quoteDesign(s,p).total,18)
  assert.equal(L.quoteDesign({...s,design:p},s.design).total,-18)
  assert.deepEqual(L.quoteDesign(s,p).errors,[])
  p.floor=p.floor.map(v=>v?5:0)
  assert.match(L.check(p,s.owned),/indoor/)
})
