'use strict'
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const context=await browser.newContext({viewport:{width:1360,height:850}})
    const page=await context.newPage()
    page.setDefaultTimeout(5000)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    const url='http://127.0.0.1:8179/'
    await page.goto(url)
    await page.waitForFunction(()=>localStorage.getItem('lilies.v4'))
    const other=await context.newPage()
    await other.goto(url)
    await other.waitForFunction(()=>document.querySelector('#warning').textContent.includes('another tab'),null,{timeout:5000})
    await other.close()
    await page.evaluate(()=>{earn(s,300);s.light='Night';s.tier=2;save()})
    await page.reload()
    await page.waitForFunction(()=>writer&&last>0)
    if(process.env.LILIES_SCREENSHOT)await page.screenshot({path:process.env.LILIES_SCREENSHOT})
    const press=name=>page.getByRole('button',{name,exact:true}).click()
    for(const [width,height] of [[390,844],[844,390],[320,568]]){
      await page.setViewportSize({width,height})
      await press('Build')
      await page.getByText('Add room',{exact:true}).click()
      await press('Undo')
      await press('Redo')
      const save=page.getByText('Save · 36 coins',{exact:true})
      assert.ok(await save.isEnabled())
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      if(width===320)await save.click()
      else {page.once('dialog',dialog=>dialog.accept());await press('Cancel')}
    }
    await page.reload()
    await page.waitForFunction(()=>writer&&last>0)
    assert.equal(await page.evaluate(()=>Layout.area(s.design)),42)
    assert.deepEqual(errors,[])
    console.log('Passed Chrome session, tab lock, responsive builder, reload')
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
