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
function bouquetLink(){
  const best=recipes()[0]
  if(!best.short)return button('Wrap '+best.title+' · '+best.price+' coins',()=>wrapMenu(best.recipe))
  return button('See bouquet recipes',orderBook)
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
function gardenRequest(){
  if(!gardenOrder)return
  const item=storyOrders(s).find(entry=>entry.id===gardenOrder.id&&entry.seen)
  if(!item){gardenOrder=null;return}
  const {recipe,paper}=gardenOrder
  if(recipe===null)return button('Resume '+storyTitle(item.id),()=>orderBook(item))
  const {title,missing,short}=recipes().find(entry=>entry.recipe===recipe)
  if(short){
    const needs=missing.map((n,k)=>n?n+' '+colors[k]:'').filter(Boolean)
    paragraph(storyTitle(item.id)+' · Still needed for '+title+' · '+needs.join(' and '),'sub')
  }
  const b=button('Resume '+storyTitle(item.id),()=>wrapMenu(recipe,paper,item))
  if(!short)b.className='primary'
}
function garden(i,message=''){
  const now=Math.max(Date.now(),s.settled)
  const timers=[]
  function countdown(label,j){
    const update=()=>{label.textContent=cuttingLabel(j)}
    timers.push(update);update()
  }
  if(i===undefined){
    openPanel('Lily garden')
    if(message)paragraph(message,'notice')
    const trio=s.garden.filter(v=>!v).length>=3&&s.seeds.every(n=>n>0)
    const count=s.garden.filter((_,j)=>canCut(s,j,now)).length
    const ready=!recipes()[0].short
    if(count)button('Take cuttings · '+count,()=>{
      if(command('CUT_ALL'))garden(undefined,count===1?'One stem in your bag.':'Added '+count+' stems to your bag.')
    }).className='primary'
    gardenRequest()
    if(ready)bouquetLink().className=count||gardenOrder?'':'primary'
    else if(s.flowers.some(Boolean))paragraph('Stems in your bag · '+colors.map((v,k)=>v+' '+s.flowers[k]).join(' · '),'sub')
    if(trio)button('Plant 3 lilies · one of each',()=>{
      if(command('PLANT_TRIO'))garden(undefined,'Tap a lily to water it. Take cuttings when ready.')
    }).className=count||ready?'':'primary'
    if(!s.garden.some(Boolean))paragraph('One of each colour makes a Lake bouquet worth 24 coins. Or tap an empty plot to choose a seed.','sub')
    let a
    plots.forEach((_,j)=>{
      if(j%3===0)a=row()
      const p=s.garden[j],st=p?stage(p,now):0
      const b=button(p?colors[p.kind]:'Plot '+(j+1),()=>garden(j),a)
      const label=document.createElement('small')
      if(p)countdown(label,j)
      else label.textContent='Empty'
      const image=surface(30,30);c=image.getContext('2d')
      if(p){oval(15,24,11,4,wood);gardenSprite(15,23,p.kind,st,!canCut(s,j,now))}
      else {oval(15,19,12,6,wood);r(12,19,7,1,milk);r(15,16,1,7,milk)}
      b.prepend(image);b.append(label);b.className='plot'
    })
    paragraph('Lilies bloom in 30 seconds. Cuttings grow back every 30 minutes. Blooms keep earning coins.','sub')
    button('All bouquet recipes',orderBook)
    button('Landscape garden',()=>plan('Garden'))
  }else{
    const p=s.garden[i]
    if(!p){
      openPanel('Plant in plot '+(i+1))
      paragraph('Choose a seed. Lilies bloom in 30 seconds.')
      if(s.readyAt[i]>now)paragraph('This plot is resting. Replanting keeps its cutting timer.','sub')
      colors.forEach((v,k)=>{
        const b=button(v+' · '+s.seeds[k]+' seeds',()=>{
          if(command('PLANT',{i,kind:k})){garden(undefined,v+' lily planted.')}
        })
        const a=surface(26,26);c=a.getContext('2d');lily(13,21,k);b.prepend(a)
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
      paragraph('Removing this lily stops its income. Its seed goes back in your bag.','sub')
      button('Remove lily & keep seed',()=>{if(command('LIFT',{i}))garden(undefined,'Seed returned to your bag.')})
    }
    button('All plots',()=>garden())
  }
  const signature=()=>s.garden.map((p,j)=>p?stage(p,Math.max(s.settled,Date.now()))+Number(canCut(s,j,Date.now())):'-').join()
  const state=signature()
  refreshPage=()=>{if(signature()!==state)garden(i);else timers.forEach(update=>update())}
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
