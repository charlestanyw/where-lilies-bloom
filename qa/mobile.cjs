'use strict'
const {webkit,devices}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.LILIES_URL||'http://127.0.0.1:8179/'
async function check(browser,width,height,play){
  const page=await browser.newPage({...devices['iPhone 15'],viewport:{width,height}})
  const errors=[]
  page.on('pageerror',error=>{errors.push(error.message);console.error(error.message)})
  const shot=async name=>{
    if(process.env.LILIES_SCREENSHOTS)await page.screenshot({scale:'css',path:process.env.LILIES_SCREENSHOTS+'/'+width+'-'+name+'.png'})
  }
  page.setDefaultTimeout(6500)
  const tap=name=>page.getByRole('button',{name,exact:true}).tap()
  try{
    const response=await page.goto(url)
    assert.equal(response.status(),200)
    await page.waitForFunction(()=>localStorage.getItem('lilies.v4'))
    await tap('Build')
    await shot('builder')
    await tap('+ Add room')
    await shot('size')
    await tap('Decrease Width')
    await tap('Increase Depth')
    await tap('Undo')
    await page.getByText('Depth 3',{exact:true}).waitFor()
    await tap('Redo')
    await page.getByText('Depth 4',{exact:true}).waitFor()
    await tap('Done sizing')
    await tap('Undo')
    await tap('Redo')
    await tap('Save · 36 coins')
    await page.reload()
    await page.waitForFunction(()=>writer&&last>0)
    assert.equal(await page.evaluate(()=>Layout.area(s.design)),42)
    assert.equal(await page.evaluate(()=>s.coins),24)
    await tap('Build')
    await tap('Garden')
    await tap('Tree')
    const paper=page.locator('#paper')
    const bounds=await paper.boundingBox()
    await paper.tap({position:{x:bounds.width/2+4,y:bounds.height/2+1}})
    assert.ok(await page.locator('#commit button').isDisabled())
    assert.match(await page.locator('#advice').innerText(),/growing beds/)
    await paper.tap({position:{x:bounds.width/2,y:bounds.height*.8}})
    await page.locator('#commit button:enabled').waitFor()
    await tap('Undo')
    assert.ok(await page.locator('#commit button').isDisabled())
    await tap('Rooms')
    await tap('New plan')
    await tap('New floor plan')
    await tap('Undo')
    await tap('Cancel')
    if(play){
      await tap('Florist')
      await tap('Grow your first bouquet')
      await tap('Plant 3 lilies · one of each')
      await shot('garden')
      await page.locator('.plot').first().tap()
      await tap('Water · bloom 10s sooner')
      await page.getByText('Take cuttings · 3',{exact:true}).waitFor({timeout:36000})
      await tap('Take cuttings · 3')
      await tap('Wrap Lake bouquet · 24 coins')
      await tap('Rose')
      await shot('wrap')
      await tap('Wrap & sell for 24 coins')
      await page.reload()
      await page.waitForFunction(()=>writer&&last>0)
      assert.equal(await page.evaluate(()=>s.coins),48)
      await tap('Bag')
      await page.getByText('Bouquet collection · 1 of 4').waitFor()
    }
    assert.deepEqual(errors,[])
    console.log('Passed WebKit touch',width,height,play?'including garden and bouquet':'')
  }catch(e){await shot('error');throw e}
  finally{await page.close()}
}
async function main(){
  const browser=await webkit.launch()
  try{
    const results=await Promise.allSettled([[390,664,true],[320,510],[844,330],[375,565]].map(args=>check(browser,...args)))
    for(const result of results)if(result.status==='rejected'){console.error(result.reason.message.slice(0,550));process.exitCode=1}
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
