'use strict'
// Capture only synthetic game data from a clean browser on the old release.
// After publishing, reuse its origin storage in another clean context.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const fixture=require('../test/fixtures/published-v4.json')
const origin='https://whereliliesbloom.vercel.app'
const [mode,file]=process.argv.slice(2)
async function main(){
  assert.ok(['before','after','preview'].includes(mode)&&file,'Usage: node qa/update.cjs before|preview|after <temporary-file>')
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const saved=mode==='before'?null:JSON.parse(fs.readFileSync(file,'utf8'))
    const context=await browser.newContext({storageState:saved?.storage})
    const page=await context.newPage()
    page.setDefaultTimeout(9000)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    const candidate=fs.readFileSync(path.join(__dirname,'../release/index.html'),'utf8')
    if(mode==='preview')await page.route(origin+'/',route=>route.fulfill({contentType:'text/html',body:candidate}))
    const response=await page.goto(origin+'/')
    assert.equal(response.status(),200)
    if(saved)assert.equal((await response.text())===candidate,true,'Production HTML differs from the tested release')
    const ready=()=>page.waitForFunction(()=>writer&&!locked&&last>0)
    await ready()
    const button=name=>page.getByRole('button',{name,exact:true})
    if(!saved){
      await page.evaluate(data=>{
        data.settled=Date.now()
        localStorage.setItem('lilies.v4',JSON.stringify(data))
      },fixture)
      await page.reload()
      await ready()
      await button('Build').click()
      await button('Add room').click()
      await page.waitForFunction(()=>localStorage.getItem('lilies.builder.v1'))
      const storage=await context.storageState()
      storage.cookies=[]
      storage.origins=storage.origins.filter(o=>o.origin===origin)
      for(const o of storage.origins)o.localStorage=o.localStorage.filter(e=>e.name.startsWith('lilies.'))
      fs.writeFileSync(file,JSON.stringify({storage}),{flag:'wx',mode:0o600})
    }else{
      const data=Object.fromEntries(saved.storage.origins[0].localStorage.map(e=>[e.name,e.value]))
      const before=JSON.parse(data['lilies.v4'])
      const now=await page.evaluate(()=>JSON.parse(JSON.stringify(s)))
      for(const field of Object.keys(before)){
        if(!['revision','credit','earned','settled','coins'].includes(field))assert.deepEqual(now[field],before[field],field)
      }
      assert.ok(now.coins>=before.coins&&now.earned>=before.earned)
      assert.equal(await page.evaluate(()=>localStorage.getItem('lilies.v4.beforeUpdate')),data['lilies.v4'])
      await button('Build').click()
      await button('Resume').click()
      await button('Save · 36 coins').click()
      await page.reload()
      await ready()
      assert.equal(await page.evaluate(()=>Layout.area(s.design)),42)
      assert.equal(await page.evaluate(()=>localStorage.getItem('lilies.v4.beforeUpdate')),data['lilies.v4'])
      await button('Settings').click()
      const review=button('Review pre-update world')
      page.once('dialog',dialog=>dialog.dismiss())
      await review.click()
      assert.equal(await page.evaluate(()=>Layout.area(s.design)),42)
      page.once('dialog',dialog=>dialog.accept())
      await review.click()
      await page.reload()
      await ready()
      assert.deepEqual(await page.evaluate(()=>s.design),before.design)
      assert.equal(await page.evaluate(()=>s.name),before.name)
    }
    assert.deepEqual(errors,[])
    console.log('Update check passed:',mode)
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
