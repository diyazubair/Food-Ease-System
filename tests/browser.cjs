// Run against a preview built with the dummy environment described in docs/testing.md.
const {chromium} = require('playwright')
const assert = require('node:assert/strict')
;(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu']})
  try {
    const page = await browser.newPage({viewport:{width:1280,height:860}})
    page.setDefaultTimeout(3500)
    const errors = []
    page.on('pageerror',e=>errors.push(e.message))
    let role="donor",row,signupRedirect
    await page.route('https://**',route=>route.abort())
    await page.route('https://fonts.**',r=>r.abort())
    await page.route('https://test.supabase.co/**',async r=>{
      const req = r.request(), method = req.method()
      const url = new URL(req.url())
      const send = (json,status=200)=>r.fulfill({json,status})
      if(method==='OPTIONS') return r.fulfill({status:204})
      if(url.pathname.endsWith('/token')){
        if(req.postDataJSON().password==='invalid') return send({message:'Invalid credentials'},400)
        return send({access_token:'mock',refresh_token:'mock',expires_in:3600,token_type:'bearer',user:{id:'1',email:'test@example.org'}})
      }
      if(url.pathname.endsWith('/profiles')) return send({role,id:'1'})
      if(url.pathname.endsWith('/signup')){
        signupRedirect=url.searchParams.get('redirect_to')
        return send({id:'2',email:'test@example.org'})
      }
      if(url.pathname.endsWith('/logout')) return r.fulfill({status:204})
      if(method==='GET') return send(url.searchParams.has('id')?row:row?[row]:[])
      if(method==='DELETE') row=null
      else row={id:'123',review:'pending',...row,...req.postDataJSON()}
      return send({id:'123'})
    })
    await page.goto(process.env.TEST_URL || 'http://localhost:4173')
    const fill=(name,v)=>page.fill(':visible[name="'+name+'"]',v)
    const click=s=>page.click(s)
    const shown=s=>page.waitForSelector(s)
    const fits=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await click('text=Find food')
    await shown('#profile')
    assert.equal(await page.inputValue('#profile select'),'beneficiary')
    for(const [field,value] of Object.entries({full_name:'Demo User',phone:'03000000000',location:'Lahore',email:'test@example.org',password:'test-only',confirm:'test-only'})) await page.fill('#profile [name='+field+']',value)
    await click('#profile button')
    await shown('#message')
    assert.equal(signupRedirect, new URL('.',process.env.TEST_URL || 'http://localhost:4173').href)
    await click('#guest a[href="#login"]')
    await shown('#signin')
    await fill('email','test@example.org')
    await fill('password','invalid')
    await click('#signin button')
    await shown('.error')
    await fill('password','fixture')
    await click('#signin button')
    await shown('#empty')
    await click('a[href="#new"]')
    await page.setViewportSize({width:360,height:800})
    await shown('#listing')
    await fits()
    for(const [name,v] of Object.entries({food_name:'Bread',category:'Bakery',quantity:'0',pickup_location:'Lahore',collection_start:'2030-05-01T11:00',collection_end:'2030-05-01T10:00'})) await fill(name,v)
    await click('#listing button')
    assert(await page.locator('[name=quantity]:invalid').count())
    await fill('quantity','3')
    await click('#listing button')
    assert(await page.locator('[name=collection_end]:invalid').count())
    await fill('collection_end','2030-05-01T14:00')
    await click('#listing button')
    await shown('td b')
    await fits()
    await page.reload()
    await shown('td b')
    await click('text=Edit')
    await shown('#listing')
    assert.equal(await page.inputValue('[name=food_name]'),'Bread')
    await fill('food_name','Loaf')
    await click('#listing button')
    await shown('td b:text("Loaf")')
    const checkVisibility = async (label, detail) => {
      await shown('td b:text("Loaf")')
      assert.equal(await page.locator('tbody .badge').innerText(), label)
      assert.equal(await page.locator('tbody td:nth-child(4) small').first().textContent(), detail)
      const totals = await page.locator('#stats strong').allTextContents()
      assert.deepEqual(totals, label === 'Visible' ? ['1','1','0'] : ['1','0','1'])
    }
    await checkVisibility('Hidden', 'Awaiting approval · Pickup enabled')
    await fits()
    for (const [review, detail] of [
      ['flagged','Flagged · Pickup enabled'], ['restricted','Restricted · Pickup enabled'],
      ['removed','Removed'], ['approved','Approved · Pickup enabled']
    ]) {
      row.review = review
      await page.reload()
      await checkVisibility(review === 'approved' ? 'Visible' : 'Hidden', detail)
    }
    const end = row.collection_end
    row.collection_end = '2020-01-01T00:00Z'
    const start = row.collection_start
    row.collection_start = '2019-12-31T23:00Z'
    await page.reload()
    await checkVisibility('Hidden', 'Approved · Expired')
    Object.assign(row, {collection_start:start, collection_end:end})
    await page.reload()
    await checkVisibility('Visible', 'Approved · Pickup enabled')
    await click('text=Status')
    await shown('tbody .off')
    await checkVisibility('Hidden', 'Approved · Unavailable')
    await page.setViewportSize({width:1280,height:860})
    await fits()
    await click('tbody .danger')
    await click('dialog [autofocus]')
    assert.equal(row.food_name,'Loaf')
    await click('tbody .danger')
    await click('dialog .danger')
    await shown('#empty')
    assert.equal(row,null)
    await click('#logout')
    await shown('#signin')
    row={id:'456',food_name:'Dates',pickup_location:'Lahore',quantity:1,quantity_unit:'box',available:true,review:'approved',category:'Fruit',latitude:31.52,longitude:74.35,collection_start:'2030-01-01T09:00Z',collection_end:'2030-01-01T10:00Z'}
    for(role of ['beneficiary','admin']){
      await fill('email','test@example.org')
      await fill('password','fixture')
      await click('#signin button')
      await shown('#results article')
      await page.fill('#filters [name=food_name]','missing')
      await shown('text=No matching donations.')
      await click('text=Clear filters')
      await shown('#results article')
      if(role==='beneficiary'){
        await click('text=View map')
        await shown('#map path')
        await click('#map path')
        await shown('.leaflet-popup')
      }
      await click('#results a')
      await shown('article.stack')
      if(role==='admin'){
        await page.selectOption('select[name=review]','flagged')
        await page.fill('textarea[name=reason]','Check pickup')
        await click('text=Save review')
        await shown('#results article')
        assert.equal(row.review,'flagged')
      }
      await click('#logout')
      await shown('#signin')
    }
    assert.deepEqual(errors,[])
    console.log('PASS login, dashboard, validation, CRUD, refresh, status, cancellation, widths, logout')
  } finally {await browser.close()}
})()
