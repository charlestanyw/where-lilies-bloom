'use strict'
const assert=require('node:assert/strict')
const {chromium,webkit,devices}=require('playwright')
const url=process.env.LILIES_URL||'http://127.0.0.1:8179/'
async function play(engine,options){
  const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{})
  try{
    const page=await browser.newPage(options)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.setDefaultTimeout(8000)
    const click=name=>page.getByRole('button',{name,exact:typeof name==='string'})[options.hasTouch?'tap':'click']()
    const ready=()=>page.waitForFunction(()=>writer&&!locked&&last>0)
    async function shot(name){
      if(process.env.LILIES_SCREENSHOTS)await page.screenshot({scale:'css',path:process.env.LILIES_SCREENSHOTS+'/'+engine.name()+'-'+name+'.png'})
      assert.ok(await page.evaluate(()=>document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth+1))
    }
    assert.equal((await page.goto(url)).status(),200)
    await ready()
    // A returning player on the prior release, just short of unlocking koi.
    await page.evaluate(()=>{
      const fixture=start(Date.now()-3600000)
      fixture.flowers=[20,20,20]
      for(let i=0;i<4;i++)sell(fixture,i,0)
      earn(fixture,839)
      fixture.noticeSeen=true
      fixture.moved=true
      delete fixture.stories
      localStorage.setItem('lilies.v4',JSON.stringify(fixture))
    })
    await page.reload()
    await ready()
    await click(/Welcome back/)
    await click('Lakeside picnic · New')
    await shot('picnic')
    await click('Choose a bouquet')
    await click(/^Lake bouquet/)
    await click('Plum')
    await click('Deliver for 24 coins')
    await click('Read reply')
    await click('Neighbourhood')
    await click('Evening market')
    await click('Choose a bouquet')
    await click(/^Ruby posy/)
    await click('Deliver for 12 coins')
    await click('Read reply')
    await click('Mist')
    await shot('market')
    await click('Neighbourhood')
    await click('The seed swap')
    await click('Wrap Ruby posy')
    await click('Deliver for 24 coins')
    await click('Read reply')
    await click('Neighbourhood')
    await shot('orders')
    await click('The corner bakery')
    await page.reload()
    await ready()
    assert.deepEqual(await page.evaluate(()=>[s.coins,s.earned,s.stories.lantern,s.stories.picnic.paper,s.stories.completed,s.stories.latest.read,storyOrders(s)[0].seen]),[1020,960,2,1,1,true,true])
    assert.deepEqual(errors,[])
    console.log('Passed return, migration, picnic, market, commissions and reload in',engine.name())
  }catch(e){console.error(engine.name(),e.message.slice(0,650));process.exitCode=1}
  finally{await browser.close()}
}
Promise.all([play(chromium,{viewport:{width:1366,height:768}}),play(webkit,{...devices['iPhone 15'],viewport:{width:375,height:610}})]).catch(e=>{console.error(e);process.exitCode=1})
