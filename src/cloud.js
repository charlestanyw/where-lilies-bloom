'use strict'
// The code stays on the device. A one-way derivative authorizes requests.
// Each upload uses a fresh IV. A changed version must never be retried blindly.
const CloudSave=(()=>{
  const encode=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
  const generate=()=>encode(crypto.getRandomValues(new Uint8Array(16)))
  const normalize=value=>value.replace(/[\s-]/g,'').toLowerCase()
  const display=code=>code.match(/.{4}/g).join('-')
  async function vault(code){
    if(!/^[0-9a-f]{32}$/.test(code))throw Error('code')
    const bytes=Uint8Array.from(code.match(/../g),v=>parseInt(v,16))
    const token=encode(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))
    const secret=await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['encrypt','decrypt'])
    async function seal(data){
      const iv=crypto.getRandomValues(new Uint8Array(12))
      const plain=new TextEncoder().encode(JSON.stringify(data))
      const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},secret,plain)
      return btoa(Array.from([...iv,...new Uint8Array(cipher)],v=>String.fromCharCode(v)).join(''))
    }
    async function open(payload){
      const raw=Uint8Array.from(atob(payload),v=>v.charCodeAt(0))
      const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:raw.slice(0,12)},secret,raw.slice(12))
      return new TextDecoder().decode(plain)
    }
    return {token,seal,open}
  }
  async function request(code,action,data,version){
    const box=await vault(code)
    const payload=data?await box.seal(data):undefined
    const controller=new AbortController()
    const timeout=setTimeout(()=>controller.abort(),15000)
    try{
      const response=await fetch('https://whereliliesbloom-saves.vercel.app/api/world',{
        method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',
        body:JSON.stringify({token:box.token,action,payload,version}),keepalive:true,signal:controller.signal
      })
      if(!response.ok)throw Error(String(response.status))
      const result=await response.json()
      if(!result.version)throw Error('invalid')
      if(action==='read'){
        const world=decode(await box.open(result.payload))
        if(!world||world.version!==4)throw Error('invalid')
        return {world,version:result.version}
      }
      return {version:result.version}
    }finally{clearTimeout(timeout)}
  }
  return {generate,normalize,display,vault,request}
})()
if(typeof module!=='undefined')module.exports=CloudSave

// Link metadata points to the last local revision known to be in the cloud.
// A crash between writing the world and its metadata errs toward conflict.
const cloudKey='lilies.cloud.v1'
let cloudLink=null,cloudBusy=false,cloudConflict=null,cloudTimer,cloudStatus='',cloudStarted=false
function rememberCloud(link){
  writeChecked(localStorage,cloudKey,JSON.stringify(link))
  cloudLink=link
}
function cloudPending(){return cloudLink&&confirmed.revision!==cloudLink.revision}
function cloudMessage(message){
  cloudStatus=message
  $('#settings').classList.toggle('cloud-review',!!cloudConflict)
  const label=$('#cloud-status')
  if(label)label.textContent=message
}
function cloudSchedule(delay){
  if(!cloudLink||cloudConflict||cloudTimer)return
  cloudTimer=setTimeout(()=>syncWorld(),delay)
}
function cloudSaved(passive=false){
  if(!cloudLink)return
  // Passive earnings are recomputed from the saved clock on every device.
  if(passive&&cloudLink.revision===confirmed.revision-1){
    try{rememberCloud({...cloudLink,revision:confirmed.revision})}catch{}
    return
  }
  if(cloudConflict)return
  cloudMessage('Saved here · waiting to sync')
  cloudSchedule(Math.max(8000,cloudLink.time+60000-Date.now()))
}
function cloudStart(){
  if(cloudStarted||location.origin!=='https://whereliliesbloom.vercel.app')return
  cloudStarted=true
  try{
    cloudLink=JSON.parse(localStorage.getItem(cloudKey))
    if(cloudLink)syncWorld()
  }catch{cloudMessage('Could not open the saved connection.')}
  window.addEventListener('online',()=>syncWorld())
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){if(cloudPending())syncWorld()}
    else syncWorld()
  })
}
function cloudRefresh(){
  if(dialog.open&&$('#cloud-status'))cloudPanel()
}
function cloudInstall(code,remote){
  if(!writer||locked||repairing||dirty)throw Error('busy')
  const world=remote.world
  world.designRevision=Math.max(world.designRevision,s.designRevision)+1
  replaceSave(localStorage,world,s.revision)
  s=world;confirmed=copy(world)
  opened={status:'valid',state:s}
  target=null
  paintWorld();reset()
  rememberCloud({code,version:remote.version,revision:s.revision,time:Date.now()})
  cloudConflict=null
  cloudMessage('Synced · this device is connected')
  if(dialog.open)dialog.close()
  welcomeBack()
  hint('Cloud garden opened')
}
function cloudChoice(code,remote){
  cloudConflict={code,remote}
  cloudMessage('Two gardens to review · sync paused')
  hint('Review your cloud save in Settings')
}
async function syncWorld(mode='auto',input=''){
  if(cloudBusy||!writer||locked||repairing||(!cloudLink&&mode==='auto'))return
  if(cloudConflict&&mode==='auto')return
  clearTimeout(cloudTimer);cloudTimer=null
  cloudBusy=true
  cloudMessage('Checking cloud save…')
  cloudRefresh()
  const code=mode==='create'?CloudSave.generate():mode==='join'?CloudSave.normalize(input):cloudLink.code
  const snapshot=copy(confirmed)
  try{
    if(mode==='join'){
      cloudChoice(code,await CloudSave.request(code,'read'))
    }else if(mode==='create'||cloudPending()){
      const result=await CloudSave.request(code,mode==='create'?'create':'update',snapshot,cloudLink?.version)
      rememberCloud({code,version:result.version,revision:snapshot.revision,time:Date.now()})
      cloudMessage(cloudPending()?'Saved here · waiting to sync':'Synced · this device is connected')
      if(mode==='create'&&dialog.open&&$('#cloud-status'))cloudShowCode=true
      else if(mode==='create')hint('Save your private code in Settings → Cloud save')
    }else{
      const remote=await CloudSave.request(code,'read')
      if(!writer||locked)return
      if(remote.version===cloudLink.version)cloudMessage(cloudPending()?'Saved here · waiting to sync':'Synced · this device is connected')
      else if(!cloudPending()&&!dirty&&!dialog.open&&!target&&!keys.size)cloudInstall(code,remote)
      else cloudChoice(code,remote)
    }
  }catch(error){
    if(error.message==='409'){
      try{cloudChoice(code,await CloudSave.request(code,'read'))}
      catch{cloudMessage('Another device saved changes. Reconnect to review them.')}
    }else if(['404','code'].includes(error.message))cloudMessage('No garden found. Check the full code and try again.')
    else if(error.message==='invalid')cloudMessage('Cannot read this world. Refresh to check for a game update.')
    else cloudMessage('Cloud unavailable · your local garden is safe. Try again online.')
  }finally{
    cloudBusy=false
    if(cloudPending()&&!cloudConflict)cloudSchedule(60000)
    cloudRefresh()
  }
}
let cloudShowCode=false
function cloudPanel(){
  openPanel('Cloud save')
  const status=paragraph(cloudStatus||'This garden is saved on this device.','notice')
  status.id='cloud-status'
  status.setAttribute('role','status')
  if(cloudBusy)return
  if(cloudConflict){
    if(cloudLink)button('Copy my existing code',async()=>{
      try{await navigator.clipboard.writeText(CloudSave.display(cloudLink.code));cloudMessage('Code copied · keep it private')}
      catch{prompt('Keep this code private',CloudSave.display(cloudLink.code))}
    })
    const {code,remote}=cloudConflict
    const describe=world=>(world.name||'No cat yet')+' · '+world.coins+' coins · '+Layout.area(world.design)+' tiles · '+new Date(world.settled).toLocaleString()
    paragraph('This device · '+describe(confirmed))
    paragraph('Cloud · '+describe(remote.world))
    paragraph('Opening the cloud garden keeps the current one in Settings → Review pre-import world. You can also download it first.','sub')
    button('Export this device’s garden',()=>download(JSON.stringify(confirmed)))
    button('Open cloud garden',()=>{
      if(!confirm('Open the cloud garden on this device and keep a local backup of the current one?'))return
      try{cloudInstall(code,remote)}catch{cloudMessage('Could not finish connecting. Check storage and reload.')}
    })
    button('Keep this garden offline',disconnectCloud)
    return
  }
  if(!cloudLink){
    paragraph('Play on another device with a private code. Your garden is encrypted here before it travels to the cloud.')
    button('Create cloud save',()=>syncWorld('create')).className='primary'
    const label=document.createElement('label')
    label.className='save-code'
    label.textContent='Already have a save code?'
    const input=document.createElement('input')
    input.placeholder='Paste private code'
    input.autocomplete='off';input.spellcheck=false;input.type='password';input.maxLength=64
    label.append(input);panel.append(label)
    const join=button('Find my garden',()=>syncWorld('join',input.value))
    input.onkeydown=e=>{if(e.key==='Enter')join.click()}
  }else{
    button('Sync now',()=>syncWorld('manual')).className='primary'
    if(cloudShowCode){
      const field=document.createElement('input')
      field.className='private-code'
      field.value=CloudSave.display(cloudLink.code)
      field.setAttribute('aria-label','Private save code')
      field.readOnly=true
      field.onclick=()=>field.select()
      panel.append(field)
      button('Copy save code',async()=>{
        try{await navigator.clipboard.writeText(field.value);cloudMessage('Code copied · keep it private')}
        catch{field.select();cloudMessage('Select Copy to keep your code.')}
      })
      paragraph('On the other device, open Settings → Cloud save and paste this code. Keep it somewhere safe. Anyone with it can open and change this garden.','notice')
    }
    button(cloudShowCode?'Hide save code':'Show save code',()=>{cloudShowCode=!cloudShowCode;cloudPanel()})
    paragraph('Sync before switching devices. If you play offline, reconnect here first. Only saved builds travel with you.','sub')
    button('Disconnect this device',disconnectCloud)
  }
  paragraph('Keep a copy of your code. Without it or a connected device, this cloud garden cannot be recovered.','sub')
}
function disconnectCloud(){
  if(cloudLink&&!confirm('Disconnect here? Save your code first. Both gardens will remain, but this device will stop syncing.'))return
  try{localStorage.removeItem(cloudKey)}catch{cloudMessage('Could not disconnect. Try again.');return}
  clearTimeout(cloudTimer);cloudTimer=null
  cloudLink=null;cloudConflict=null;cloudShowCode=false
  cloudMessage('')
  settings()
}
