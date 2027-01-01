'use strict'
const papers=[['Oat','#e7c998'],['Plum','#76506b'],['Rose','#df899d']]
const customerNotes=['For the windowsill above the sink.','My sister kept the pink ribbon.',
  'We tucked one into the buttonhole.','It looked like the shore at sunset.']
function report(){
  try{
    const amount=settle(s,Date.now())
    if(amount&&!save(true))return 0
    return amount
  }catch{warn('The clock or balance needs attention.');return 0}
}
function onReturn(){
  const previous=s.discoveries.slice()
  elapsedAway=Math.max(0,Date.now()-s.settled)
  arrivalEarnings=report()
  const change=s.discoveries.findLastIndex((v,i)=>v&&!previous[i])
  if(newStoryMail())hint('New mail · Open Neighbourhood at the florist.')
  else if(change>=0)hint(['The bees found the garden.','The path is strung with little lights.','Koi are swimming by the landing.'][change])
  else if(s.thankYou==='unread')hint('Someone left a note under the ribbon.')
  else if(arrivalEarnings)hint('Fresh flowers sold at the cart.')
}
function paragraph(text,style=''){
  const p=document.createElement('p')
  p.textContent=text;p.className=style;panel.append(p)
  return p
}
function mapMenu(){
  openPanel('Around the clearing')
  const image=surface(276,186)
  image.className='map-art'
  const ctx=image.getContext('2d')
  ctx.drawImage(landscape,0,0,276,186)
  c=ctx
  icon('Florist',162,140)
  const x=s.inside?191:Math.round(s.x*.3),y=s.inside?72:Math.round(s.y*.3)
  oval(x,y,5,5,milk);oval(x,y,3,3,ribbonRed)
  panel.append(image)
  const grid=document.createElement('div');grid.className='map';panel.append(grid)
  for(const [type,title] of [['Garden','Lily garden'],['Cottage',s.inside?'Leave cottage':'Cottage'],['Lake','Moonlit lake'],['Cart','Flower cart'],['Cat',s.name||'Meet the cat'],['Mail',s.read.includes(false)||s.thankYou==='unread'||newStoryMail()?'Mail · New':'Mailbox']]){
    const b=button(title,()=>visit(type),grid)
    if(type==='Lake'){
      const a=surface(28,28);c=a.getContext('2d')
      oval(14,15,12,7,'#467c80');oval(16,15,6,3,'#91b77b');oval(16,12,3,2,'#df899d')
      b.prepend(a)
    }else b.prepend(thumbnail(type==='Cart'?'Florist':type,28))
  }
  paragraph('Choose a place to walk there. Tap another path to turn back.','sub')
}
function recipes(){
  return orders.map(([title,need,price],recipe)=>{
    const missing=need.map((n,k)=>Math.max(0,n-s.flowers[k]))
    return {title,need,price,recipe,missing,short:missing.reduce((a,b)=>a+b,0)}
  }).sort((a,b)=>a.short-b.short||b.price-a.price)
}
function bouquetLink(parent=panel){
  const best=recipes()[0]
  if(!best.short)return button('Wrap '+best.title+' · '+best.price+' coins',()=>wrapMenu(best.recipe),parent)
  return button('See bouquet recipes',orderBook,parent)
}
function shop(message=''){
  if(writer&&!locked)report()
  openPanel(tiers[s.tier],'<div class="ledger"></div>')
  if(message)paragraph(message,'notice')
  if(arrivalEarnings){
    const minutes=Math.floor(elapsedAway/60000)
    paragraph('The cart earned '+arrivalEarnings+' coins while you were away'+(minutes?' ('+Math.floor(minutes/60)+'h '+minutes%60+'m)':'')+'.')
  }
  paragraph('Every blooming lily earns a little more, even while you’re away. The flowers stay planted.')
  const ready=s.garden.filter((_,i)=>canCut(s,i,Date.now())).length
  if(!recipes()[0].short)bouquetLink().className='primary'
  else if(ready)button('Collect fresh stems',()=>visit('Garden')).className='primary'
  else button(s.garden.every(p=>!p)?'Grow your first bouquet':'Tend your lilies',()=>visit('Garden')).className='primary'
  storyButton()
  button('All bouquet recipes',orderBook)
  const tools=row()
  if(!recipes()[0].short)button('Visit garden',()=>visit('Garden'),tools)
  button('Walk to cart',()=>visit('Cart'),tools)
  if(s.tier<2){
    const tier=s.tier,cost=upgrades[tier]
    const b=button(tiers[tier+1]+' · '+[1.5,2][tier]+'× base rate · '+cost+' coins',()=>{
      if(s.tier===tier&&command('UPGRADE'))shop('The new stall is open.')
    })
    b.id='upgrade'
  }
  button('Design my house',()=>plan())
  refreshLedger()
  refreshPage=()=>{
    if(ready!==s.garden.filter((_,i)=>canCut(s,i,Date.now())).length)shop(message)
  }
}
function refreshLedger(){
  const el=$('.ledger')
  if(el)el.textContent=s.coins+' coins  ·  +'+rate(s,Date.now())+' per hour'
  const b=$('#upgrade')
  if(b)b.disabled=s.coins<upgrades[s.tier]
}
function orderBook(request=null){
  openPanel(request?storyTitle(request.id):'Bouquet bench','<div class="ledger"></div>')
  refreshLedger()
  paragraph('Your stems · '+colors.map((v,i)=>v+' '+s.flowers[i]).join(' · '))
  recipes().forEach(({title,need,price,recipe:i,short,missing})=>{
    const b=button(title+' · '+price+' coins',()=>wrapMenu(i,undefined,request))
    const details=document.createElement('small')
    details.textContent=(short?'Need ':'Ready · ')+(short?missing:need).map((n,j)=>n?n+' '+colors[j]:'').filter(Boolean).join(' + ')
    b.append(details)
    b.className='order'
  })
  button('Visit garden',()=>{
    gardenOrder=request?{id:request.id,recipe:null}:null
    visit('Garden')
  })
  if(request)button('Back to request',()=>requestLetter(request))
  else button('Back to shop',()=>shop())
}
function wrapMenu(recipe,paper=s.lastWrap?.paper??0,request=null){
  const [title,need,price]=orders[recipe]
  openPanel(title)
  if(request)paragraph('For '+storyTitle(request.id),'notice')
  const art=surface(144,72)
  art.className='bouquet'
  c=art.getContext('2d')
  r(0,0,144,72,'#e3ebd6')
  oval(72,62,25,3,'#b8c89d')
  const missing=[]
  const stems=need.flatMap((n,k)=>Array.from({length:n},(_,j)=>({k,have:s.flowers[k]>j})))
  stems.forEach(({k,have},i)=>{
    const x=72+(i-(stems.length-1)/2)*17,y=21+Math.abs(x-72)*.4
    line(x,y,72,52,have?'#436c48':'#a39985',2)
    if(have)lily(x,y+14,k,15)
    else {oval(x,y,8,8,'#9c9280');oval(x,y,7,7,'#e3ebd6')}
  })
  for(let i=0;i<30;i++)r(48+i*.6,32+i,48-i*1.2,1,papers[paper][1])
  line(49,33,78,60,'#fff6e88a')
  r(57,47,30,3,ribbonRed);bow(72,48)
  if(s.bond>=18)kitten(117,56,s.coat,'play',0,s.bond,s.collar)
  panel.append(art)
  paragraph('Choose wrapping paper','sub')
  const options=row()
  papers.forEach(([label],i)=>{
    const b=button(label,()=>wrapMenu(recipe,i,request),options)
    b.setAttribute('aria-pressed',i===paper?'true':'false')
    if(i===paper)b.classList.add('active')
  })
  need.forEach((n,i)=>{if(s.flowers[i]<n)missing.push((n-s.flowers[i])+' '+colors[i])})
  if(missing.length){
    paragraph('Still needed · '+missing.join(' and '))
    button('Visit garden',()=>{
      gardenOrder=request?{id:request.id,recipe,paper}:null
      visit('Garden')
    }).className='primary'
  }else{
    if(!request)paragraph('“'+customerNotes[recipe]+'”','letter')
    const payment=price+(request?.bonus??0)
    const b=button((request?'Deliver for ':'Wrap & sell for ')+payment+' coins',()=>{
      b.disabled=true
      const prior=storyOrders(s).map(item=>item.id)
      if(request){
        if(!command('DELIVER',{id:request.id,recipe,paper}))return
        return delivered(request,payment)
      }
      if(!command('WRAP',{recipe,paper}))return
      pose='wrap';poseUntil=last+3
      if(s.bond>=18){cat.act='play';cat.until=last+3}
      const unlocked=storyOrders(s).some(item=>!prior.includes(item.id))
      finish(title+' sold · +'+price+' coins'+(unlocked?' · New request at the florist!':s.thankYou==='unread'?' · A note arrived!':''))
    })
    b.className='primary'
  }
  if(request){
    if(request.recipe===null)button('Other bouquets',()=>orderBook(request))
    button('Back to request',()=>requestLetter(request))
  }else{
    for(const item of storyOrders(s)){
      if(item.recipe===null||item.recipe===recipe)button('For '+storyTitle(item.id),()=>requestLetter(item))
    }
    button('All bouquets',orderBook)
  }
}
function cuttingTime(i){
  const p=s.garden[i]
  return Math.max(p.time+30000-p.boost,s.readyAt[i])
}
function cuttingLabel(i){
  const left=Math.ceil((cuttingTime(i)-Math.max(Date.now(),s.settled))/1000)
  return left<=0?'Ready':left<60?left+'s':Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
}
// Keep a shortcut back to the chosen order while the player gathers stems.
let gardenOrder=null
function gardenRequest(parent=panel){
  const request=gardenOrder||storyOrders(s).find(entry=>entry.seen)
  if(!request)return
  const item=storyOrders(s).find(entry=>entry.id===request.id&&entry.seen)
  if(!item){gardenOrder=null;return}
  const {recipe,paper}=request
  if(recipe===null)return button('Resume '+storyTitle(item.id),()=>orderBook(item),parent)
  const {title,missing,short}=recipes().find(entry=>entry.recipe===recipe)
  if(short){
    const needs=missing.map((n,k)=>n?n+' '+colors[k]:'').filter(Boolean)
    const note=storyTitle(item.id)+' · Still needed for '+title+' · '+needs.join(' and ')
    const b=button('Resume '+storyTitle(item.id),()=>wrapMenu(recipe,paper,item),parent)
    b.title=note
    b.setAttribute('aria-label','Resume '+storyTitle(item.id)+'. '+note)
    return
  }
  const b=button('Resume '+storyTitle(item.id),()=>wrapMenu(recipe,paper,item),parent)
  if(!short)b.className='primary'
}
function garden(i,message=''){
  const now=Math.max(Date.now(),s.settled)
  const timers=[]
  let updateSummary=()=>{}
  let updateSelectionState=()=>{}
  let selectedPlot=null
  function countdown(label,j){
    const update=()=>{
      if(canCut(s,j,Date.now())){label.textContent='Ready';label.className='plot-status ready'}
      else{
        const seconds=Math.max(0,Math.ceil((cuttingTime(j)-Math.max(Date.now(),s.settled))/1000))
        label.textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')
        label.className='plot-status countdown'
      }
      const card=label.closest?.('.plot-card')
      if(card){
        card.setAttribute('aria-label',`Plot ${j+1}: ${s.garden[j]?colors[s.garden[j].kind]+', '+label.textContent:'Empty, plant a seed'}`)
        const plot=s.garden[j],image=card.querySelector('canvas')
        if(plot&&image){
          const frame=stage(plot,Math.max(s.settled,Date.now()))+':'+Number(canCut(s,j,Date.now()))
          if(image.dataset.frame!==frame){
            const ctx=image.getContext('2d');ctx.clearRect(0,0,image.width,image.height);c=ctx
            oval(24,40,14,3,'#927655');gardenSprite(24,38,plot.kind,stage(plot,Math.max(s.settled,Date.now())),!canCut(s,j,Date.now()))
            image.dataset.frame=frame
          }
        }
      }
      updateSelectionState()
    }
    timers.push(update);update()
  }
  if(i===undefined){
    openPanel('Lily garden')
    const layout=document.createElement('div');layout.className='garden-layout'
    const controls=document.createElement('section');controls.className='garden-controls';controls.setAttribute('aria-label','Garden controls')
    const plotsPanel=document.createElement('section');plotsPanel.className='garden-plots';plotsPanel.setAttribute('aria-label','Plots')
    const header=document.createElement('div');header.className='garden-panel-header'
    header.append($('#heading'),$('#close'));controls.append(header)
    panel.append(layout);layout.append(controls,plotsPanel)
    if(message){const notice=document.createElement('p');notice.className='notice';notice.textContent=message;controls.append(notice)}
    const trio=s.garden.filter(v=>!v).length>=3&&s.seeds.every(n=>n>0)
    const count=s.garden.filter((_,j)=>canCut(s,j,now)).length
    const actionRow=document.createElement('div');actionRow.className='garden-action-row';controls.append(actionRow)
    const quest=button('Plant 3 lilies · one of each',()=>{
      if(trio&&command('PLANT_TRIO'))garden(undefined,'Tap a lily to water it. Take cuttings when ready.')
    },actionRow)
    quest.className='garden-quest';quest.disabled=!trio;quest.prepend(thumbnail('Garden',18))
    const take=button('✂ Take cuttings · '+count,()=>{
      const available=s.garden.filter((_,j)=>canCut(s,j,Date.now())).length
      if(available&&command('CUT_ALL'))garden(undefined,available===1?'One stem in your bag.':'Added '+available+' stems to your bag.')
    },actionRow)
    take.className='garden-cuttings primary';take.disabled=count===0
    const context=document.createElement('div');context.className='garden-context';controls.append(context)
    let contextState=null
    function refreshContext(){
      const request=gardenOrder||storyOrders(s).find(entry=>entry.seen)
      const canWrap=!recipes()[0].short
      const key=[request?.id||'',request?.recipe??'',canWrap].join('|')
      if(key===contextState)return
      contextState=key;context.replaceChildren()
      gardenRequest(context)
      if(canWrap){const wrap=bouquetLink(context);wrap.className='garden-wrap'}
      context.hidden=!context.childElementCount
    }
    updateSummary=()=>{
      const canPlantTrio=s.garden.filter(v=>!v).length>=3&&s.seeds.every(n=>n>0)
      quest.disabled=!canPlantTrio
      const readyCount=s.garden.filter((_,j)=>canCut(s,j,Date.now())).length
      take.textContent='✂ Take cuttings · '+readyCount;take.disabled=readyCount===0
      planted.textContent=s.garden.filter(Boolean).length+'/6 planted'
      refreshContext()
    }
    refreshContext()
    const bag=document.createElement('div');bag.className='garden-bag';controls.append(bag)
    const bagTitle=document.createElement('strong');bagTitle.textContent='Bag:';bag.append(bagTitle)
    colors.forEach((name,k)=>{
      const item=document.createElement('span');item.className='bag-item'
      const flower=surface(18,18);c=flower.getContext('2d');c.imageSmoothingEnabled=false;c.scale(1.25,1.25);lilyHead(7,9,k)
      item.append(flower,document.createTextNode(name+' '+s.flowers[k]));bag.append(item)
    })
    const plotHeader=document.createElement('div');plotHeader.className='plots-header'
    const plotTitle=document.createElement('h3');plotTitle.textContent='Plots'
    const planted=document.createElement('span');planted.className='planted-count'
    planted.textContent=s.garden.filter(Boolean).length+'/6 planted'
    plotHeader.append(plotTitle,planted);plotsPanel.append(plotHeader)
    const grid=document.createElement('div');grid.className='garden-grid';plotsPanel.append(grid)
    plots.forEach((_,j)=>{
      const p=s.garden[j],st=p?stage(p,now):0
      const b=button('',()=>{
        selectedPlot=selectedPlot===j?null:j
        grid.querySelectorAll('.plot-card').forEach((card,k)=>{
          const active=k===selectedPlot
          card.classList.toggle('selected',active);card.setAttribute('aria-pressed',String(active))
        })
        renderSelection()
      },grid);b.className='plot plot-card'+(p?' planted':' empty')
      const index=document.createElement('span');index.className='plot-index';index.textContent='#'+(j+1)
      const image=surface(48,44);c=image.getContext('2d');c.imageSmoothingEnabled=false
      if(p){oval(24,40,14,3,'#927655');gardenSprite(24,38,p.kind,st,!canCut(s,j,now));image.dataset.frame=st+':'+Number(canCut(s,j,now))}
      else{
        oval(24,38,13,3,'#e6dfd2')
        line(24,35,24,25,'#879775',2)
        oval(20,29,4,2,'#a0ad88');oval(28,26,4,2,'#a0ad88')
        r(23,23,2,2,'#d6bd85')
      }
      image.setAttribute('aria-hidden','true')
      const variety=document.createElement('strong');variety.className='plot-variety';variety.textContent=p?colors[p.kind]:'Empty'
      const status=document.createElement('small')
      if(p)countdown(status,j)
      else{status.textContent='+ Plant';status.className='plot-status plant'}
      b.append(index,image,variety,status)
      b.setAttribute('aria-pressed','false')
      b.setAttribute('aria-label',`Plot ${j+1}: ${p?colors[p.kind]+', '+status.textContent:'Empty, plant a seed'}`)
    })
    const selection=document.createElement('div');selection.className='garden-selection';plotsPanel.append(selection)
    function renderSelection(){
      selection.replaceChildren()
      if(selectedPlot===null){selection.hidden=true;return}
      selection.hidden=false
      const plot=s.garden[selectedPlot]
      if(!plot){
        selection.classList.add('seed-selection')
        const label=document.createElement('strong');label.textContent='Plant plot '+(selectedPlot+1);selection.append(label)
        colors.forEach((name,k)=>{
          const choose=button(name+' · '+s.seeds[k],()=>{
            if(command('PLANT',{i:selectedPlot,kind:k}))garden(undefined,name+' lily planted.')
          },selection)
          choose.className='inline-seed';choose.disabled=!s.seeds[k]
          const flower=surface(18,18);c=flower.getContext('2d');c.imageSmoothingEnabled=false;c.scale(1.25,1.25);lilyHead(7,9,k);choose.prepend(flower)
        })
      }else{
        selection.classList.remove('seed-selection')
        const label=document.createElement('strong');label.textContent=colors[plot.kind]+' · Plot '+(selectedPlot+1);selection.append(label)
        const care=button('Care',()=>{
          if(stage(plot,Math.max(s.settled,Date.now()))<3&&!plot.boost&&command('WATER',{i:selectedPlot}))garden(undefined,'Watered. The lily will bloom sooner.')
        },selection)
        care.className='inline-care';care.disabled=stage(plot,Math.max(s.settled,Date.now()))>=3||!!plot.boost
        const cut=button('Take cutting',()=>{
          if(canCut(s,selectedPlot,Date.now())&&command('CUT',{i:selectedPlot}))garden(undefined,'Added one stem to your bag.')
        },selection)
        cut.className='inline-cut';cut.disabled=!canCut(s,selectedPlot,Date.now())
        button('Remove',()=>{if(command('LIFT',{i:selectedPlot}))garden(undefined,'Seed returned to your bag.')},selection).className='inline-remove'
      }
    }
    updateSelectionState=()=>{
      if(selectedPlot===null)return
      const plot=s.garden[selectedPlot]
      const cut=selection.querySelector('.inline-cut')
      const care=selection.querySelector('.inline-care')
      if(cut)cut.disabled=!plot||!canCut(s,selectedPlot,Date.now())
      if(care)care.disabled=!plot||stage(plot,Math.max(s.settled,Date.now()))>=3||!!plot.boost
    }
    const rules=document.createElement('div');rules.className='garden-rules'
    const bloom=surface(16,16);c=bloom.getContext('2d');c.imageSmoothingEnabled=false;c.scale(1.15,1.15);lilyHead(7,9,1)
    const clock=surface(16,16);c=clock.getContext('2d');c.imageSmoothingEnabled=false
    oval(8,8,6,6,'#6a8055');oval(8,8,4,4,'#f6f1e7');line(8,8,8,4,'#526a4c',1);line(8,8,11,9,'#526a4c',1)
    const bloomRule=document.createElement('span');bloomRule.className='garden-rule-bloom';bloomRule.textContent='Bloom in 30s · Earn coins'
    const cuttingRule=document.createElement('span');cuttingRule.className='garden-rule-cuttings';cuttingRule.textContent='Cuttings regrow in 30m'
    rules.append(bloom,bloomRule,clock,cuttingRule)
    controls.append(rules)
    const footer=document.createElement('div');footer.className='garden-footer';controls.append(footer)
    const recipesButton=button('All Recipes',orderBook,footer)
    const book=surface(20,20);c=book.getContext('2d');c.imageSmoothingEnabled=false
    box(2,3,7,13,'#e4c795','#8a725b');box(11,3,7,13,'#fffaf0','#8a725b');r(9,4,2,12,'#8a725b');r(4,6,3,1,'#a4937c');r(12,6,4,1,'#a4937c')
    recipesButton.prepend(book)
    const landscapeButton=button('Landscape',()=>plan('Garden'),footer)
    const leaf=surface(20,20);c=leaf.getContext('2d');c.imageSmoothingEnabled=false
    line(6,15,14,5,'#526c4d',2);oval(8,10,4,2,'#83a174');oval(13,7,4,2,'#9aaf83');r(5,14,2,2,'#526c4d')
    landscapeButton.prepend(leaf)
  }else{
    const p=s.garden[i]
    if(!p){
      openPanel('Plant in plot '+(i+1))
      paragraph('Choose a seed · Bloom in 30s.')
      if(s.readyAt[i]>now)paragraph('This plot is resting. Replanting keeps its cutting timer.','sub')
      colors.forEach((v,k)=>{
        const b=button(v+' · '+s.seeds[k]+' seeds',()=>{
          if(command('PLANT',{i,kind:k})){garden(undefined,v+' lily planted.')}
        })
        const a=surface(40,30);c=a.getContext('2d');c.imageSmoothingEnabled=false;c.scale(2,2);lilyHead(10,9,k);b.prepend(a)
        b.className='seed-choice'
        b.disabled=!s.seeds[k]
      })
    }else{
      const a=stage(p,now)
      openPanel(colors[p.kind]+' lily')
      paragraph('Plot '+(i+1)+' · '+['Planted','Sprout','Budding','In bloom'][a])
      if(!canCut(s,i,now)){
        const line=paragraph('Next cutting in ')
        const timer=document.createElement('strong');line.append(timer);countdown(timer,i)
      }
      if(a<3&&!p.boost)button('Water · bloom 10s sooner',()=>{if(command('WATER',{i}))garden(undefined,'Watered. The lily will bloom sooner.')}).className='primary'
      if(a===3){
        if(canCut(s,i,now))button('Take a cutting',()=>{if(command('CUT',{i}))garden(undefined,'Added one stem to your bag.')}).className='primary'
        else paragraph('A fresh cutting will grow here. This bloom keeps earning in the meantime.')
      }
      paragraph('Remove it to stop income and return its seed.','sub')
      button('Remove lily & keep seed',()=>{if(command('LIFT',{i}))garden(undefined,'Seed returned to your bag.')})
    }
    const back=button('All plots',()=>garden())
    if(!p)back.className='seed-choice all-plots'
  }
  refreshPage=()=>{timers.forEach(update=>update());updateSummary()}
}
function bag(){
  openPanel('Garden bag')
  storyButton()
  colors.forEach((v,i)=>paragraph(v+' · '+s.seeds[i]+' seeds · '+s.flowers[i]+' stems'))
  paragraph('Lifetime earnings · '+s.earned+' coins')
  const names=['Garden bees','String lights','Lake koi']
  paragraph(milestones.map((target,i)=>names[i]+(s.discoveries[i]?' ✓':' · '+(target-s.earned)+' coins to go')).join('\n'),'progress')
  const samples=s.pressed.flatMap((found,i)=>found?[orders[i][0]]:[])
  paragraph('Bouquet collection · '+samples.length+' of '+orders.length)
  paragraph(samples.length?'Pressed petals · '+samples.join(', '):'A pressed petal from each new bouquet will go here.','notice')
  button('Wrap a bouquet',orderBook)
  button('Visit garden',()=>visit('Garden'))
}

// Requests never reserve stems. Only the final delivery spends them.
const neighbourhood={
  picnic:{
    title:'Lakeside picnic',from:'June',
    ask:'My sister and I used to count the little boats from the end of the jetty. She’s coming home on the morning ferry. Will you pick some flowers for our picnic?',
    thanks:'She knew where to find me as soon as she saw the flowers. I made you a vase in my pottery class. The glaze came out just like your paper.',
    reward:'A ceramic vase for your cottage',
    gift:'Your bouquet now sits in a vase on each table. Add tables in Build → Decor.'
  },
  market:{
    title:'Evening market',from:'Sol',
    ask:'I’ve hung the last lantern over the bread stall. Could you bring a bouquet for the little table where we count the change?',
    thanks:'We sold every loaf. Someone asked for the flowers too, but I took those home. I saved three shades of glass for your lanterns.',
    reward:'Three lantern colours for the clearing',
    gift:'Choose a glass colour. You can change it here whenever you like.'
  },
  garden:{
    title:'The seed swap',from:'Fern',
    ask:'We’re trading seeds by the potting shed. Could you bring flowers to mark the table where the children can fill their own envelopes?',
    thanks:'The smallest gardener took home one seed of everything. She left me a very careful drawing of your flowers.'
  },
  shop:{
    title:'The corner bakery',from:'Sol',
    ask:'I’m putting a little stool by the window for people waiting on the first batch of buns. Could you brighten the sill?',
    thanks:'There were three of us on that one stool this morning. We watched a bee work its way around your flowers.'
  },
  home:{
    title:'A new doorstep',from:'June',
    ask:'The cottage across the lane has new neighbours. I’ve baked a pie and found a basket. Would you tuck in a few flowers?',
    thanks:'They invited me in for pie. Your flowers were the very first thing they unpacked a jar for.'
  }
}
const storyKind=id=>id.split('.')[0]
// Each neighbour's later letters follow up on earlier deliveries.
const laterLetters=[
  {
    title:'The first sprout',
    ask:'Remember the little girl with a pocket full of seeds? One has sprouted in an eggshell. She wants a grown flower beside it so she can draw them both.',
    thanks:'She drew a ladder from the sprout to the lily. She said the sprout might need a little help getting that tall.'
  },
  {
    title:'Room for two',
    ask:'I found another stool at the market. The paint is still drying. Could you bring something pink to set between the two seats?',
    thanks:'Two strangers sat down and got talking about your lilies. When I closed up, they were still outside comparing pictures of their gardens.'
  },
  {
    title:'Pie for the lane',
    ask:'The new neighbours are bringing my pie dish back. They filled it with plums. Would you pick something pale for the supper table?',
    thanks:'We set the table out in the lane and kept adding chairs. Someone brought a fiddle. You might have heard us from the lake.'
  },
  {
    title:'A little exhibition',
    ask:'We’ve pinned a whole season of garden drawings to the shed. There’s a picture of your lilies right by the door. Could we put the real ones underneath?',
    thanks:'We sold the very first drawing for two buttons and a peach. The artist went straight to the lake to paint the boats.'
  },
  {
    title:'Breakfast by the water',
    ask:'The two regulars by the window have planned a breakfast on the jetty. I’m packing their usual buns. Can you bring their usual flowers?',
    thanks:'They sent back a painting of the bakery seen from the jetty. Two little pink dots in the window. I think those are your flowers.'
  },
  {
    title:'A place for you',
    ask:'We’re putting the long table back out in the lane. Everyone has brought a dish. Will you bring a last bunch of ivory lilies?',
    thanks:'The baker brought extra stools, Fern hung the drawings, and the little painter made place cards. Yours says “the one who grew everything”.'
  }
]
function storyFor(id){
  const [kind,number]=id.split('.')
  const chapter=Number(number)%postcardCount
  return chapter>=3?{...neighbourhood[kind],...laterLetters[chapter-3]}:neighbourhood[kind]
}
const storyTitle=id=>storyFor(id).title
function postcardAlbum(index=0){
  const album=s.stories.album
  const {id,recipe}=commission(index)
  const story=storyFor(id)
  openPanel('Postcards · '+(index+1)+' of '+album.length)
  panel.append(storyCard(id,recipe,album[index]))
  paragraph(story.title+' · '+story.from,'sub')
  paragraph(story.thanks,'letter')
  const nav=row()
  button('Previous',()=>postcardAlbum(index-1),nav).disabled=index===0
  button('Next',()=>postcardAlbum(index+1),nav).disabled=index+1===album.length
  button('Neighbourhood',storyBook)
}
const storyReplies=()=>[s.stories.picnic,s.stories.market,s.stories.latest].filter(Boolean)
function newStoryMail(){
  return storyReplies().some(item=>!item.read)||storyOrders(s).some(item=>!item.seen)
}
function storyMail(){
  for(const item of storyOrders(s))button(storyTitle(item.id)+(item.seen?'':' · New'),()=>requestLetter(item))
  for(const reply of storyReplies())button('From '+neighbourhood[storyKind(reply.id)].from+' · '+storyTitle(reply.id)+(reply.read?'':' · New'),()=>replyLetter(reply))
}
function storyButton(){
  const b=button('Neighbourhood',storyBook)
  if(newStoryMail()){
    const tag=document.createElement('small')
    b.setAttribute('aria-description','New mail')
    tag.setAttribute('aria-hidden','true');tag.textContent='New mail';tag.className='mail-tag';b.append(tag)
  }
}
function storyBook(){
  openPanel('Neighbourhood')
  const requests=storyOrders(s)
  paragraph('Orders wait for you. Come back whenever you like.','sub')
  for(const item of requests){
    const b=button(storyTitle(item.id),()=>requestLetter(item))
    const note=document.createElement('small')
    note.setAttribute('aria-hidden','true')
    note.textContent=item.recipe===null?neighbourhood[item.id].reward:orders[item.recipe][0]+' · '+(orders[item.recipe][2]+item.bonus)+' coins'
    b.setAttribute('aria-description',note.textContent)
    b.className='order'
    b.append(note)
  }
  if(!s.pressed.every(Boolean)){
    const missing=orders.filter((_,i)=>!s.pressed[i]).map(order=>order[0])
    paragraph('Lakeside picnic · Sell one of each bouquet. Still to press — '+missing.join(', ')+'.','notice')
    button('See bouquet recipes',orderBook)
  }
  if(!s.discoveries[1])paragraph('Evening market · Earn '+(milestones[1]-s.earned)+' more coins to light the path.','sub')
  if(!s.discoveries[2])paragraph('Neighbourhood orders begin when the koi arrive at '+milestones[2]+' lifetime coins.','sub')
  else{
    const count=s.stories.album.length
    paragraph('Neighbourhood orders filled · '+s.stories.completed,'sub')
    if(count)button('Postcards · '+count+' of '+postcardCount,()=>postcardAlbum(count-1))
    if(count===postcardCount)paragraph('Your album is full. Revisit favourite requests for the same tips.','sub')
    else paragraph('Each new delivery adds a postcard to your album.','sub')
  }
  for(const reply of storyReplies()){
    const label=reply.id==='market'?'Change lantern glass':reply.id==='picnic'?'Picnic vase':'Latest thank-you'
    button(label+(reply.read?'':' · New'),()=>replyLetter(reply))
  }
  button('Back to florist',()=>shop())
}
function requestLetter(item){
  if(!item.seen){
    if(!command('SEE_REQUEST',{id:item.id}))return
    item=storyOrders(s).find(entry=>entry.id===item.id)
  }
  const kind=storyKind(item.id),story=storyFor(item.id)
  openPanel(story.title)
  panel.append(storyCard(kind,item.recipe??3))
  paragraph(story.ask+'\n\n— '+story.from,'letter')
  const specific=item.recipe!==null
  if(specific){
    const [name,,price]=orders[item.recipe]
    paragraph(name+' · '+price+' coins + '+item.bonus+' tip','notice')
  }else paragraph('Send any bouquet for its usual price. Your gift will be '+story.reward.toLowerCase()+'.','notice')
  button(specific?'Wrap '+orders[item.recipe][0]:'Choose a bouquet',()=>{
    if(specific)wrapMenu(item.recipe,undefined,item)
    else orderBook(item)
  }).className='primary'
  button('All requests',storyBook)
}
function replyLetter(reply){
  if(!reply.read&&!command('READ_STORY',{id:reply.id}))return
  const kind=storyKind(reply.id),story=storyFor(reply.id)
  openPanel('From '+story.from)
  panel.append(storyCard(kind,reply.recipe,reply.paper))
  const shades=['Crimson','Blush','Ivory','Crimson, blush and ivory']
  paragraph(shades[reply.recipe]+' lilies · '+papers[reply.paper][0]+' paper','sub')
  paragraph(story.thanks+'\n\n— '+story.from,'letter')
  if(story.gift)paragraph(story.gift,'notice')
  if(kind==='market'){
    const choices=row(),finishes=['Amber','Rose','Mist']
    finishes.forEach((name,finish)=>{
      const b=button(name,()=>{
        if(finish===s.stories.lantern||!command('LANTERN',{finish}))return
        replyLetter(s.stories.market)
      },choices)
      b.setAttribute('aria-pressed',String(finish===s.stories.lantern))
      if(finish===s.stories.lantern)b.classList.add('active')
    })
  }
  if(kind==='picnic')button('Decorate my cottage',()=>plan('Decor'))
  button('Neighbourhood',storyBook)
  button('Back to mailbox',mail)
}
function delivered(item,coins){
  gardenOrder=null
  const reply=storyReplies().find(entry=>entry.id===item.id)
  openPanel('Flowers delivered')
  panel.append(storyCard(storyKind(item.id),reply.recipe,reply.paper))
  paragraph(storyTitle(item.id)+' · +'+coins+' coins','notice')
  paragraph('A reply just arrived at your mailbox.')
  button('Read reply',()=>replyLetter(reply)).className='primary'
  button('Neighbourhood',storyBook)
}
