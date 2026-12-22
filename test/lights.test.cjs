const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const path=require('node:path')

test('wire reaches both lamp caps and all bulb stems align with night glows',()=>{
  const pixels=new Set(),lights=[]
  const context={
    fillRect(x,y,w,h){
      if(typeof this.fillStyle!=='string')return
      for(let i=x;i<x+w;i++)for(let j=y;j<y+h;j++)pixels.add(i+','+j)
    },
    createRadialGradient(x,y,_,u,v,r){
      if(r===8)lights.push([x,y])
      return {addColorStop(){}}
    }
  }
  const env=vm.createContext({context,document:{createElement:()=>({})},s:{earned:300}})
  const run=code=>vm.runInContext(code,env)
  run(fs.readFileSync(path.join(__dirname,'../src/art.js'),'utf8'))
  run('c=context;stringLights()')
  const [[x,y],[u,v]]=run('pathLamps')
  const reached=new Set(),queue=[[x,y-40]]
  while(queue.length){
    const [a,b]=queue.pop(),key=a+','+b
    if(reached.has(key)||!pixels.has(key))continue
    reached.add(key)
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)queue.push([a+i,b+j])
  }
  assert.ok(reached.has([u,v-40].join()))
  run("paintLightOverlay('Night',lanternFinish(),true)")
  assert.equal(lights.length,17)
  for(const [a,b] of lights)for(let j=b-5;j<=b;j++)assert.ok(reached.has([a,j].join()))
})

test('night lighting reuses gradients until the mode, lantern finish or bulbs change',()=>{
  let gradients=0,blits=0
  const layer={setTransform(){},fillRect(){},createRadialGradient(){
    gradients++
    return {addColorStop(){}}
  }}
  const screen={drawImage(){blits++}}
  const s={earned:0,stories:{market:false,lantern:0}}
  const env=vm.createContext({s,screen,document:{createElement:()=>({getContext:()=>layer})}})
  const run=code=>vm.runInContext(code,env)
  run(fs.readFileSync(path.join(__dirname,'../src/art.js'),'utf8'))
  run("c=screen;paintLighting('Night')")
  const base=gradients
  assert.ok(base>0)
  run("paintLighting('Night');paintLighting('Day')")
  assert.equal(gradients,base)
  assert.equal(blits,2)
  s.earned=300
  run("paintLighting('Night')")
  assert.equal(gradients,base*2+17)
  s.stories={market:true,lantern:1}
  run("paintLighting('Night');paintLighting('Dusk')")
  assert.equal(gradients,base*4+51)
  assert.equal(run('c===screen'),true)
})
