const test=require('node:test')
const assert=require('node:assert/strict')
const {key,load,protectUpdate,persist,restore}=require('../src/model')
const raw=JSON.stringify(require('./fixtures/published-v4.json'))
function fixture(){
  const records=new Map([['lilies.v4',raw],['lilies.builder.v1','untouched']])
  return {getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v)}
}
test('shipped v4 progress loads and its update snapshot survives saves and refreshes',()=>{
  assert.equal(key,'lilies.v4')
  const db=fixture(),opened=load(db)
  assert.deepEqual(opened.state,JSON.parse(raw))
  protectUpdate(db,opened,'release-a')
  const world=opened.state
  world.name='Poppy'
  persist(db,world)
  persist(db,world)
  protectUpdate(db,load(db),'release-a')
  assert.equal(db.getItem(key+'.beforeUpdate'),raw)
  assert.equal(restore(db).name,'Poppy')
  protectUpdate(db,load(db),'release-b')
  assert.equal(db.getItem(key+'.beforeUpdate'),JSON.stringify(world))
  assert.equal(db.getItem('lilies.builder.v1'),'untouched')
  db.setItem(key,'broken')
  db.setItem(key+'.backup','broken')
  assert.deepEqual(load(db).backup,world)
})
test('an update cannot silently overwrite an unreadable, stale or unprotected world',()=>{
  const db=fixture(),opened=load(db)
  const full={...db,setItem(){throw new Error('quota')}}
  assert.throws(()=>protectUpdate(full,opened,'next'))
  assert.equal(db.getItem(key),raw)
  assert.equal(db.getItem(key+'.release'),null)
  db.setItem(key,'{"version":99}')
  assert.throws(()=>protectUpdate(db,opened,'next'),{code:'stale'})
  protectUpdate(db,load(db),'next')
  assert.equal(db.getItem(key+'.beforeUpdate'),null)
  assert.equal(db.getItem(key+'.release'),null)
})
