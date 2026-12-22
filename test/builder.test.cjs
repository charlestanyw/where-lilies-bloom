const test=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const Layout=require('../src/layout.js')
const {start}=require('../src/model.js')
class Node {
  children=[]
  classList={add(){},remove(){},toggle(){}}
  style={}
  set innerHTML(_){this.children=[]}
  append(...children){this.children.push(...children)}
  prepend(child){this.children.unshift(child)}
  getContext(){return this}
  setTransform(){}
  setPointerCapture(){}
  getBoundingClientRect(){return {left:0,top:0,width:660,height:520}}
  close(){this.onclose?.()}
}
function setup(storage=new Map(),revision=0){
  const nodes={},events={},frames=new Map()
  let frameId=0,quotes=0
  const get=id=>nodes[id]??=new Node()
  const env=vm.createContext({
    s:{...start(),coins:84,designRevision:revision},
    Layout:{...Layout,quoteDesign(...args){quotes++;return Layout.quoteDesign(...args)}},
    requestAnimationFrame(fn){frames.set(++frameId,fn);return frameId},
    cancelAnimationFrame(id){frames.delete(id)},
    localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
    dialog:get('dialog'),$:get,document:{createElement:()=>new Node()},
    window:{addEventListener:(k,fn)=>events[k]=fn,removeEventListener:k=>delete events[k]},
    button:(name,fn,parent)=>{const button=new Node();button.textContent=name;button.onclick=fn;parent.append(button);return button},
    openPanel(){},furniture:['Bed'],extras:[],c:null,seed:0,ink:'',milk:'',
    paintWorld(){},reset(){},hint(){},save:()=>true,confirm:()=>true,
    paintDesign(){},paintYard(){},oval(){},r(){}
  })
  vm.runInContext(readFileSync(path.join(__dirname,'../src/builder.js'),'utf8')+'\nplan()',env)
  function click(label){
    const b=Object.values(nodes).flatMap(n=>n.children).find(b=>b.textContent===label)
    assert.ok(b,label)
    assert.ok(!b.disabled,label)
    b.onclick()
  }
  return {click,get,env,events,storage,frames,quoteCount:()=>quotes}
}
test('room preview can be undone, redone, resumed, and committed exactly once',()=>{
  const a=setup()
  a.click('Add room')
  assert.equal(a.get('#quote').textContent,'48 coins left')
  a.click('Undo')
  assert.equal(a.get('#quote').textContent,'84 coins left')
  a.click('Redo')
  a.env.dialog.close()
  const b=setup(a.storage)
  b.click('Resume')
  const apply=b.get('#commit').children[0]
  b.click('Save · 36 coins')
  apply.onclick()
  assert.equal(b.env.s.coins,48)
  assert.equal(b.env.s.designRevision,1)
  assert.equal(Layout.area(b.env.s.design),42)
  assert.equal(b.storage.size,0)
})
test('conflicting recovery cannot overwrite a new design',()=>{
  const a=setup()
  a.click('Add room')
  a.env.dialog.close()
  const b=setup(a.storage,1)
  b.click('Resume')
  assert.equal(b.get('#commit').children[0].disabled,true)
  b.env.dialog.close()
  assert.equal(a.storage.size,1)
})
test('second contact and resizing roll back a pending stroke',()=>{
  const a=setup(),paper=a.get('#paper')
  a.click('Erase')
  const pos={pointerId:1,clientX:330,clientY:260}
  paper.onpointerdown(pos)
  paper.onpointerdown({...pos,pointerId:2,clientX:220})
  paper.onpointerup(pos)
  paper.onpointerup({...pos,pointerId:2})
  paper.onpointerdown(pos)
  a.events.resize()
  paper.onpointerup(pos)
  assert.equal(a.storage.size,0)
  assert.equal(a.get('#commit').children[0].disabled,true)
})

test('camera gestures share a repaint and reuse the quote until the draft changes',()=>{
  const a=setup(),paper=a.get('#paper')
  const startQuotes=a.quoteCount()
  a.click('Pan')
  const pos={pointerId:1,clientX:330,clientY:260}
  paper.onpointerdown(pos)
  for(const offset of [1,4,12])paper.onpointermove({...pos,clientX:330+offset})
  assert.equal(a.frames.size,1)
  const [frame]=a.frames.values()
  a.frames.clear()
  frame()
  assert.equal(a.quoteCount(),startQuotes)
  paper.onpointermove(pos)
  paper.onpointerup(pos)
  assert.equal(a.frames.size,0)
  a.click('Add room')
  assert.ok(a.quoteCount()>startQuotes)
  assert.equal(a.get('#quote').textContent,'48 coins left')
})
