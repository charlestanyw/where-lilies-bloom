const test=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const vm=require('node:vm')
const path=require('node:path')

// Run the actual scripts with inert drawing and minimal controls. This exercises
// event handlers and state transitions independently of CSS and browser layout.
class Element {
  children=[]
  dataset={}
  style={}
  setAttribute(k,v){this[k]=v}
  replaceChildren(...nodes){this.children=[];this.append(...nodes)}
  classList={toggle(){},add(){},remove(){}}
  setPointerCapture(id){this.captured=id}
  hasPointerCapture(id){return this.captured===id}
  getBoundingClientRect(){return {left:0,top:0,width:666,height:558}}
  value=''
  set innerHTML(v){this.children=[];this.firstChild={}}
  get lastChild(){return this.children.at(-1)}
  append(...nodes){this.children.push(...nodes.map(n=>typeof n==='string'?{textContent:n}:n))}
  prepend(n){this.children.unshift(n)}
  click(){this.onclick()}
  showModal(){this.open=true}
  close(){this.open=false;this.onclose?.()}
  querySelector(){return null}
  getContext(){return this}
  scale(){}
  clearRect(){}
  fillRect(){}
  fillText(){}
  drawImage(){}
  setTransform(){}
  createRadialGradient(){return {addColorStop(){}}}
}
function session(storage,width,height){
  const elements=new Map()
  function get(id){
    if(!elements.has(id))elements.set(id,new Element())
    return elements.get(id)
  }
  // Replacing the panel also unmounts its controls, as innerHTML does in the browser.
  get('#saveNote').hidden=true
  const panel=get('#panel')
  Object.defineProperty(panel,'innerHTML',{set(){
    this.children=[]
    this.firstChild={}
    for(const id of ['#viewTools','#paper','#history','#commit','#brushes','#tabs','#help','#quote','#colours'])elements.delete(id)
  }})
  const env=vm.createContext({
    document:{querySelector:get,createElement:()=>new Element(),createTextNode:text=>Object.assign(new Element(),{textContent:text})},
    window:{},location:{origin:'http://localhost'},innerWidth:width,innerHeight:height,
    onkeydown:null,onkeyup:null,onpagehide:null,onblur:null,onresize:null,
    confirm:()=>true,localStorage:{removeItem:k=>storage.delete(k),getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},
    requestAnimationFrame(){},setTimeout(){},clearTimeout(){}
  })
  const run=code=>vm.runInContext(code,env)
  for(const src of ['florist','layout','model','art','studio','builder','cloud','game'])
    run(readFileSync(path.join(__dirname,'../src/'+src+'.js'),'utf8'))
  run('frame(20)')
  function click(label){
    const find=el=>el.textContent===label?el:el.children?.map(find).find(Boolean)
    const b=['#panel','#tabs','#brushes','#commit','#history','#options','#handles','nav'].map(id=>find(get(id))).find(Boolean)
    assert.ok(b,label)
    b.click()
  }
  function arrive(){
    run('for(let i=0;i<400&&target;i++)tick(last+=.025,.025)')
    assert.equal(run('target'),null)
    assert.ok(run('valid(s)'))
  }
  return {get,run,click,arrive}
}
test('first visit, care, garden, mail, cottage and reload',()=>{
  const db=new Map()
  const {run,get,click,arrive}=session(db,1280,800)
  run('catMenu()');click('Choose a name')
  get('#panel input').value='Iris'
  click('Adopt cat')
  for(const label of ['Pet','Feed','Play']){
    run('catMenu()');click(label)
    assert.equal(run('cat.act'),label.toLowerCase())
  }
  run("visit('Garden',0)");arrive()
  assert.ok(run('dist(s,229,353)<4'))
  click('Blush · 4 seeds')
  run("visit('Mail')");arrive()
  assert.ok(run('dist(s,736,304)<4'))
  click('A key in the pot · New')
  run("dialog.close();visit('Cottage')");arrive()
  assert.ok(run('s.inside'))
  run('plan()')
  click('Add room')
  click('Save · 36 coins')
  const next=session(db,390,844)
  for(const expr of ["s.name==='Iris'",'s.bond===3','s.inside','Layout.area(s.design)===42','s.coins===24','s.read[0]','s.seeds[1]===3','s.garden[0].kind===1'])
    assert.ok(next.run(expr),expr)
  next.run('transition();frame(40)')
  assert.equal(next.run('s.inside'),false)
})
test('walk by keyboard and route around cottage from a narrow viewport',()=>{
  const {run,arrive}=session(new Map(),844,390)
  run("onkeydown({key:'ArrowRight',preventDefault(){}});frame(50);onkeyup({key:'ArrowRight'})")
  assert.ok(run('s.x>280'))
  run('walk(771,190)');arrive()
  assert.ok(run('dist(s,771,190)<4'))
  run('walk(519,190)');arrive()
  assert.ok(run('dist(s,519,190)<4'))
})
test('vertical input owns diagonal facing and preserves the original previews',()=>{
  const {run}=session(new Map(),844,390)
  for(const [side,upMs,downMs] of [['d',100,200],['a',300,400]]){
    run(`onkeydown({key:'w',preventDefault(){}});onkeydown({key:'${side}',preventDefault(){}});frame(${upMs})`)
    assert.equal(run('facing'),'up')
    run('onkeyup({key:"w"});onkeyup({key:"'+side+'"})')
    run(`onkeydown({key:'s',preventDefault(){}});onkeydown({key:'${side}',preventDefault(){}});frame(${downMs})`)
    assert.equal(run('facing'),'down')
    run('onkeyup({key:"s"});onkeyup({key:"'+side+'"})')
  }
  run('target={steps:[[s.x+7,s.y-7]],done:null};frame(500)')
  assert.equal(run('facing'),'up')
  run('target={steps:[[s.x+7,s.y+7]],done:null};frame(600)')
  assert.equal(run('facing'),'down')
})
test('idle visit persists before movement and pays on return',()=>{
  const db=new Map()
  const a=session(db,390,844)
  assert.ok(db.size)
  a.run('s.settled=Date.now()-36000000;plantTrio(s,s.settled);save()')
  const {run,click,arrive}=session(db,390,844)
  assert.equal(run('s.coins'),129)
  run("visit('Garden')");arrive()
  click('✂ Take cuttings · 3')
  click('Wrap Lake bouquet · 24 coins')
  click('Wrap & sell for 24 coins')
  const b=session(db,1280,800)
  assert.equal(b.run('s.coins'),153)
  assert.equal(b.run('s.thankYou'),'unread')
})

test('cancel a room after undo and redo without spending',()=>{
  const {click,run}=session(new Map(),1280,800)
  click('Build')
  click('Add room')
  click('Undo')
  click('Redo')
  click('Cancel')
  assert.equal(run('Layout.area(s.design)'),30)
  assert.equal(run('s.coins'),60)
  assert.ok(run('valid(s)'))
})
test('plot cooldown, partial bunches and the next available recipe are visible',()=>{
  const {run,click,arrive}=session(new Map(),375,620)
  run("visit('Garden')");arrive()
  click('Plant 3 lilies · one of each')
  assert.ok(run('dialog.open'))
  run('s.garden[0].time-=31000;refreshPage()')
  click('✂ Take cuttings · 1')
  assert.equal(run('s.flowers[0]'),1)
  assert.equal(run('recipes()[0].title'),'Ruby posy')
  run('garden(0)')
  click('Remove lily & keep seed')
  run('garden(0)')
  click('Crimson · 4 seeds')
  run('s.garden.forEach(p=>{if(p)p.time-=31000});refreshPage()')
  assert.match(run('cuttingLabel(0)'),/^(30:00|29:59)$/)
  click('✂ Take cuttings · 2')
  assert.equal(run('recipes()[0].title'),'Lake bouquet')
  click('Wrap Lake bouquet · 24 coins')
  click('Rose')
  click('Wrap & sell for 24 coins')
  assert.equal(run('s.lastWrap.paper'),2)
  assert.equal(run('s.coins'),84)
  assert.equal(run('s.flowers.reduce((a,b)=>a+b)'),0)
})

test('welcome back leads to the mailbox, one-time gifts, and the first nine keepsake cards',()=>{
  const db=new Map()
  const initial=session(db,1280,720)
  initial.run('s.settled-=3600000;s.flowers=[20,20,20];for(let i=0;i<4;i++)sell(s,i,0);earn(s,839);save()')
  const {get,click,arrive,run}=session(db,375,610)
  assert.match(get('#welcome').textContent,/New mail/)
  get('#welcome').click()
  arrive()
  assert.equal(get('#welcome').hidden,true)
  click('Lakeside picnic · New')
  click('Choose a bouquet')
  click('Lake bouquet · 24 coins')
  click('Rose')
  click('Deliver for 24 coins')
  click('Read reply')
  click('Neighbourhood')
  click('Evening market')
  click('Choose a bouquet')
  click('Ruby posy · 12 coins')
  click('Deliver for 12 coins')
  click('Read reply')
  click('Mist')
  const titles=new Set()
  for(let i=0;i<10;i++){
    click('Neighbourhood')
    const title=run('storyTitle(storyOrders(s)[0].id)')
    titles.add(title)
    click(title)
    click('Wrap '+['Ruby posy','Blush posy','Wedding posy'][i%3])
    click(i===0?'Rose':'Plum')
    click('Deliver for 24 coins')
    click('Read reply')
  }
  assert.equal(titles.size,9)
  const back=session(db,1280,720)
  assert.ok(back.run('s.stories.market.read&&s.stories.picnic.read&&s.stories.lantern===2'))
  assert.equal(back.run('s.stories.completed'),10)
  assert.equal(back.run('s.stories.album.join()'),'2,1,1,1,1,1,1,1,1')
  back.click('Bag')
  back.click('Neighbourhood')
  back.click('Postcards · 9 of 9')
  back.click('Previous')
  assert.equal(back.get('#panel').firstChild.textContent,'Postcards · 8 of 9')
  back.click('Next')
  assert.equal(back.get('#panel').firstChild.textContent,'Postcards · 9 of 9')
})
