'use strict'
const surface=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
const landscape=surface(920,620),interior=surface(920,810)
let c,seed=328
const rnd=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n)
const pick=a=>a[rnd(a.length)]
const ink='#3e303c',wood='#885746',gold='#e7af5c',milk='#fff6e8'
function r(x,y,w,h,color){
  c.fillStyle=color
  c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
}
function oval(x,y,a,b,color){
  for(let i=-b;i<=b;i++){
    const w=Math.round(a*Math.sqrt(1-(i/(b+.35))**2))
    r(x-w,y+i,w*2+1,1,color)
  }
}
function line(x,y,X,Y,color,w=1){
  const n=Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y),1))
  for(let i=0;i<=n;i++)r(x+(X-x)*i/n,y+(Y-y)*i/n,w,w,color)
}
function box(x,y,w,h,color,b=ink){
  r(x-1,y-1,w+2,h+2,b);r(x,y,w,h,color)
}
function glow(x,y,size,color){
  const g=c.createRadialGradient(x,y,0,x,y,size)
  g.addColorStop(0,color);g.addColorStop(1,'transparent')
  r(x-size,y-size,size*2,size*2,g)
}
const petals=[['#992e46','#be414d','#f58573'],['#ac5570','#df899d','#ffccbd'],['#bb9693','#fff6e8','#ffe3a6']]
function lily(x,y,k,h=12,cut=false){
  const [dark,mid,light]=petals[k],z=y-h
  line(x,y,x+1,z,'#314b3a')
  for(const d of [-1,1]){
    line(x,y,x+4*d,y-6,'#395a45',2)
    line(x,y,x+6*d,y-4,'#789654')
    const length=[7,6,5][k]
    line(x,z,x+d*length,z-5,dark)
    line(x,z,x+d*(k+2),z-7,dark)
    r(x+d*length,z-6,1,1,gold);r(x+d*(k+2),z-7,1,1,gold)
    line(x,z,x+4*d,z-2,mid,2)
    r(x+5*d,z-1,2,3,dark)
    r(x+4*d,z-2,2,2,light)
    line(x,z,x+3*d,z+3,dark,2)
    r(x+3*d,z+2,2,2,mid)
    if(k===1)r(x+3*d,z-4,2,3,mid)
  }
  r(x,z-4,2,6,mid);r(x,z,2,1,gold)
  if(cut){r(x-2,y-6,5,2,'#efe3bb');r(x+2,y-5,2,3,'#efe3bb')}
}
function lilyHead(x,y,k){
  const [dark,mid,light]=petals[k]
  for(const d of [-1,1]){
    const length=[7,6,5][k]
    line(x,y,x+d*length,y-5,dark)
    line(x,y,x+d*(k+2),y-7,dark)
    r(x+d*length,y-6,1,1,gold);r(x+d*(k+2),y-7,1,1,gold)
    line(x,y,x+4*d,y-2,mid,2)
    r(x+5*d,y-1,2,3,dark)
    r(x+4*d,y-2,2,2,light)
    line(x,y,x+3*d,y+3,dark,2)
    r(x+3*d,y+2,2,2,mid)
    if(k===1)r(x+3*d,y-4,2,3,mid)
  }
  r(x,y-4,2,6,mid);r(x,y,2,1,gold)
}
function gardenSprite(x,y,k,stage,cut=false){
  if(stage===3)return lily(x,y,k,14,cut)
  oval(x,y,4,2,'#ac7051')
  if(!stage){r(x-1,y-2,2,2,'#e4b879');return}
  line(x,y,x,y-6*stage,'#34583d',2)
  oval(x-2,y-5,3,2,'#91ae5c');oval(x+3,y-3,2,2,'#769051')
  if(stage===2){oval(x,y-12,2,3,petals[k][1]);r(x-1,y-14,1,2,petals[k][2])}
}
const grove=['#253f39','#3e6150','#53755a','#769464','#95af71','#b5c48b']
const pine=['#253f39','#315448','#436954','#5a825e','#80a06e','#a7b983']
function bush(x,y,a,p=grove){
  const b=Math.ceil(a*.65)
  oval(x,y,a,b,p[0])
  oval(x-1,y-2,a,b,p[1])
  for(const [u,v,z] of [[-.47,-.21,2],[.44,-.15,2],[0,-.5,3],[-.4,-.52,3],[-.19,-.72,4]]){
    const X=x+u*a,Y=y+v*a
    oval(X,Y,Math.ceil(a*.53),Math.ceil(a*.37),p[z])
    r(X-2,Y-a*.27,4,2,p[z+1]);r(X-5,Y-a*.27+3,2,1,p[z+1])
    if(a>=10){
      const side=Math.sin(X+Y)*.28*a
      r(X+side,Y+a*.31,4,3,p[z]);r(X+side-3,Y+a*.27,7,3,p[z])
      r(X-2,Y-a*.33,3,2,p[z+1])
    }
  }
}
function tree(x,y,a){
  const kind=Math.abs(Math.floor(x*.2+y))%4
  const p=kind===1?pine:grove
  oval(x+6,y,a,9,'#527457')
  oval(x,y,18,5,p[0])
  for(const d of [-1,1]){
    line(x,y-21,x+19*d,y-42,ink,6)
    line(x,y-21,x+19*d,y-43,wood,3)
    line(x,y-9,x+d*14,y,ink,3)
  }
  for(let i=0;i<40;i++){
    const u=kind===0?0:Math.round(6*Math.sin(i*.1))
    r(x+u-7,y-i,15,1,ink)
    r(x+u-5,y-i,7,1,'#6d5041')
    r(x+u-5,y-i,3,1,'#956749')
  }
  if(kind===3){
    for(let i=0;i<4;i++){
      const ymax=y-a*(.43+i*.43),width=a*(.81-.15*i)
      for(let z=0;z<=a;z++){
        const span=Math.round((z/a)**1.6*width)
        const v=ymax-a+z
        r(x-span,v,2*span+1,2,p[1])
        r(x-span,v,Math.ceil(span*.88),1,p[2])
        if(z<a*.84)r(x-span,v,Math.round(span*.37),1,p[3])
      }
      for(let j=0;j<9;j++){
        const u=x-width+j*width/4
        line(u,ymax-6,u-3,ymax+rnd(4),p[j<4?2:1],3)
      }
    }
    return
  }
  const crown=[
    [[-.55,-.91,.53],[.53,-.88,.48],[0,-.78,.51],[-.48,-1.28,.5],[.34,-1.27,.58],[0,-1.62,.46]],
    [[-.32,-.88,.44],[.34,-.83,.5],[0,-1,.51],[-.27,-1.42,.46],[.21,-1.59,.42],[-.11,-1.98,.37]],
    [[.61,-.79,.6],[-.54,-.93,.55],[0,-.9,.64],[.39,-1.24,.5],[-.27,-1.36,.63]]
  ]
  for(const [u,v,k] of crown[kind])bush(x+a*u,y+a*v,Math.floor(a*k),p)
  for(let i=0;i<18;i++){
    const b=x+rnd(a)-a/2,u=y-rnd(a)-a*.75
    r(b,u,3,2,p[3]);r(b-2,u-2,3,2,p[4])
  }
  tuft(x-12,y)
}
function windowPane(x,y,w,h){
  box(x-2,y-2,w+4,h+4,wood)
  box(x,y,w,h,'#ff9e50')
  r(x+1,y+4,w-2,h-5,gold);r(x+2,y+7,w-4,h-8,'#fff29e')
  r(x+w/2-1,y,2,h,wood);r(x,y+h/2,w,2,wood)
  box(x-4,y+h+2,w+8,3,'#b46d49')
  glow(x+w/2,y+h/2,24,'#ffb33955')
}
// Ground anchors feed the post art, the cable endpoints and the night pass.
const pathLamps=[[331,240],[583,266],[577,493],[305,348],[433,374],[728,320]]
const lampCenter=([x,y])=>[x,y-33]
const cablePoint=t=>{
  const [x,y]=pathLamps[0],[u,v]=pathLamps[1]
  return [Math.round(x+(u-x)*t),Math.round(y-40+(v-y)*t+104*t*(1-t))]
}
const stringBulbs=Array.from({length:17},(_,i)=>cablePoint((i+1)/18))
const lanternGlass=[
  {glass:gold,light:'#ffbb49',core:'#ffe6a7'},
  {glass:'#f07a9a',light:'#ff6492',core:'#ffd5de'},
  {glass:'#80cfdb',light:'#61cadd',core:'#d4fff7'}
]
function lanternFinish(){
  const story=s.stories
  return lanternGlass[story?.market?story.lantern:0]
}
function stringLights(){
  const {glass,light,core}=lanternFinish()
  let [x,y]=cablePoint(0)
  for(let i=1;i<=72;i++){
    const [u,v]=cablePoint(i/72)
    line(x,y,u,v,ink)
    x=u;y=v
  }
  for(const [i,[u,v]] of stringBulbs.entries()){
    r(u,v,1,4,ink)
    r(u-1,v+2,3,2,wood)
    oval(u,v+5,2,2,i%2?core:glass)
    r(u,v+4,1,2,milk)
    glow(u,v+5,9,light+'99')
  }
}
function lantern(x,y){
  const {glass,light}=lanternFinish()
  box(x-4,y,9,12,wood);r(x-3,y+1,7,8,glass);r(x-1,y+2,3,6,milk)
  r(x-6,y-2,13,3,ink);r(x-3,y-4,7,3,ink)
  glow(x,y+5,20,light+'a0')
}
function gable(x,y,a){
  for(let i=0;i<=a;i++){
    r(x-i,y+i,2*i+1,2,ink)
    if(i>5)r(x-i+5,y+i,2*i-9,2,i%5===0?'#a86549':'#e49e61')
  }
  for(const d of [-1,1]){
    line(x,y-3,x+d*(a+3),y+a,ink,5)
    line(x,y-2,x+d*(a+3),y+a+1,'#a63d3e',3)
    line(x,y-3,x+d*(a+3),y+a,gold)
  }
}
const roofs=[
  ['#9e3644','#b24044','#ad4148','#c65243','#e67550','#872e42'],
  ['#275c48','#487454','#408055','#5f9156','#a4bf69','#214438'],
  ['#374663','#446080','#475373','#557598','#81a6bd','#303451'],
  ['#663e64','#7d4973','#90567c','#a95881','#d7899d','#472742']
]
function cottage(style,design=s.design){
  const roof=roofs[style.roof]
  const door=['#356260','#a13148','#a76b38','#a488c5'][style.door]

  oval(377,161,76,13,'#396043')
  box(318,108,117,55,['#f3bd7d','#fff3ce','#95c193','#f39290'][style.siding])
  for(let i=0;i<26;i++)r(320+rnd(109),121+rnd(39),6,2,pick(['#e89969','#ffda92']))
  for(let x of [318,348,401,430])box(x,114,5,47,wood)
  for(let x=317;x<435;x+=9)box(x,155,9,7,pick(['#876260','#b58670']))
  box(406,52,14,43,wood);box(404,49,18,6,'#bc6654')
  for(let i=0;i<5;i++)r(407+i%2*5,56+i*4,7,3,'#d88861')
  for(let i=0;i<10;i++){
    const a=43+i*3
    box(376-a,63+i*6,2*a,10,ink)
    for(let j=0;j<2*a-11;j+=12){
      const x=377-a+j,y=64+i*6
      r(x,y,12,7,roof[rnd(4)])
      r(x,y,11,1,roof[4]);r(x,y+5,12,2,roof[5])
    }
  }
  box(331,60,91,4,roof[4])
  const size=Math.ceil(Layout.area(design)/30)
  for(const x of [343,404].slice(0,size>=4?2:size>=2?1:0)){
    box(x-10,88,21,22,wood)
    gable(x-1,76,12)
    windowPane(x-6,91,12,13)
  }
  if(size>=6){
    for(let i=0;i<6;i++)lily(358+i*7,77,i%3,6)
  }
  for(let x of [333,417]){
    windowPane(x-8,131,16,17)
    for(let i=-9;i<11;i+=3)oval(x+i,153-rnd(3),2,2,pick(['#427149','#d84d57','#ffac89']))
  }
  box(351,107,49,54,wood);r(355,113,41,47,'#df9059')
  gable(374,81,29)
  oval(376,105,9,9,ink);oval(376,105,7,7,gold)
  r(375,98,2,15,wood);r(369,104,15,2,wood)
  oval(376,136,15,15,ink);r(361,136,31,26,ink)
  oval(376,136,12,12,door);r(364,136,25,25,door)
  for(let x=365;x<389;x+=5)r(x,135,1,25,'#223d42')
  oval(376,134,6,6,ink);oval(376,134,4,4,gold)
  r(375,130,2,9,wood);r(372,133,9,2,wood)
  r(384,146,3,3,gold)
  for(let i=0;i<3;i++)box(360-i*3,161+i*4,33+i*6,3,'#ca9365')
  if(design.floor.includes(5)){
    box(353,114,46,4,wood)
    for(let i=354;i<=398;i+=5)box(i,104,2,9,'#ca9468')
    box(352,102,48,2,'#f6ce93')
    for(let i=0;i<3;i++)lily(357+i*5,110,i,5)
  }
  lantern(354,132);lantern(398,132)
  for(let x of [316,431,343,406]){
    for(let j=0;j<19;j++)oval(x+rnd(9)-4,121+rnd(15),2,2,pick(grove.slice(1,5)))
  }
}
// Broad masses first, with deliberately sparse detail at their edges.
const field='#94ac72',sunlit='#b5c48b',shade='#769665',shore='#467c80',ribbonRed='#be414d'
function tuft(x,y,bloom=false){
  r(x-3,y,8,1,shade)
  line(x-2,y-3,x,y,'#577850')
  line(x+2,y-4,x+1,y,'#608454')
  r(x-1,y-2,1,2,'#d3d898')
  if(bloom){r(x+1,y-5,3,2,milk);r(x+2,y-4,1,1,gold)}
}
function patch(x,y,a,b,col,flowers=0){
  for(let j=-b;j<=b;j++){
    const half=Math.sqrt(1-(j/b)**2)*a
    const offset=8*Math.sin(j*.16+x)+3*Math.sin(j*.32+x)+rnd(4)
    r(x-half+offset,y+j,2*half,1,col)
  }
  for(let i=0;i<flowers;i++)tuft(x+rnd(a)-a/2,y+rnd(b)-b/2,i%4===1)
}
function track(fn){
  for(let i=0;i<=130;i++){
    const [x,y,w]=fn(i/130)
    oval(x,y,w,Math.round(w*.67),'#c5ac79')
  }
  for(let i=0;i<=130;i++){
    const [x,y,w]=fn(i/130)
    oval(x,y,w-2,Math.round(w*.6),'#d6b783')
    if(i%6===3)r(x+rnd(w)-w/2,y,2+rnd(4),1,pick(['#f3d89d','#c6a570']))
    if(i%21===2)tuft(x+(i%2?1:-1)*(w+2),y)
  }
  for(const t of [.16,.18,.24,.69,.73]){
    const [x,y]=fn(t),u=x+rnd(15)-7
    oval(u,y,5,2,'#ae8869');oval(u,y-1,5,2,'#e9cc9d')
    r(u-3,y-3,5,1,'#f4dcb3')
  }
}
function wreath(x,y,k){
  for(const [u,v,h] of [[-18,1,9],[-12,-2,16],[-5,4,12],[1,0,18],[13,-3,14],[21,1,9],[5,4,11]]){
    tuft(x+u,y+v)
    lily(x+u,y+v,k,h)
  }
}
function lake(){
  // The wet edge is the collision ellipse. Irregular patches break the dry bank.
  oval(220,130,119,90,'#6b8761')
  oval(220,130,113,84,shore)
  for(let j=-83;j<83;j++){
    const half=Math.sqrt(1-(j/84)**2)*113
    const left=220-half+10+8*Math.cos(.15*j)
    const n=2*half-24-9*Math.sin(.12*j)
    if(n>0)r(left,130+j,n,1,'#508b8e')
    if(n>0&&j<-25)for(let u=0;u<n;u+=3){
      if(j<-42+8*Math.sin((left+u)*.1)+4*Math.cos((left+u)*.19))r(left+u,130+j,3,1,'#395e68')
    }
  }
  for(const [x,y,w] of [[149,128,26],[174,124,11],[190,162,14],[229,105,28],[246,101,8],[243,157,32],[220,158,6],[295,125,18],[181,188,25]]){
    r(x,y,w,1,'#a1c5af');r(x+2,y+3,w/2,1,'#6ba49f')
  }
  for(const [x,y] of [[158,157],[165,151],[144,159],[158,166],[199,125],[214,127],[276,101],[285,107],[265,111],[297,136]]){
    oval(x,y,7,3,'#365c5d');oval(x,y-2,6,3,'#8db177')
    line(x,y-2,x+4,y-4,shore)
    if(x===158||x===276){oval(x,y-4,3,1,'#df899d');r(x-1,y-7,3,3,milk)}
  }
  for(const [x,y,a] of [[118,180,22],[150,207,20],[210,216,18],[326,177,18],[355,110,24]]){
    patch(x,y,a,9,shade,4)
    for(let i=0;i<6;i++){
      const u=x-8+rnd(20),v=y-rnd(20)
      line(u,y-1,u+i-3,v-7,'#395e4d',2)
      if(i%2)r(u+i-3,v-11,2,7,wood)
    }
  }
  for(let i=0;i<7;i++){
    box(263+i%2,171+i*6,29,5,'#bb895c','#664842')
    r(265,171+i*6,23,1,'#e3b578')
  }
  for(const x of [263,291])for(const y of [169,201]){
    box(x-2,y,5,10,wood);oval(x,y,3,2,'#d5a473')
  }
}
function signpost(){
  oval(401,301,13,3,'#7c8957')
  box(394,271,4,29,wood);r(394,272,1,26,gold)
  for(const d of [-1,1]){
    const y=d<0?272:284
    box(384,y,25,9,'#daac71')
    for(let i=0;i<5;i++)r(396+(13+i)*d,y+i,1,9-2*i,'#a3734e')
    if(d<0){r(391,y+3,7,4,'#517651');r(392,y+2,5,3,ribbonRed);r(390,y+1,2,2,milk)}
    else {r(395,y+3,7,5,milk);r(398,y+5,2,3,wood);for(let i=0;i<4;i++)r(398-i,y+i,i*2+1,1,ink)}
  }
  tuft(389,301,true)
}
function bow(x,y,t=0){
  const lift=t%8<2?Math.round(2*Math.sin(t*3)):0
  line(x,y,x+10,y+5+lift,ribbonRed,2)
  line(x+10,y+5+lift,x+16,y+3+lift,ribbonRed,2)
  line(x,y,x-2,y+7,ribbonRed,2)
  for(let d of [-1,1]){oval(x+3*d,y-1,3,2,ribbonRed);r(x-1+d*4,y-2,3,1,'#e98a84')}
  r(x-1,y-1,3,3,'#942f41')
}
function plotBed(){
  for(let i=0;i<2;i++)box(180,283+i*8,99,3,'#b58359')
  for(let x=180;x<=280;x+=20)box(x,276+(x%3),5,19,'#dfae76')
  for(let i=0;i<2;i++)box(186,300+i*22,86,21,'#885746','#633940')
  for(const [x,y] of plots){
    oval(x,y,10,6,'#693e39');r(x-9,y-5,5,1,'#ae7256')
  }
  oval(167,342,12,3,'#667f51')
  oval(157,332,5,6,ink);oval(157,332,3,4,field)
  line(170,336,181,325,ink,4);line(170,336,181,325,'#538380',3)
  box(160,328,14,13,'#477776');r(161,329,4,11,'#81ad95')
  box(158,326,18,2,'#98b59d');line(179,322,184,327,ink,2)
}
function paintWorld(){
  seed=328
  c=landscape.getContext('2d')
  r(0,0,920,620,field)
  for(const [x,y,a,b] of [[218,328,163,99],[455,310,142,64],[633,235,156,71],[541,456,136,87],[332,213,94,45],[689,549,135,64]])patch(x,y,a,b,sunlit)
  for(const [x,y,a,b] of [[122,92,490,88],[761,75,300,59],[44,347,68,316],[907,295,95,311],[188,558,288,93],[793,461,96,85],[337,416,104,28],[520,155,60,36]])patch(x,y,a,b,shade,17)
  for(const [x,y] of [[170,388],[660,369],[610,328],[471,203],[329,468],[278,415],[530,513],[351,356],[705,512],[388,292],[692,173],[575,282],[219,366],[553,210],[241,443],[604,403],[481,267],[344,254],[453,395],[436,422]]){
    const v=x%2?'#9fb67e':'#aec186'
    oval(x,y,13,4,v);oval(x-9,y+4,6,2,v)
    r(x+13,y,9,1,v);r(x+8,y-5,6,2,v)
  }
  for(const route of [
    t=>[445+95*t+12*Math.sin(t*6),322+t*165,18],
    t=>[445+t*191,322-76*t+12*Math.sin(6*t),20],
    t=>[445-t*162,322+9*Math.sin(t*5),15],
    t=>[445-t*167,322-115*t,13],
    t=>[641+97*t,248+56*t,11],
    t=>[540+145*Math.sin(t*2),485+t*140,16]
  ])track(route)
  lake()
  for(const [x,y,a] of [[363,153,36],[407,140,46],[462,139,29],[505,115,48],[795,165,47],[824,217,32],[107,470,38],[180,519,47],[292,542,38],[730,484,31],[774,464,49],[818,495,43]])tree(x,y,a)
  for(let x=-5;x<960;x+=42+rnd(28)){
    const y=x>105&&x<340?20+rnd(23):48+rnd(48)
    tree(x,y,38+rnd(22))
  }
  for(let y=108;y<650;y+=48+rnd(25))for(const x of [11,889])tree(x+rnd(25)-10,y,39+rnd(18))
  for(const [x,y,a] of [[135,70,12],[189,48,17],[286,59,14],[328,77,14],[367,196,9],[403,181,12],[336,457,14],[93,481,17],[140,480,12],[488,160,9],[824,365,10],[180,549,10],[783,471,12],[123,441,9]])bush(x,y,a,pine)
  for(let x=0;x<945;x+=45+rnd(24))if(Math.abs(x-675)>48)tree(x,638+rnd(31),45+rnd(14))
  for(const [x,y,n] of [[143,241,7],[354,169,8],[503,390,4],[683,231,3],[523,239,2],[779,315,4],[337,443,4],[241,522,6],[537,119,3],[599,466,4],[94,398,4],[721,562,3]]){
    for(let j=0;j<n;j++)bush(x+13*j,y+rnd(9),10+rnd(9),j%2?grove:pine)
  }
  for(const [x,y] of [[302,378],[171,361],[317,282],[367,276],[378,347],[448,272],[512,305],[575,331],[685,296],[562,481],[481,471],[404,422],[356,481],[477,172],[754,364],[322,211],[388,207],[418,247],[621,397],[793,424]]){
    for(let j=0;j<6;j++)tuft(x+rnd(26),y+rnd(12),j<2)
  }
  plotBed()
  c.setTransform(1,0,0,1,260,70)
  cottage(s.exterior)
  c.setTransform(1,0,0,1,0,0)
  // Folded throw on the porch bench.
  box(534,222,34,11,'#bd885b')
  for(const x of [536,563])box(x,233,3,5,wood)
  box(532,231,38,4,'#d6a576')
  box(540,227,15,9,'#88516a');r(540,229,15,2,'#df899d')
  for(let i=0;i<4;i++)r(541+4*i,236,1,3,milk)
  for(const [x,y,k] of [[144,262,1],[700,241,0],[374,440,2]])wreath(x,y,k)
  box(740,271,5,21,wood);box(732,264,20,13,ribbonRed)
  oval(737,266,6,6,ink);oval(737,266,5,5,'#dc6e63')
  r(732,266,11,10,'#dc6e63');r(734,268,7,2,ink)
  r(748,255,2,14,ink);r(749,255,7,5,gold)
  tuft(749,291,true)
  for(const [x,y] of pathLamps){
    box(x-2,y-30,4,30,wood);lantern(x,y-38);tuft(x-4,y)
  }
  paintYard(s.design,80,216,18,false)
  signpost()
  paintRoom()
}
function paintRoom(){
  seed=536
  c=interior.getContext('2d')
  r(0,0,920,810,'#263c39')
  for(let i=0;i<3900;i++)r(rnd(920),rnd(810),3,2,pick(['#395440','#30493d','#1e3535']))
  for(let i=0;i<19;i++)bush(96+36*i,105+rnd(15),25,pine)
  paintDesign(s.design,108,136,false)
}
function sprite(x,y,rows,palette){
  rows.split(' ').forEach((row,j)=>[...row].forEach((v,i)=>{
    if(palette[v])r(x+i,y+j,1,1,palette[v])
  }))
}
function girl(x,y,step=0,dir='down',pose=''){
  oval(x,y,10,3,'#61443766')
  const shift=dir==='left'?-2:dir==='right'?2:0
  const bend=pose==='kneel'?5:0
  if(!bend){
    box(x-5,y-6,3,5-step,wood)
    box(x+2,y-6,3,5+step,wood)
  }
  const top=y-30-Math.abs(step)+bend
  const face=[
    '.......iiiiii','.....iibbbbbai','....ibbccbbbaai','...ibbcbbbbbbaai',
    '..ibbbbbbbbbbbbai','..ibbbbaabbbbbbai','.ibbbbaaaabbabbbai',
    '.ibbbaafffaabbbaai','.ibbafffffffaaffai','.ibbafffffffffffai',
    '.ibbaffiffffiffaai','.ibbaffiffffiffaai','.ibbapppffffpppaai',
    '.iaabaffffffffabai','..iaaabfffffbaabi','...iaaaiiiiiaaai'
  ]
  const body=[
    '....irrwwwwwrri','...irrwwgggwwrri','..irrwwgggggwwrri',
    '..irrwggggggggwri','..iffgggwwwgggffi','..iffgggwwwgggffi',
    '...irgggggggggri','...irgggggggggri','..irrrwwwwwwwrrri',
    '..irrrrrrrrrrrrri','...iiiiiiiiiiiii'
  ]
  const palette={i:ink,a:'#492f39',b:'#6d4142',c:'#a66450',f:'#ffd7ad',p:'#ef967e',r:ribbonRed,w:milk,g:'#45645c'}
  sprite(x-10,top+15,body.join(' '),palette)
  sprite(x-10,top,face.join(' '),palette)
  if(dir==='up'){
    oval(x,y-19+bend-Math.abs(step),8,6,palette.a)
    oval(x-1,top+9,7,5,palette.b)
    r(x-5,top+12,10,2,palette.a)
    r(x-5,top+19,11,5,ribbonRed)
    r(x-6,top+21,12,1,milk)
  }else if(shift){
    r(x-5,top+9,10,4,palette.f)
    for(const i of [-3,2])r(x+i+shift,top+10,1,2,ink)
    r(x-3*shift-1,top+9,2,5,palette.a)
  }
  // A little pressed flower in her hair.
  const X=x-7+shift,Y=top+6
  oval(X,Y,3,2,ribbonRed);r(X-1,Y-3,3,6,ribbonRed)
  r(X-1,Y-1,2,2,gold)
  if(pose==='wrap'){
    box(x-6,top+18,12,6,milk)
    r(x,top+18,2,6,ribbonRed);r(x-6,top+20,12,1,ribbonRed)
  }
}
function kitten(x,y,k,action,t,bond,collarVisible=true){
  oval(x,y,10,3,'#53344366')
  const [coat,stripe]=[['#ea9956','#b75d37'],['#fff6e8','#c9b8b7'],['#554862','#35283c']][k]
  const nap=action==='nap'||action==='sleep',stretch=action==='stretch'
  const walking=action==='walk'||action==='wander'||action==='follow'
  const beat=Math.round(Math.sin(t*12))
  if(action==='play')y-=Math.abs(Math.sin(t*6))*8
  if(nap){
    oval(x,y-5,10,6,ink);oval(x,y-5,9,5,coat)
    oval(x-5,y-5,5,4,milk)
    for(const u of [-7,-3])r(x+u,y-6,2,1,ink)
    for(const u of [-9,-3])line(x+u,y-7,x+u,y-11,coat,3)
    line(x+8,y-6,x+3,y-3,stripe,3);line(x+3,y-3,x-4,y-3,stripe,3)
    return
  }
  const wave=Math.round(2*Math.sin(t*2.4))
  for(const [v,w] of [[ink,4],[coat,2]]){
    const u=w===2?1:0
    line(x+4+u,y-3+u,x+9+u,y-6+u,v,w)
    line(x+9+u,y-6+u,x+8+wave+u,y-11+u,v,w)
  }
  oval(x,y-5,6,5,ink);oval(x,y-5,5,4,coat)
  for(const d of [-1,1])r(x+d*3-1,y-3+(walking?d*beat:0),3,3,milk)
  if(stretch){oval(x-6,y-2,6,2,ink);oval(x-6,y-2,5,1,milk)}
  const X=x-(stretch?4:0),Y=y-(stretch||action==='feed'?13:19)+(walking?Math.abs(beat):0)
  sprite(X-8,Y,'..i.........i ..ii.......ii ..iai.....iai ..ipaaiiiaapi ..iaaababaaai .iaaaababaaaai .iaaaaaaaaaaai .iaaiaaaaaiaai .iaaiwwwwwiaai .ippwwwbwwwppi ..iwwwwwwwwwi ...iiiiiiiii',{i:ink,a:coat,b:stripe,w:milk,p:'#e79a8d'})
  for(const u of [-4,2]){
    if(action==='pet'||t%5.3>5.1){r(X+u,Y+7,1,1,coat);r(X+u-1,Y+8,3,1,ink)}
    else if(k===2)r(X+u,Y+7,1,2,gold)
  }
  if(bond>=3&&collarVisible&&!stretch){r(x-5,y-7,10,2,ribbonRed);r(x-1,y-6,2,2,gold)}
  if(action==='feed')box(x-7,y,13,3,'#c56656')
  if(action==='play'){oval(x-14,y,4,4,ribbonRed);r(x-16,y-2,4,1,'#ea98a5')}
}
function icon(type,x,y){
  if(type==='Map'){
    for(let i=0;i<3;i++){
      const X=x-10+i*7,Y=y-8+i%2*2
      box(X,Y,6,14,i===1?'#d6b783':milk)
      r(X+1,Y+4,4,6,i===2?shore:shade)
    }
    line(x-6,y+4,x+6,y-3,wood)
    oval(x+4,y-3,2,2,ribbonRed)
  }
  if(type==='Florist'){
    for(let i=0;i<3;i++)lily(x-5+i*5,y+6,i,i===1?10:7)
    for(let i=0;i<10;i++)r(x-7+i/2,y+i,14-i,1,i===5?ribbonRed:'#dab586')
    r(x-3,y+8,6,2,wood)
  }
  if(type==='Build'){
    line(x-8,y+7,x+6,y-6,ink,4);line(x-7,y+8,x+6,y-5,'#d8a368',2)
    line(x-1,y-10,x+7,y-2,ink,4);line(x,y-9,x+8,y-1,'#838690',2)
    line(x-2,y-10,x-5,y-7,ink,3)
  }
  if(type==='Close'||type==='Muted'){
    const u=type==='Muted'?x+6:x,a=type==='Muted'?3:6
    for(const d of [-1,1])line(u-a,y-d*a,u+a,y+d*a,ink,2)
  }
  if(type==='Sound'||type==='Muted'){
    for(let i=0;i<6;i++)r(x-7+i,y-i-1,2,3+2*i,ink)
    r(x-10,y-3,5,7,ink)
    if(type==='Sound')for(const i of [3,6]){
      line(x+i,y-i,x+i+2,y,ink,2);line(x+i+2,y,x+i,y+i,ink,2)
    }
  }
  if(type==='Settings'){
    for(let i=0;i<8;i++)oval(x+Math.sin(i*.785)*8,y+Math.cos(i*.785)*8,2,2,ink)
    for(const [a,v] of [[8,ink],[6,'#a9afa5'],[4,ink],[2,milk]])oval(x,y,a,a,v)
  }
  if(type==='Undo'||type==='Redo'){
    const d=type==='Undo'?1:-1
    r(x-7,y-4,15,3,ink);r(x+6*d,y-3,3,10,ink)
    for(let j=0;j<7;j++)r(x-d*(9-j),y-3-j,1,1+2*j,ink)
  }
  if(type==='Bookshelf'){
    box(x-15,y-29,30,30,wood)
    for(let j=0;j<3;j++)for(let i=0;i<7;i++)box(x-13+i*4,y-27+j*9,3,7,[gold,'#468575','#c55364',milk][(i+j)%4])
  }
  if(type==='Sofa'){
    box(x-16,y-18,32,18,'#a84965');box(x-14,y-9,28,8,'#dd8287')
    for(const d of [-1,1]){box(x+d*14-3,y-11,6,12,'#b65771');oval(x+d*9,y-13,4,4,milk)}
  }
  if(type==='Hearth'){
    box(x-14,y-22,28,22,'#876466');box(x-17,y-24,34,4,wood);r(x-9,y-15,18,15,ink)
    for(let i=-1;i<=1;i++)oval(x+4*i,y-6,3,i?4:8,i?'#ff7733':gold)
    glow(x,y-6,26,'#ff9933aa')
  }
  if(type==='Bouquet'){
    for(let i=0;i<3;i++)lily(x+5*i-5,y-5,i,i===1?18:14)
    oval(x,y-4,7,6,'#568c9a');r(x-5,y-9,10,2,milk)
  }
  if(type==='Vanity'){
    oval(x,y-21,12,13,wood);oval(x,y-21,10,11,'#a5dada');line(x-4,y-19,x+3,y-26,milk,2)
    box(x-14,y-12,28,13,wood);box(x-11,y-9,22,7,'#e69869');r(x-1,y-7,3,3,gold)
  }
  if(type==='Piano'){
    box(x-17,y-21,34,21,'#4e3846');r(x-16,y-12,32,9,milk)
    for(let i=0;i<8;i++)r(x-15+4*i,y-12,2,5,ink)
    box(x-7,y-25,14,10,milk)
  }
  if(type==='Cat')kitten(x,y+8,0,'',0,0)
  if(type==='Garden')lily(x,y+10,0,13)
  if(type==='Cottage'){
    box(x-8,y-2,17,11,'#f3b967')
    for(let i=0;i<10;i++)r(x-i,y-10+i,2*i+1,2,i%3?'#df5351':'#a03742')
    box(x-3,y+2,6,7,wood)
  }
  if(type==='Mail'){
    box(x-10,y-6,20,14,milk)
    for(let d of [-1,1])line(x+9*d,y-6,x,y+1,wood)
    oval(x,y+1,3,3,'#cb3949')
  }
  if(type==='Bag'){
    box(x-4,y-10,8,6,gold);box(x-8,y-7,16,16,'#b8643e')
    box(x-9,y-6,18,7,'#ef9852');box(x-2,y,4,4,gold)
  }
  if(type==='Bed'||type==='Cat bed'){
    const w=type==='Bed'?17:12
    box(x-w,y-18,2*w,21,wood);box(x-w+1,y-20,2*w-2,18,'#ca5470');oval(x,y-17,w-3,4,milk)
  }
  if(type==='Table'){
    for(let d of [-13,10])box(x+d,y-9,4,10,wood)
    box(x-17,y-18,34,14,'#ce8351')
    if(s.stories?.picnic)picnicVase(x,y-9,s.stories.picnic)
    else box(x-4,y-18,8,6,milk)
  }
  if(type==='Lamp'){box(x-2,y-18,4,18,wood);lantern(x,y-29)}
  if(type==='Fern'){box(x-7,y-11,14,12,'#cb6953');bush(x,y-15,12)}
}

function paintCart(){
  const x=540,y=470
  const fabric=['#c24856','#338078','#764f87'][s.tier]
  oval(x,y,32,6,'#43643888')
  for(const d of [-1,1]){
    box(x+d*22,y-35,3,34,wood)
    oval(x+d*15,y,6,6,ink);oval(x+d*15,y,4,4,'#b77551');oval(x+d*15,y,1,1,gold)
  }
  for(let i=-2;i<=2;i++)lily(x+i*9,y-9,(i+3)%3,9)
  box(x-25,y-12,51,10,wood)
  for(let i=0;i<5;i++)r(x-24+i*10,y-11,9,8,'#c37847')
  r(x-26,y-13,54,2,gold)
  for(let i=0;i<9;i++){
    const u=x-27+i*6,v=y-35-s.tier*3,color=i%2?milk:fabric
    box(u,v,6,9,color);oval(u+3,v+9,3,3,color)
  }
  if(s.tier>0)for(let d of [-1,1]){
    line(x+d*22,y-34,x+d*28,y-34,ink,2)
    r(x+d*28,y-34,1,7,ink)
    lantern(x+d*28,y-25)
  }
  if(s.tier===2){box(x-14,y-51,28,10,wood);lily(x,y-41,1,4)}
  box(x-9,y-12,18,10,milk)
  line(x-5,y-9,x-1,y-9,wood)
  r(x-3,y-9,1,5,wood);r(x+1,y-8,4,3,ribbonRed)
}

// Bake world-space art into a cropped canvas, preserving the caller's context.
function bakeLayer(x,y,width,height,paint){
  const layer=surface(width,height)
  const destination=c
  try{
    c=layer.getContext('2d')
    c.setTransform(1,0,0,1,-x,-y)
    paint()
  }finally{c=destination}
  return layer
}
let cartSprite,cartTier,cartFinish
let cableSprite,cableFinish
function market(t){
  const finish=lanternFinish()
  if(s.tier!==cartTier||finish!==cartFinish){
    cartSprite=bakeLayer(488,412,104,72,paintCart)
    cartTier=s.tier
    cartFinish=finish
  }
  c.drawImage(cartSprite,488,412)
  bow(409,276,t);bow(560,448,t+1)
  const ripple=t%9
  if(ripple<2&&t>0){
    const w=4+Math.round(ripple*6)
    r(221-w,145-Math.round(ripple*2),2*w,1,'#aad4c2')
    r(221-w/2,145+Math.round(ripple*2),w,1,'#89b5af')
  }
  if(s.earned>=75){
    for(let i=0;i<6;i++){
      const a=195+i*18+Math.cos(t+i)*8,b=294+Math.sin(t*2+i)*6
      oval(a,b,3,2,gold);r(a,b-2,2,5,ink);r(a-2,b-4,3,2,milk)
    }
  }
  if(s.earned>=300){
    if(finish!==cableFinish){
      cableSprite=bakeLayer(320,190,276,78,stringLights)
      cableFinish=finish
    }
    c.drawImage(cableSprite,320,190)
  }
  if(s.earned>=900){
    for(let i=0;i<5;i++){
      const u=196+i*17+Math.cos(t*.5+i)*10,v=174+Math.sin(t*.7+i*4)*8
      const d=Math.sin(t*.5+i)>0?-1:1
      oval(u,v,4,2,'#ff9945')
      r(u-d,v-2,2,4,milk);r(u+3*d,v-1,1,1,ink)
      r(u-6*d,v-2+Math.sin(t*4),2,4,'#ffb978')
      r(u-4,v-4,6,1,'#9ce3d9')
    }
  }
}

const boards=['#bf794e','#77463e','#93818a','#e2b77d','#a47351']
const trimColors=['#9f5352','#47735b','#476688','#cc7551']
function paintDesign(p,ox,oy,editing){
  const size=36
  for(let i=0;i<Layout.n;i++){
    const x=ox+i%18*size,y=oy+Math.floor(i/18)*size
    if(!p.floor[i]){
      if(editing)box(x+1,y+1,34,34,'#375749','#466856')
      continue
    }
    for(let j=0;j<4;j++){
      r(x,y+j*9,size,9,boards[p.floor[i]-1])
      r(x,y+j*9,size,1,'#41213055')
      r(x+4+j*4,y+3+j*9,10,1,'#fff8ce30')
    }
    if(p.rugs[i]){
      box(x+2,y+2,32,32,['','#ab415d','#437457','#415284'][p.rugs[i]],gold)
      for(let j=-5;j<=5;j++)r(x+13+Math.abs(j),y+18+j,11-2*Math.abs(j),1,gold)
    }
    if(editing){r(x,y,1,36,'#fff1cb55');r(x,y,36,1,'#fff1cb55')}
  }
  for(let e=0;e<p.edges.length;e++){
    const [a,b]=Layout.ends(e)
    if(!p.floor[a]&&!p.floor[b])continue
    const outer=!p.floor[a]||!p.floor[b],v=e>=Layout.vertical
    const k=v?e-Layout.vertical:e,stride=v?19:18
    const x=ox+k%stride*36,y=oy+Math.floor(k/stride)*36
    const type=p.edges[e]
    if(!outer&&!type)continue
    const rail=outer&&p.floor[a>=0&&p.floor[a]?a:b]===5
    const high=!editing&&!v&&!p.floor[a]&&!rail
    const height=high?25:rail?4:7
    const color=rail?'#edc986':trimColors[p.trim]
    function strip(offset,len,width,paint){
      if(v)r(x-Math.floor(width/2),y+offset,width,len,paint)
      else r(x+offset,y-width+3,len,width,paint)
    }
    if(type===3){
      strip(0,36,4,outer?gold:'#ecc188')
      for(const u of [0,31])strip(u,5,9,ink)
      if(outer){
        const X=x+(v?0:18),Y=y+(v?18:0)
        oval(X,Y,6,6,ink);r(X-3,Y-1,7,2,gold);r(X-1,Y-3,2,7,gold)
      }
    }else{
      strip(0,36,height+2,ink);strip(0,36,height,color)
      if(high)r(x,y-23,36,2,'#e1a574')
      if(type===2){
        if(high)windowPane(x+8,y-20,19,13)
        else {strip(5,26,7,ink);strip(6,24,5,'#89e4f4');strip(17,2,6,milk)}
      }
      if(rail&&!type)for(const u of [1,18,33])strip(u,3,8,wood)
    }
  }
  p.items.forEach((v,i)=>{
    if(v!==-1)icon(furniture[v],ox+i%18*36+18,oy+Math.floor(i/18)*36+31)
  })
}
function paintYard(p,ox,oy,size,editing){
  for(let i=0;i<Layout.n;i++){
    const x=ox+(i%18+.5)*size,y=oy+(Math.floor(i/18)+.5)*size,v=p.yard[i]
    if(editing){
      box(x-17,y-17,34,34,Layout.reserved(i)?'#734234':'#81a555','#648849')
      if(Layout.reserved(i)&&i%18%2===0&&Math.floor(i/18)%2===1)lily(x,y+8,i%3,14)
    }
    if(v===1){
      r(x-size/2,y-size/2,size,size,'#d7b879')
      oval(x,y,7,4,'#f6d693')
    }
    if(v===2)bush(x,y,9)
    if(v===3)lily(x,y+6,0,10)
    if(v===4){box(x-1,y-8,3,15,wood);lantern(x,y-15)}
    if(v===5){oval(x,y,10,7,'#307a84');oval(x,y-1,8,5,'#71c6c9');r(x-4,y-3,7,1,milk)}
    if(v===6){box(x-2,y-10,5,18,wood);bush(x,y-12,13,pine)}
    if(v===7){box(x-9,y-4,18,8,wood);box(x-9,y-7,18,4,'#daa461')}
    if(v===8)lily(x,y+6,1,10)
  }
}

let lightingLayer,lightingMode,lightingFinish,lightingBulbs
function paintLighting(mode){
  if(mode==='Day')return
  const finish=lanternFinish(),bulbs=s.earned>=300
  if(mode!==lightingMode||finish!==lightingFinish||bulbs!==lightingBulbs){
    lightingLayer=bakeLayer(0,0,920,620,()=>paintLightOverlay(mode,finish,bulbs))
    lightingMode=mode
    lightingFinish=finish
    lightingBulbs=bulbs
  }
  c.drawImage(lightingLayer,0,0)
}
function paintLightOverlay(mode,{light,core},bulbs){
  r(0,0,920,620,mode==='Night'?'#201d5099':'#72416055')
  for(const [x,y] of [[593,208],[677,208],[636,177]]){
    glow(x,y,37,'#ffab4488');glow(x,y,12,'#ffe6a7ed')
  }
  for(const post of pathLamps){
    const [x,y]=lampCenter(post)
    glow(x,y,37,light+'88');glow(x,y,12,core+'ed')
  }
  glow(636,218,25,'#ffc3627a')
  glow(229,324,62,'#ffcb8b4d')
  glow(540,451,45,'#ffca7666')
  if(bulbs)for(const [x,y] of stringBulbs)glow(x,y+5,8,core+'be')
}

// A vase dresses the furniture sprite only, never the collision grid.
function picnicVase(x,y,{recipe,paper}){
  const glaze=papers[paper][1]
  for(const d of [-1,0,1]){
    const color=petals[recipe===3?d+1:recipe]
    const u=x+5*d,v=y-18+Math.abs(d)*3
    line(u,v,x,y-5,'#2f613e',2)
    oval(u,v,3,2,color[0]);oval(u,v-1,2,2,color[1])
    r(u-1,v-2,2,1,color[2]);r(u,v,1,1,gold)
  }
  oval(x,y-4,6,5,ink);oval(x,y-4,5,4,glaze)
  box(x-3,y-10,7,3,glaze)
  r(x-3,y-6,1,3,milk);r(x-5,y-3,11,1,gold)
}

// A small keepsake of the chosen flowers and paper. Always restore the
// renderer and random sequence so a letter cannot affect the world canvas.
function storyCard(id,recipe=3,paper=0){
  const card=surface(160,68),previous=c,worldSeed=seed
  card.className='story-card'
  try{
    c=card.getContext('2d')
    seed=211
    const kind=id.split('.')[0]
    const night=kind==='market'
    r(0,0,160,68,night?'#3c405f':'#ffdfad')
    oval(110,15,10,10,night?milk:'#ff9869')
    if(night)oval(106,12,9,9,'#3c405f')
    for(let i=0;i<22;i++)r(rnd(160),rnd(22),night?1:11,1,milk)
    for(let i=0;i<25;i++)oval(i*7,29,12,6+rnd(7),night?'#293953':'#94ae88')
    r(0,28,160,40,night?'#465779':'#72adb2')
    for(let i=0;i<44;i++)r(rnd(160),29+rnd(16),rnd(10)+2,1,night?'#8691af':'#bad8bd')
    for(let i=0;i<9;i++)r(104+rnd(8),29+i*2,4+rnd(8),1,night?milk:'#ffd28d')
    oval(74,68,117,25,'#516d45')
    oval(74,69,117,23,'#91ae5c')
    if(kind==='home'){
      box(18,24,41,25,'#df955f');gable(37,3,21)
      windowPane(22,29,9,10);windowPane(45,29,9,10)
      box(34,34,9,15,'#375f5a')
    }else if(night||kind==='shop'){
      for(const x of [22,67])box(x,16,3,36,wood)
      for(let i=0;i<9;i++){
        const color=i%2?milk:night?'#954970':'#b94e44'
        box(14+i*7,9,7,10,color);oval(17+i*7,19,4,3,color)
      }
      if(night){
        for(const x of [31,59]){
          line(x,21,x,27,ink);lantern(x,28)
        }
      }else{
        for(let i=0;i<5;i++)lily(24+i*10,45,(i+1)%3,8)
      }
      box(17,42,59,11,wood);r(17,42,59,2,gold)
    }else if(kind==='garden'){
      for(let i=0;i<6;i++)box(11+i*11,26,7,23,'#e9be7e')
      box(8,33,70,4,'#e9be7e')
      for(let i=0;i<6;i++)lily(13+i*11,52,i%3,8+i%2*6)
    }else{
      for(let i=0;i<6;i++)box(0,32+4*i,45,3,'#c88b57')
      for(const x of [7,40])box(x,26,4,12,wood)
      for(let i=0;i<4;i++)for(let j=0;j<14;j++)
        r(48+j*6,46+i*5,6,5,(i+j)%2?milk:'#df8173')
    }
    for(const x of [0,146,158])bush(x,44,16)
    kitten(kind==='picnic'?68:47,59,s.coat,kind==='picnic'?'nap':'idle',0,s.bond,s.collar)
    oval(99,60,17,3,'#53344366')
    for(const d of [-1,0,1])lily(98+d*9,50,recipe===3?d+1:recipe,d?10:17)
    for(let i=0;i<17;i++){
      const width=17-Math.floor(i*.8)
      r(98-width,44+i,2*width+1,1,ink)
      r(99-width,44+i,2*width-1,1,papers[paper][1])
    }
    line(83,44,102,59,'#fff6e899')
    r(89,53,19,2,ribbonRed);bow(98,53)
    for(const x of [2,16,140,155])lily(x,69,x%3,5+rnd(9))
    return card
  }finally{c=previous;seed=worldSeed}
}
