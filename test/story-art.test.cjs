const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const path=require('node:path')

function renderer(){
  function surface(){
    const colors=[]
    const ctx={
      fillRect(){if(typeof this.fillStyle==='string')colors.push(this.fillStyle)},
      createRadialGradient(){return {addColorStop(){}}}
    }
    return {colors,getContext:()=>ctx}
  }
  const env=vm.createContext({document:{createElement:surface},s:{coat:0,bond:0,stories:{}},world:surface()})
  const run=source=>vm.runInContext(source,env)
  for(const src of ['art','studio'])run(fs.readFileSync(path.join(__dirname,'../src/'+src+'.js'),'utf8'))
  run('c=world.getContext();seed=17')
  return run
}
test('letters recall the bouquet paper and do not change the world renderer',()=>{
  const run=renderer()
  const designs=new Set()
  for(const id of ['garden.0','home.2','shop.1','picnic','market']){
    const card=run("storyCard('"+id+"',3,1)")
    assert.ok(card.colors.includes(run('papers[1][1]')))
    designs.add(card.colors.join())
    assert.equal(run('seed===17&&c===world.getContext()'),true)
  }
  assert.equal(designs.size,5)
})
test('only earned decorations are applied to table and lantern sprites',()=>{
  const run=renderer()
  const paint=()=>run("world.colors.length=0;icon('Table',20,40);lantern(10,20);world.colors.slice()")
  run('s.stories.lantern=2')
  assert.ok(!paint().includes(run('lanternGlass[2].glass')))
  assert.ok(!paint().includes(run('papers[1][1]')))
  run('s.stories.picnic={recipe:2,paper:1};s.stories.market={recipe:0,paper:2}')
  for(let i=0;i<3;i++){
    run('s.stories.lantern='+i)
    const colors=paint()
    assert.ok(colors.includes(run('lanternGlass[s.stories.lantern].glass')))
    assert.ok(colors.includes(run('papers[1][1]')))
  }
})
