const assert=require('node:assert/strict')
const {randomBytes}=require('node:crypto')
const token=randomBytes(32).toString('hex')
const payload=()=>randomBytes(150).toString('base64')
async function send(action,status,extra={},origin='https://whereliliesbloom.vercel.app'){
  const r=await fetch('https://whereliliesbloom-saves.vercel.app/api/world',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({action,token,...extra})})
  assert.equal(r.status,status,action+' returned '+r.status)
  return r.ok?r.json():null
}
async function run(){
  await send('read',403,{},'https://example.org')
  await send('read',400,{token:'bad'})
  await send('read',404)
  const first=randomBytes(7400).toString("base64")
  const {version}=await send('create',200,{payload:first})
  assert.ok(version)
  assert.deepEqual(await send('read',200),{version,payload:first})
  const next=payload()
  const updated=await send('update',200,{version,payload:next})
  await send('update',409,{version,payload:payload()})
  assert.deepEqual(await send('read',200),{version:updated.version,payload:next})
  console.log('Cloud origin, credential format, missing world, create, read, update and stale write checks passed')
}
run().catch(e=>{console.error(e.message);process.exitCode=1})
