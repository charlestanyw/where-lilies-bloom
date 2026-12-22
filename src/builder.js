'use strict'
const toolGroups={
  Rooms:['Add room','Draw room','More','Extend floor','Partition','Door','Window','Balcony','Erase','Solid wall','Open passage'],
  Decor:[...furniture,'Rose rug','Green rug','Blue rug','Store','Lift rug'],
  Garden:['Path','Hedge','Red lily','Lantern','Pond','Tree','Bench','Pink lily','Grass'],
  Paint:['Oak','Walnut','Ash','Birch']
}
const toolHints={
  'Add room':'Tap + Add room to preview. Save spends coins.',
  'Draw room':'Drag between opposite corners on empty land.',
  'Extend floor':'Drag next to a room to grow it without adding walls.',
  Partition:'Drag along an edge, then add a door.',
  Door:'Tap an edge. A gold step leads outside.',
  Window:'Tap a wall to set a window. Windows block walking.',
  Balcony:'Drag beside your home for a deck with a door.',
  Erase:'Drag to lift tiles and store their furnishings.',
  'Solid wall':'Tap an edge to close the opening.',
  'Open passage':'Tap a shared edge to remove the wall.',
  Garden:'Drag to paint. The six growing plots stay protected.',
  Decor:'Tap a tile to place. Tap furniture to pick it up, then tap an empty spot.',
  Paint:'Drag across indoor tiles to stain the floor.'
}
const edgeTools=['Open passage','Solid wall','Window','Door','Partition']
const copyPlan=p=>JSON.parse(JSON.stringify(p))
const draftKey='lilies.builder.v1'
function plan(first='Rooms'){
  const L=Layout
  const baseRevision=s.designRevision??0
  const snapshot=()=>({design:copyPlan(s.design),exterior:{...s.exterior}})
  const original=snapshot()
  let draft=copyPlan(original),tab=first==='House'?'Rooms':first,tool=toolGroups[tab][0]
  let undo=[],redo=[],proposal=null,selection=[],picked=-1,more=false,conflict=false
  let pointer=null,pinch=null,pan=false,highlight=null,note='',storageNote='',disposed=false
  const pointers=new Map()
  const changed=()=>JSON.stringify(original)!==JSON.stringify(draft)
  let quotedDraft,quotedRevision,quotedOwnership,cachedQuote
  function quote(){
    const ownership=s.owned.join(',')
    if(draft!==quotedDraft||s.designRevision!==quotedRevision||ownership!==quotedOwnership){
      cachedQuote=L.quoteDesign(s,draft)
      quotedDraft=draft;quotedRevision=s.designRevision;quotedOwnership=ownership
    }
    return cachedQuote
  }
  const readOnly=()=>typeof locked!=='undefined'&&locked
  function discard(){
    if(readOnly())return
    try{localStorage.removeItem(draftKey)}catch{}
  }
  function cache(){
    if(disposed||conflict||readOnly()||recovered)return
    if(!changed()){discard();return}
    try{
      localStorage.setItem(draftKey,JSON.stringify({baseRevision,draft,tab,tool}))
      storageNote=''
    }catch{storageNote='This draft cannot be backed up. Keep this tab open.'}
  }
  let recovered
  try{
    const data=JSON.parse(localStorage.getItem(draftKey))
    if(L.structured(data?.draft?.design)&&['roof','siding','door'].every(k=>[0,1,2,3].includes(data.draft.exterior?.[k])))recovered=data
  }catch{}
  openPanel('Build',`
    <div id="history"></div>
    <section class="board">
      <div class="drawing"><canvas id="paper" width="700" height="540" tabindex="0" aria-label="Plan. Arrow keys move. R turns the selected edge. Space places the selected tool."></canvas><div id="handles"></div></div>
      <div id="viewTools"></div>
    </section>
    <section class="palette">
      <div id="tabs"></div><div id="help"></div>
      <div class="shelf"><div id="options"></div><div id="brushes"></div><div id="colours"></div></div>
    </section>
    <section class="controls"><div id="advice" aria-live="polite"></div><button id="locate">Show me</button>
      <strong id="quote"></strong><div id="commit"></div></section>`)
  dialog.classList.add('building')
  const paper=$('#paper'),tip=$('#advice'),handles=$('#handles')
  const view={x:9,y:7.5,scale:36,width:700,height:540}
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
  const occupied=p=>p.floor.flatMap((v,i)=>v?[i]:[])
  const rectCells=q=>L.rectangle(L.index(q.x,q.y),L.index(q.right,q.bottom))
  const dims=q=>[q.right-q.x+1,q.bottom-q.y+1]
  const money=q=>q.total>0?'Save · '+q.total+' coins':q.total<0?'Save · +'+(-q.total)+' coins':'Save'
  function fit(all=false){
    const box=paper.getBoundingClientRect()
    view.width=paper.width=Math.max(1,Math.round(box.width))
    view.height=paper.height=Math.max(1,Math.round(box.height))
    const cells=occupied(draft.design)
    const q=all||tab==='Garden'||!cells.length?{x:0,y:0,right:17,bottom:14}:L.bounds(cells)
    const [width,height]=dims(q)
    view.x=q.x+width/2;view.y=q.y+height/2
    const pad=all||tab==='Garden'?1:view.height<225?2:4
    view.scale=Math.min(52,view.width/(width+pad),view.height/(height+pad))
  }
  const px=x=>(x-view.x)*view.scale+view.width/2
  const py=y=>(y-view.y)*view.scale+view.height/2
  const score=()=>L.propose(draft.design,4,3)||L.propose(draft.design,3,2)||L.propose(draft.design,2,2)
  let suggested=null
  function record(before,previous=null){
    if(JSON.stringify(before)===JSON.stringify(draft))return
    undo.push({draft:before,proposal:previous})
    if(undo.length>60)undo.shift()
    redo=[];cache()
  }
  function change(fn){
    const before=draft
    draft=copyPlan(before)
    fn();record(before);refresh()
  }
  function clearSelection(){proposal=null;selection=[];picked=-1;note='';highlight=null}
  function history(from,to){
    if(!from.length||pointer||conflict)return
    to.push({draft,proposal})
    const step=from.pop()
    clearSelection()
    draft=step.draft
    if(tab==='Rooms'&&step.proposal){
      proposal=step.proposal;tool='Add room';more=false;pan=false
      $('.shelf').scrollTop=0
    }
    fit();cache();refresh()
  }
  const back=button('Undo',()=>history(undo,redo),$('#history'))
  const forward=button('Redo',()=>history(redo,undo),$('#history'))
  button('Cancel',()=>{
    if((changed()||recovered)&&!confirm('Discard your unfinished design? Your saved world stays untouched.'))return
    discard();disposed=true;dialog.close()
  },$('#history'))
  const apply=button('Save',()=>{
    if(disposed||pointer||conflict||readOnly()||recovered)return
    const q=quote()
    if(q.baseDesignRevision!==baseRevision){conflict=true;render();return}
    if(q.errors.length||q.total>s.coins||!changed())return
    const next={...s,design:copyPlan(draft.design),exterior:{...draft.exterior},owned:q.owned,coins:s.coins-q.total,designRevision:baseRevision+1}
    if(next.inside&&L.blocked(next.design,next.x,next.y))[next.x,next.y]=L.point(L.entrance(next.design))
    s=next
    if(!save()){storageNote='Save failed. Your draft is still here.';render();return}
    disposed=true;discard();paintWorld();reset();dialog.close();hint('Design saved')
  },$('#commit'))
  const panButton=button('Pan',()=>{pan=!pan;render()},$('#viewTools'))
  for(const [label,factor] of [['−',.75],['+',1.34]]){
    const b=button(label,()=>{view.scale=clamp(view.scale*factor,8,90);render()},$('#viewTools'))
    b.setAttribute?.('aria-label',factor<1?'Zoom out':'Zoom in')
  }
  button('Fit',()=>{fit();render()},$('#viewTools'))
  button('Full lot',()=>{fit(true);render()},$('#viewTools'))
  function focus(i){
    if(i<0||i===undefined)return
    view.x=i%18+.5;view.y=Math.floor(i/18)+.5;view.scale=Math.max(40,view.scale)
  }
  $('#locate').onclick=()=>{
    const err=quote().errors[0]
    if(!err)return
    if(tab==='Garden')choose('Rooms')
    focus(err.edge===undefined?err.cell:L.ends(err.edge).find(i=>draft.design.floor[i]))
    if(err.message.includes('door'))tool='Door'
    refresh()
  }
  function placePreview(q,base,remember=true){
    if(!q){note='Try another side or draw a smaller room.';render();return false}
    const next=copyPlan(base)
    if(!L.add(next.design,q)){note='Keep new tiles clear of the existing room.';render();return false}
    const prior=draft,previous=proposal
    draft=next;proposal={rect:q,base};selection=[];note=''
    if(remember)record(prior,previous)
    return true
  }
  function addRoom(){
    pan=false
    if(placePreview(suggested,copyPlan(draft))){more=false;$('.shelf').scrollTop=0;fit();refresh()}
  }
  function choose(category,brush=toolGroups[category][0]){
    if(pointer)return
    const switchYard=(tab==='Garden')!==(category==='Garden')
    tab=category;tool=brush;clearSelection();more=false;pan=false
    $('.shelf').scrollTop=0
    if(switchYard)fit()
    refresh()
  }
  function options(){
    const parent=$('#options')
    parent.innerHTML=''
    parent.classList.toggle('sizing',!!proposal)
    if(recovered){
      button('Resume',()=>{
        conflict=recovered.baseRevision!==baseRevision
        draft=recovered.draft
        const t=Object.hasOwn(toolGroups,recovered.tab)?recovered.tab:'Rooms'
        const brush=toolGroups[t].includes(recovered.tool)?recovered.tool:toolGroups[t][0]
        recovered=null;choose(t,brush);fit();render()
      },parent)
      button('Discard',()=>{discard();recovered=null;refresh()},parent)
      return
    }
    if(conflict)return
    if(proposal){
      const {rect,base}=proposal
      const [width,height]=dims(rect)
      for(const [name,size] of [['Width',width],['Depth',height]]){
        const line=document.createElement('div');line.className='stepper';parent.append(line)
        const label=document.createElement('span');label.textContent=name+' '+size;line.append(label)
        for(const d of [-1,1]){
          const el=button(d<0?'−':'+',()=>{
            const q=L.propose(base.design,width+(name==='Width'?d:0),height+(name==='Depth'?d:0),rect.side)
            if(placePreview(q,base)){fit();refresh()}
          },line)
          el.setAttribute?.('aria-label',(d<0?'Decrease ':'Increase ')+name)
        }
      }
      const side=document.createElement('select')
      side.setAttribute?.('aria-label','Add on side')
      side.innerHTML=['Above','Right','Below','Left'].map((v,i)=>'<option value="'+i+'">'+v+'</option>').join('')
      side.value=rect.side
      side.onchange=()=>{
        if(placePreview(L.propose(base.design,width,height,+side.value),base)){fit();refresh()}
        else side.value=rect.side
      }
      parent.append(side)
      button('Done sizing',()=>{clearSelection();refresh()},parent)
    }
    if(picked>=0)button('Store selected',()=>change(()=>{draft.design.items[picked]=-1;picked=-1}),parent)
    if(tab==='Rooms'&&more){
      paragraphIn(parent,'Start from scratch in this draft. Keep the garden and all owned furniture.')
      button('New floor plan',()=>change(()=>{
        const yard=draft.design.yard
        draft.design=L.blank();draft.design.yard=yard
        clearSelection();tool='Draw room';more=false;fit()
      }),parent)
    }
    if(tab==='Garden')button('Clear garden',()=>change(()=>draft.design.yard.fill(0)),parent)
  }
  function paragraphIn(parent,text){
    const p=document.createElement('p');p.textContent=text;parent.append(p)
  }
  function refresh(){
    suggested=tab==='Rooms'&&!proposal&&tool==='Add room'?score():null
    const tabs=$('#tabs'),brushes=$('#brushes'),paints=$('#colours')
    tabs.innerHTML=brushes.innerHTML=paints.innerHTML=''
    options()
    if(recovered||conflict){render();return}
    for(const name of Object.keys(toolGroups)){
      const b=button(name,()=>choose(name),tabs)
      b.classList.toggle('active',tab===name)
      b.setAttribute?.('aria-pressed',String(tab===name))
    }
    const owned=quote().owned
    for(const name of toolGroups[tab]){
      const k=extras.indexOf(name)
      const b=button((name==='More'?'New plan':name)+(k>=0&&!owned[k]?' · 30':''),()=>{
        if(name==='More'){clearSelection();more=!more;$('.shelf').scrollTop=0;refresh();return}
        choose(tab,name)
        if(name==='Add room')addRoom()
      },brushes)
      b.classList.toggle('active',name===tool)
      b.setAttribute?.('aria-pressed',String(name===tool))
      if(tab==='Decor'&&furniture.includes(name)){
        const sample=surface(40,38);c=sample.getContext('2d');icon(name,20,33);b.prepend(sample)
      }
      if(tab==='Garden'){
        const sample=surface(36,36),p=L.blank();c=sample.getContext('2d')
        p.yard[0]=(toolGroups.Garden.indexOf(name)+1)%9
        paintYard(p,0,0,36,false);b.prepend(sample)
      }
    }
    if(tab==='Paint'){
      const preview=surface(164,141)
      preview.className='preview';paints.append(preview)
      c=preview.getContext('2d');c.setTransform(1,0,0,1,-294,-39)
      r(294,39,164,141,'#94b960');cottage(draft.exterior,draft.design)
      for(const key of ['wall','roof','siding','door']){
        const label=document.createElement('label'),select=document.createElement('select')
        label.textContent=key==='wall'?'Wall trim':key[0].toUpperCase()+key.slice(1)
        select.innerHTML=paintNames[key].map((name,i)=>'<option value="'+i+'">'+name+'</option>').join('')
        select.value=key==='wall'?draft.design.trim:draft.exterior[key]
        select.onchange=()=>change(()=>{if(key==='wall')draft.design.trim=+select.value;else draft.exterior[key]=+select.value})
        label.append(select);paints.append(label)
      }
    }
    render()
  }
  function edgeMark(e,color){
    const v=e>=L.vertical,k=v?e-L.vertical:e,stride=v?19:18
    const x=k%stride*36,y=Math.floor(k/stride)*36
    for(let n=0;n<36;n+=6)r(x+(v?-3:n),y+(v?n:-3),v?6:4,v?4:6,color)
  }
  let pendingFrame=null
  function scheduleRender(){
    if(pendingFrame===null)pendingFrame=requestAnimationFrame(()=>{
      pendingFrame=null
      render()
    })
  }
  function cancelRender(){
    if(pendingFrame!==null)cancelAnimationFrame(pendingFrame)
    pendingFrame=null
  }
  function render(){
    cancelRender()
    const q=quote(),err=q.errors[0],p=draft.design
    c=paper.getContext('2d');seed=221
    c.setTransform(1,0,0,1,0,0);r(0,0,paper.width,paper.height,'#334f45')
    c.setTransform(view.scale/36,0,0,view.scale/36,px(0),py(0))
    if(tab==='Garden')paintYard(p,0,0,36,true)
    else paintDesign(p,0,0,true)
    handles.innerHTML=''
    if(tab!=='Garden'&&proposal){
      const {x,y,right,bottom}=proposal.rect
      for(const i of rectCells(proposal.rect)){
        const u=i%18*36,v=Math.floor(i/18)*36
        for(let j=4;j<34;j+=7)for(let k=2;k<34;k++)r(u+k,v+2+(k+j)%31,1,1,'#fff5cf99')
      }
      for(const a of [x,right+1])for(const b of [y,bottom+1]){
        oval(a*36,b*36,7,7,ink);oval(a*36,b*36,5,5,milk)
      }
    }
    if(suggested&&!changed()&&!more&&!pointer&&!pan&&!recovered&&!conflict&&!selection.length){
      const {x,y,right,bottom}=suggested
      const b=button('+ Add room',addRoom,handles)
      if(b.style){
        b.style.left=clamp(px((x+right+1)/2),65,view.width-65)+'px'
        b.style.top=clamp(py((y+bottom+1)/2),24,view.height-24)+'px'
      }
    }
    for(const i of selection)r(i%18*36,Math.floor(i/18)*36,36,36,'#ffdc7b59')
    if(highlight&&edgeTools.includes(tool))edgeMark(L.edge(highlight.i,highlight.d),milk)
    if(highlight&&!edgeTools.includes(tool))r(highlight.i%18*36,Math.floor(highlight.i/18)*36,36,36,'#ffdc7b59')
    if(err&&tab!=='Garden'){
      if(err.edge!==undefined)edgeMark(err.edge,'#ffda80')
      else if(err.cell>=0)r(err.cell%18*36,Math.floor(err.cell/18)*36,36,36,'#ff706699')
    }
    $('#help').textContent=recovered?'Resume your unfinished plan?':pan?'Drag the plan. Tap Pan to finish.':
      proposal?'Use − and + to resize, or drag the corners.':tool==='Add room'&&changed()?'Tap Add room for another room, or save your plan.':picked>=0?'Tap a free tile to move this piece.':toolHints[tool]||toolHints[tab]
    const balance=s.coins-q.total
    $('#quote').textContent=balance<0?(-balance)+' coins short':balance+' coins left'
    tip.textContent=storageNote||(conflict?'The saved house changed. This draft is view-only.':readOnly()?'Saving is unavailable.':note||
      err?.message||(proposal?dims(proposal.rect).join(' × ')+' tiles':L.area(p)+' tiles · 30 free, then 3 coins each'))
    $('#locate').hidden=!err||!(err.cell>=0||err.edge>=0)
    apply.textContent=money(q)
    apply.disabled=!!(pointer||err||conflict||recovered||readOnly()||balance<0||!changed())
    back.disabled=!undo.length||!!pointer;forward.disabled=!redo.length||!!pointer
    panButton.classList.toggle('active',pan)
  }
  function hit(e){
    const rect=paper.getBoundingClientRect()
    const u=e.clientX-rect.left,v=e.clientY-rect.top
    const x=clamp((u-px(0))/view.scale,0,17.999),y=clamp((v-py(0))/view.scale,0,14.999)
    const i=L.index(Math.floor(x),Math.floor(y))
    const distances=[y%1,1-x%1,1-y%1,x%1]
    if(edgeTools.includes(tool)){
      L.sides(i).forEach(([,j],d)=>{if(!draft.design.floor[i]&&!draft.design.floor[j])distances[d]+=2})
    }
    return {i,d:distances.indexOf(Math.min(...distances)),u,v,x:Math.floor(x),y:Math.floor(y)}
  }
  function paint(p,a,b){
    const cells=L.rectangle(a.i,b.i)
    note=''
    if(tab==='Garden'){
      for(const i of cells){
        if(L.reserved(i))note='The growing beds stay here.'
        else p.yard[i]=(toolGroups.Garden.indexOf(tool)+1)%9
      }
    }else if(tab==='Decor'){
      const i=b.i
      if(!p.floor[i]){note='Choose an indoor tile.';return}
      if(tool==='Store')p.items[i]=-1
      else if(tool==='Lift rug')p.rugs[i]=0
      else if(!furniture.includes(tool))p.rugs[i]=toolGroups.Decor.indexOf(tool)-furniture.length+1
      else if(p.items[i]!==-1){selection=[i];return}
      else if(picked>=0){p.items[i]=p.items[picked];p.items[picked]=-1}
      else p.items[i]=furniture.indexOf(tool)
    }else if(tab==='Paint'){
      for(const i of cells)if(p.floor[i]&&p.floor[i]!==5)p.floor[i]=toolGroups.Paint.indexOf(tool)+1
    }else if(tool==='Erase'){
      const count=cells.filter(i=>p.items[i]!==-1).length
      if(count)note='Stored pieces · '+count+'. Undo to restore.'
      for(const i of cells)L.clear(p,i)
    }else if(edgeTools.includes(tool)){
      const stop=tool==='Partition'?(a.d%2?L.index(a.x,b.y):L.index(b.x,a.y)):a.i
      for(const i of L.rectangle(a.i,stop)){
        const edge=L.edge(i,a.d)
        if(!L.ends(edge).some(j=>p.floor[j])){note='Tap closer to a wall.';continue}
        p.edges[edge]=tool==='Partition'?1:edgeTools.indexOf(tool)
      }
    }else if(tool==='Extend floor'){
      L.extend(p,cells.filter(i=>!p.floor[i]),1,false)
    }else if(cells.some(i=>p.floor[i])){
      if(cells.length===1){
        selection=L.roomAt(p,a.i)
        const q=L.bounds(selection)
        note=rectCells(q).length===selection.length?dims(q).join(' × ')+' room. Extend or erase to resize.':'Use Extend floor or Erase to reshape.'
      }else note='Draw beside the existing room.'
    }else{
      L.add(p,{...L.bounds(cells),side:0},tool==='Balcony'?5:1)
    }
  }
  function begin(a){
    const before=copyPlan(draft)
    pointer={a,before,prior:proposal,x:view.x,y:view.y,pan}
    if(pan)return
    if(edgeTools.includes(tool)&&view.scale<31){
      focus(a.i);pointer=null;note='Zoomed in. Tap the edge again.';render();return
    }
    selection=[];note=''
    if(proposal){
      const q=proposal.rect
      const hx=[q.x,q.right+1].find(x=>Math.abs(px(x)-a.u)<=22)
      const hy=[q.y,q.bottom+1].find(y=>Math.abs(py(y)-a.v)<=22)
      if(hx!==undefined&&hy!==undefined)pointer.corner={x:hx===q.x?q.right:q.x,y:hy===q.y?q.bottom:q.y}
      else if(rectCells(q).includes(a.i))pointer.move=true
      else proposal=null
    }
    stroke(a)
  }
  function stroke(at,repaint=render){
    const {a,before,prior,corner,move}=pointer
    if(pointer.pan){
      view.x=pointer.x-(at.u-a.u)/view.scale;view.y=pointer.y-(at.v-a.v)/view.scale
    }else if(move||corner){
      const q={...prior.rect}
      if(corner){
        const x=clamp(Math.round((at.u-px(0))/view.scale)-(corner.x===q.x?1:0),0,17)
        const y=clamp(Math.round((at.v-py(0))/view.scale)-(corner.y===q.y?1:0),0,14)
        Object.assign(q,L.bounds([L.index(x,y),L.index(corner.x,corner.y)]))
      }else{
        const dx=clamp(at.x-a.x,-q.x,17-q.right),dy=clamp(at.y-a.y,-q.y,14-q.bottom)
        q.x+=dx;q.right+=dx;q.y+=dy;q.bottom+=dy
      }
      placePreview(q,prior.base,false)
    }else{
      draft=copyPlan(before);selection=[];highlight=at
      paint(draft.design,a,at)
      if(!note&&tab==='Rooms'&&!edgeTools.includes(tool))note=dims(L.bounds([a.i,at.i])).join(' × ')+' tiles'
    }
    repaint()
  }
  function finishStroke(){
    const {before,prior}=pointer
    pointer=null;highlight=null
    if(tab==='Decor')picked=selection[0]??-1
    record(before,prior);refresh()
  }
  function interrupt(){
    if(pointer){draft=pointer.before;proposal=pointer.prior;pointer=null}
    note='';highlight=null
  }
  function pair(){
    const [a,b]=pointers.values()
    return {u:(a.u+b.u)/2,v:(a.v+b.v)/2,d:Math.max(1,Math.hypot(a.u-b.u,a.v-b.v))}
  }
  paper.onpointerdown=e=>{
    if(recovered||conflict)return
    paper.setPointerCapture(e.pointerId)
    const a=hit(e)
    pointers.set(e.pointerId,a)
    if(pointers.size===1)begin(a)
    else{
      interrupt()
      pinch={...pair(),...view};render()
    }
  }
  paper.onpointermove=e=>{
    if(!pointers.has(e.pointerId)){
      if(!pointer&&e.pointerType==='mouse'&&edgeTools.includes(tool)){highlight=hit(e);scheduleRender()}
      return
    }
    const a=hit(e)
    pointers.set(e.pointerId,a)
    if(pinch&&pointers.size>1){
      const b=pair()
      view.scale=clamp(pinch.scale*b.d/pinch.d,8,90)
      view.x=pinch.x+(pinch.u-view.width/2)/pinch.scale-(b.u-view.width/2)/view.scale
      view.y=pinch.y+(pinch.v-view.height/2)/pinch.scale-(b.v-view.height/2)/view.scale
      scheduleRender()
    }else if(pointer)stroke(a,scheduleRender)
  }
  paper.onpointerup=e=>{
    if(!pointers.delete(e.pointerId))return
    if(!pointers.size)pinch=null
    if(pointer){stroke(hit(e));finishStroke()}
  }
  function cancelGesture(){
    pointers.clear();pinch=null;interrupt();render()
  }
  paper.onpointercancel=cancelGesture
  paper.onlostpointercapture=e=>{if(pointers.has(e.pointerId))cancelGesture()}
  let cursor={i:134,d:0}
  paper.onkeydown=e=>{
    if(recovered||conflict||pointer)return
    const d=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(e.key)
    if(d>=0){const j=L.sides(cursor.i)[d][1];if(j>=0)cursor.i=j}
    else if(e.key.toLowerCase()==='r')cursor.d=(cursor.d+1)%4
    else if(e.key===' '||e.key==='Enter'){
      const a={...cursor,x:cursor.i%18,y:Math.floor(cursor.i/18)}
      proposal=null;begin(a);if(pointer)finishStroke()
    }else return
    e.preventDefault();highlight=cursor;focus(cursor.i);render()
  }
  function resizePlan(){interrupt();pointers.clear();pinch=null;fit();render()}
  function hide(){pointers.clear();pinch=null;interrupt();if(!recovered)cache()}
  function onStorage(e){
    if(typeof key==='undefined'||e.key!==key||!e.newValue)return
    try{if(JSON.parse(e.newValue).designRevision!==baseRevision){interrupt();conflict=true;refresh()}}catch{}
  }
  const listeners={resize:resizePlan,pagehide:hide,storage:onStorage}
  for(const [name,fn] of Object.entries(listeners))window.addEventListener?.(name,fn)
  dialog.refreshDesign=()=>{if(!pointer)render()}
  dialog.onclose=()=>{
    cancelRender();hide()
    for(const [name,fn] of Object.entries(listeners))window.removeEventListener?.(name,fn)
    dialog.classList.remove('building');dialog.refreshDesign=null;dialog.onclose=null
  }
  fit();refresh()
}
