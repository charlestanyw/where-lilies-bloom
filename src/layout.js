'use strict'
// Each edge is stored once. Horizontal edges come first, then vertical edges.
const Layout = (()=>{
  const w=18,h=15,n=w*h,vertical=w*(h+1),limit=vertical+(w+1)*h
  const index=(x,y)=>x<0||x>=w||y<0||y>=h?-1:y*w+x
  const blank=()=>({
    floor:Array(n).fill(0),items:Array(n).fill(-1),edges:Array(limit).fill(0),
    yard:Array(n).fill(0),rugs:Array(n).fill(0),trim:0
  })
  const edge=(i,d)=>{
    const x=i%w,y=Math.floor(i/w)
    return [i,vertical+y*(w+1)+x+1,i+w,vertical+y*(w+1)+x][d]
  }
  function ends(e){
    const v=e>=vertical,k=v?e-vertical:e,stride=v?w+1:w
    const x=k%stride,y=Math.floor(k/stride)
    return v?[index(x-1,y),index(x,y)]:[index(x,y-1),index(x,y)]
  }
  function sides(i){
    return [0,1,2,3].map(d=>{
      const e=edge(i,d),[a,b]=ends(e)
      return [e,i===a?b:a]
    })
  }
  const outside=(p,e)=>ends(e).filter(i=>p.floor[i]).length===1
  const area=p=>p.floor.filter(Boolean).length
  const value=p=>3*Math.max(0,area(p)-30)
  const point=i=>[126+i%w*36,154+Math.floor(i/w)*36]
  const tile=(x,y)=>index(Math.floor((x-108)/36),Math.floor((y-136)/36))
  const passable=(p,i)=>!!p.floor[i]&&p.items[i]===-1
  const open=(p,e)=>p.edges[e]===0||p.edges[e]===3
  function entrance(p){
    const e=p.edges.findIndex((v,j)=>v===3&&outside(p,j)&&ends(j).some(i=>p.floor[i]&&p.floor[i]!==5))
    return e<0?-1:ends(e).find(i=>p.floor[i])
  }
  function blocked(p,x,y){
    const i=tile(x,y)
    if(!passable(p,i))return true
    const [a,b]=point(i)
    if(Math.abs(x-a)<=14&&Math.abs(y-b)<=14)return false
    return sides(i).some(([e,j],d)=>[b-y,x-a,y-b,a-x][d]>14&&(!passable(p,j)||!open(p,e)))
  }
  function structured(p){
    const list=(a,len,lo,hi)=>Array.isArray(a)&&a.length===len&&a.every(v=>Number.isInteger(v)&&v>=lo&&v<=hi)
    return !!(p&&list(p.floor,n,0,5)&&list(p.edges,limit,0,3)&&list(p.items,n,-1,10)&&
       list(p.rugs,n,0,3)&&list(p.yard,n,0,8)&&list([p.trim],1,0,3))
  }
  function check(p,owned,target={}){
    if(!structured(p))return 'Invalid design'
    for(let i=0;i<n;i++){
      target.cell=i
      if(!p.floor[i]&&(p.items[i]>=0||p.rugs[i]))return 'Place furnishings on a floor.'
      if(p.items[i]>=5&&!owned[p.items[i]-5])return 'Unlock the furniture first.'
      if(reserved(i)&&p.yard[i])return 'Keep the lily beds clear.'
    }
    for(let e=0;e<limit;e++)if(p.edges[e]){
      target.edge=e
      const [a,b]=ends(e)
      if(!p.floor[a]&&!p.floor[b])return 'Draw walls along a floor.'
      if(p.edges[e]===3&&[a,b].some(i=>p.floor[i]&&!passable(p,i)))return 'Move furniture away from doors.'
    }
    delete target.edge
    target.cell=p.floor.findIndex(f=>f>0&&f!==5)
    const start=entrance(p)
    if(start<0)return 'Add a door to an outside wall on indoor flooring.'
    const seen=new Set([start])
    for(const i of seen)for(const [e,j] of sides(i))if(open(p,e)&&passable(p,j))seen.add(j)
    for(let i=0;i<n;i++)if(passable(p,i)&&!seen.has(i)){
      target.cell=i
      for(const j of seen)for(const [e,k] of sides(j)){
        if(passable(p,k)&&!seen.has(k)){
          target.edge=e
          return 'Add a connecting door at the striped wall.'
        }
      }
      return 'Add a connecting door or clear a path to this tile.'
    }
    delete target.cell
    return ''
  }
  function reserved(i){
    const x=i%w,y=Math.floor(i/w)
    return x>=5&&x<=11&&y>=4&&y<=8
  }
  function rectangle(a,b){
    const result=[]
    for(let y=Math.floor(Math.min(a,b)/w);y<=Math.floor(Math.max(a,b)/w);y++)
      for(let x=Math.min(a%w,b%w);x<=Math.max(a%w,b%w);x++)result.push(index(x,y))
    return result
  }
  function extend(p,cells,finish,room){
    if(!cells.length||cells.some(i=>p.floor[i]===undefined))return
    const group=new Set(cells),first=!p.floor.some(Boolean)
    const shared=[]
    for(const i of cells){
      if(!p.floor[i])for(const [e,j] of sides(i)){
        if(group.has(j)||!p.floor[j])continue
        if(!room)p.edges[e]=0
        if(room&&p.edges[e]!==3)p.edges[e]=1
        if(room&&p.items[j]===-1)shared.push(e)
      }
      if(!p.floor[i])p.floor[i]=finish
    }
    if(first&&finish!==5){
      p.edges[edge(cells.at(-1),2)]=3
      p.edges[edge(cells[0],0)]=2
    }
    if(shared.length&&!shared.some(e=>p.edges[e]===3))p.edges[shared[Math.floor(shared.length/2)]]=3
  }
  function clear(p,i){
    p.floor[i]=0;p.items[i]=-1;p.rugs[i]=0
    for(const [e,j] of sides(i))if(!p.floor[j])p.edges[e]=0
  }
  function migrate(rooms){
    const p=blank()
    rooms.forEach((room,k)=>{
      if(!room)return
      const at=(x,y)=>index(k%3*6+x,Math.floor(k/3)*5+y)
      for(let y=0;y<5;y++)for(let x=0;x<6;x++){
        const i=at(x,y)
        p.floor[i]=room.floor+1
        if(y===2&&x>0&&x<5)p.rugs[i]=(room.rug+1)%4
        if(y===0)p.edges[edge(i,0)]=k>=3&&rooms[k-3]?(x===3?3:1):x===1||x===4?2:1
        if(x===0&&k%3&&rooms[k-1])p.edges[edge(i,3)]=y===2?3:1
      }
      room.items.forEach((v,i)=>{if(v!==null)p.items[at(i%3*2,i<3?1:3)]=v})
    })
    p.trim=rooms[7].wall
    p.edges[edge(index(9,14),2)]=3
    return p
  }
  function quoteDesign(saved,draft,owned=saved.owned){
    const p=draft.design||draft
    const purchased=owned.map((v,i)=>v||p.items.includes(i+5))
    const floorDelta=value(p)-value(saved.design||saved)
    const unlockCost=purchased.filter((v,i)=>v&&!owned[i]).length*30
    const target={}
    const message=check(p,purchased,target)
    return {floorDelta,unlockCost,total:floorDelta+unlockCost,owned:purchased,
      errors:message?[{message,...target}]:[],baseDesignRevision:saved.designRevision??0}
  }
  function bounds(cells){
    const xs=cells.map(i=>i%w),ys=cells.map(i=>Math.floor(i/w))
    return {x:Math.min(...xs),y:Math.min(...ys),right:Math.max(...xs),bottom:Math.max(...ys)}
  }
  function roomAt(p,i){
    if(!p.floor[i])return []
    const seen=new Set([i])
    for(const j of seen)for(const [e,k] of sides(j))if(p.floor[k]&&!p.edges[e]&&(p.floor[k]===5)===(p.floor[j]===5))seen.add(k)
    return [...seen]
  }
  function propose(p,width=4,depth=3,side=-1){
    if(width<1||depth<1||width>w||depth>h)return
    let best,score=-Infinity
    const fresh=!area(p)
    for(let y=0;y<=h-depth;y++)for(let x=0;x<=w-width;x++){
      const a=index(x,y),b=index(x+width-1,y+depth-1)
      const cells=rectangle(a,b)
      if(cells.some(i=>p.floor[i]))continue
      for(let d=0;d<4;d++){
        if(side!==-1&&side!==d)continue
        const join=(d+2)%4
        let contacts=0
        for(const i of cells){
          const [l,r]=ends(edge(i,join)),j=i===l?r:l
          if(passable(p,j))contacts++
        }
        if(!fresh&&!contacts)continue
        const rank=contacts*100-Math.abs(x+width/2-w/2)-Math.abs(y+depth/2-h/2)
        if(rank>score){score=rank;best={x,y,right:x+width-1,bottom:y+depth-1,side:d}}
      }
    }
    return best
  }
  function add(p,rect,finish=1){
    const {x,y,right,bottom,side}=rect
    const cells=rectangle(index(x,y),index(right,bottom))
    if(cells.some(i=>p.floor[i]!==0))return false
    extend(p,cells,finish,true)
    if(finish!==5){
      const edges=cells.map(i=>edge(i,side)).filter(e=>outside(p,e)&&!p.edges[e])
      if(edges.length)p.edges[edges[Math.floor(edges.length/2)]]=2
    }
    return true
  }
  return {structured,quoteDesign,bounds,roomAt,propose,add,w,h,n,vertical,index,blank,edge,ends,sides,outside,area,value,point,tile,passable,open,
    entrance,blocked,check,reserved,rectangle,extend,clear,migrate}
})()
if(typeof module!=='undefined')module.exports=Layout
