'use strict'
// Rates use half coins per hour to preserve partial earnings exactly.
const unit = 7200000
const tiers = ['Flower cart','Market stall','Bloom boutique']
const upgrades = [120,480]
const orders = [
  ['Ruby posy',[2,0,0],12],['Blush posy',[0,2,0],12],
  ['Wedding posy',[0,0,2],12],['Lake bouquet',[1,1,1],24]
]
const extras = ['Bookshelf','Sofa','Hearth','Bouquet','Vanity','Piano']
const roomNames = ['Cottage','Bedroom','Kitchen','Studio','Library','Sunroom','Lounge','Parlour','Workshop']
const emptyRoom = (kind=0,items=Array(6).fill(null)) => ({kind,items,wall:0,floor:0,rug:0})
const roomPrice = 90
const entry = 7
const paintNames = {
  roof:['Cherry','Moss','Slate','Plum'],
  siding:['Honey','Cream','Sage','Rose'],
  door:['Teal','Berry','Oak','Lilac'],
  wall:['Wine','Forest','Ocean','Clay'],
  floor:['Oak','Walnut','Ash','Birch'],
  rug:['Rose','Sage','Blue','None']
}
function newLife(items,now){
  const rooms=Array(9).fill(null)
  rooms[entry]=emptyRoom(0,items)
  return {coins:60,earned:0,credit:0,settled:now,tier:0,rooms,current:entry,
    exterior:{roof:0,siding:0,door:0},owned:extras.map(()=>false)}
}
function neighbors(i){
  return [i-3,i%3===2?-1:i+1,i+3,i%3===0?-1:i-1].map(j=>j<0||j>8?-1:j)
}
function connected(rooms){
  if(!rooms[entry])return false
  const seen=new Set([entry])
  for(const id of seen)for(const j of neighbors(id))if(rooms[j])seen.add(j)
  return rooms.every((v,i)=>v===null||seen.has(i))
}
function validLife(s,count,list){
  const style=v=>count(v)&&v<4
  const room=v=>v===null||v&&count(v.kind)&&v.kind<roomNames.length&&
    [v.wall,v.floor,v.rug].every(style)&&list(v.items,6,i=>i===null||
      count(i)&&(i<5||s.owned[i-5]===true))&&
    new Set(v.items.filter(i=>i!==null)).size===v.items.filter(i=>i!==null).length
  return count(s.coins)&&count(s.earned)&&count(s.credit)&&s.credit<(s.version===4?unit:300000)&&
    Number.isSafeInteger(s.settled)&&s.settled>=0&&s.settled<9e15&&count(s.tier)&&s.tier<3&&
    !!s.exterior&&[s.exterior.roof,s.exterior.siding,s.exterior.door].every(style)&&
    list(s.owned,extras.length,b=>typeof b==='boolean')&&list(s.rooms,9,room)&&
    connected(s.rooms)&&count(s.current)&&!!s.rooms[s.current]
}
const milestones=[75,300,900]
function rate(s,now){
  const end=Math.max(now,s.settled)
  const blooming=s.garden.filter(p=>p&&end>=p.time+30000-p.boost).length
  return (1+2*blooming)*(2+s.tier)/2
}
function earn(s,n){
  if(!Number.isSafeInteger(n)||n<0||s.earned+n>=1e12||s.coins+n>=1e12)
    throw new RangeError('Unsupported balance')
  s.coins+=n
  s.earned+=n
  if(s.version===4)s.discoveries=milestones.map(t=>s.earned>=t)
}
// V3 is settled only on a migration copy. Convert its remainder after this call.
function settle(s,now){
  if(!Number.isSafeInteger(now)||now<0||now>=9e15)throw new RangeError('Unsupported clock')
  if(now<=s.settled)return 0
  const old=s.version===3
  const denominator=old?300000n:7200000n
  let ticks=BigInt(now-s.settled)
  for(const p of s.garden)if(p){
    const since=Math.max(s.settled,p.time+30000-p.boost)
    ticks+=(old?5n:2n)*BigInt(Math.max(0,now-since))
  }
  const total=BigInt(s.credit)+ticks*BigInt(s.tier+(old?1:2))
  const earned=Number(total/denominator)
  earn(s,earned)
  s.credit=Number(total%denominator)
  s.settled=now
  return earned
}
function sell(s,recipe,paper=0){
  if(!Number.isInteger(recipe)||!orders[recipe]||![0,1,2].includes(paper))return false
  const [,need,price]=orders[recipe]
  if(need.some((n,i)=>s.flowers[i]<n))return false
  earn(s,price)
  s.flowers=s.flowers.map((n,i)=>n-need[i])
  s.pressed[recipe]=true
  s.lastWrap={recipe,paper}
  if(s.thankYou==='absent')s.thankYou='unread'
  return true
}
function upgrade(s,now){
  const cost=upgrades[s.tier]
  if(!cost)return false
  const next={...s}
  settle(next,now)
  if(next.coins<cost)return false
  next.coins-=cost
  next.tier++
  Object.assign(s,next)
  return true
}
function unlock(s,i){
  if(!Number.isInteger(i)||s.owned[i]!==false||s.coins<30)return false
  s.owned[i]=true
  s.coins-=30
  return true
}
function buildRoom(s,id,kind){
  if(!Number.isInteger(id)||s.rooms[id]!==null||s.coins<roomPrice||
    !Number.isInteger(kind)||!roomNames[kind]||!neighbors(id).some(i=>s.rooms[i]))return false
  s.coins-=roomPrice
  s.rooms[id]=emptyRoom(kind)
  return true
}
function removeRoom(s,id){
  if(id===entry||!Number.isInteger(id)||!s.rooms[id])return false
  const rooms=s.rooms.slice()
  rooms[id]=null
  if(!connected(rooms))return false
  s.rooms=rooms
  if(s.current===id)s.current=entry
  s.coins+=roomPrice
  return true
}
function swapRooms(s,from,to){
  if(!Number.isInteger(from)||!Number.isInteger(to)||!s.rooms[from]||
     to<0||to>=9||from===to)return false
  const rooms=s.rooms.slice()
  rooms[from]=s.rooms[to]
  rooms[to]=s.rooms[from]
  if(!connected(rooms))return false
  s.rooms=rooms
  if(s.current===from)s.current=to
  else if(s.current===to)s.current=from
  return true
}
if(typeof module!=='undefined')module.exports={unit,earn,milestones,extras,newLife,validLife,settle,rate,upgrade,sell,unlock,buildRoom,removeRoom,neighbors,swapRooms}
