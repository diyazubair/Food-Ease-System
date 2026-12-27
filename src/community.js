import { matchesPickup, orderPickups } from './pickup.js'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const $ = s=>document.querySelector(s)
const root = $('#community')
let map
export function clearMap(){
  map?.remove()
  map = null
}
function baseMap(id){
  clearMap()
  map = L.map(id).setView([31.52,74.35],11)
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
    maxZoom:19, attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(map)
  return map
}
export function picker(form){
  const details = form.querySelector('details')
  details.open=false
  details.ontoggle=()=>{
    if(!details.open || !details.offsetWidth) return
    const m = baseMap('picker')
    const {latitude,longitude}=form.elements
    let pin
    function draw(){
      pin?.remove()
      pin = null
      if(latitude.value && longitude.value && latitude.validity.valid && longitude.validity.valid){
        const point=[+latitude.value,+longitude.value]
        pin=L.circleMarker(point,{radius:10,color:'#176b4d',fillOpacity:1}).addTo(m)
        m.panTo(point)
      }
    }
    // Hide the previous pin as soon as either coordinate is cleared or invalid.
    latitude.oninput=longitude.oninput=()=>{
      pin?.remove()
      pin = null
    }
    latitude.onchange=longitude.onchange=draw
    m.on('click',({latlng})=>{
      latitude.value=latlng.lat.toFixed(6)
      longitude.value=latlng.wrap().lng.toFixed(6)
      // Programmatic value changes do not fire input events on the form.
      latitude.setCustomValidity('')
      longitude.setCustomValidity('')
      draw()
    })
    draw()
  }
}
const home=`<div class="hero"><div><h1>Share good food.<br>Fight food waste.</h1>
<p>Connect surplus food with people who need it. Share a meal or find a pickup near you.</p>
<div class="actions"><a class="button primary" href="#join">Donate food</a><a class="button" href="#join/beneficiary">Find food</a></div></div>
<div class="welcome"><h2>How Food-Ease works</h2><ol><li>List surplus food and a pickup time.</li><li>Administrators review the listing.</li><li>Beneficiaries find a suitable donation and check collection details.</li></ol></div></div>
<div class="cards"><article class="card"><h2>For donors</h2><p>Update quantities and mark donations unavailable when collected.</p></article>
<article class="card"><h2>For beneficiaries</h2><p>Filter by food, dietary information and pickup area.</p></article>
<article class="card"><h2>Food safety</h2><p>Review allergens, storage and collection times before arranging a pickup.</p></article></div>`

function fields(){
  return `<label>Full name<input name="full_name" required minlength="2" maxlength="100" autocomplete="name"></label>
  <label>Phone number<input type="tel" name="phone" required placeholder="+92…" autocomplete="tel"></label>
  <label>Location<input name="location" required minlength="2" maxlength="200" autocomplete="address-level2"></label>`
}
export function account({client,user,profile,message,result,route}){
  const signup=!user
  const edit=!!profile
  root.hidden=false
  if(signup && !location.hash.startsWith('#join')){
    if(location.hash==='#login') { root.hidden=true; $('#login').hidden=false }
    else root.innerHTML=home
    return
  }
  root.innerHTML=`<form id="profile" class="card stack"><h1>${edit?'My account':signup?'Join Food-Ease':'Complete your profile'}</h1>
    ${edit?'<b></b>':'<label>Account type<select name="role"><option value="donor">Donor</option><option value="beneficiary">Beneficiary</option></select></label>'}
    ${fields()}<label>Email address<input type="email" name="email" autocomplete="email" required ${signup?'':'readonly'}></label>
    ${signup?'<label>Password<input type="password" name="password" minlength="8" autocomplete="new-password" required></label><label>Confirm password<input type="password" name="confirm" autocomplete="new-password" required></label>':''}
    <div class="actions"><button class="primary">${signup?'Create account':'Save changes'}</button>
    <a href="${signup?'#login':'#list'}">${signup?'Already registered? Log in':'Back'}</a></div></form>`
  const form=$('#profile')
  if(!edit) form.elements.role.value=location.hash.includes('beneficiary')?'beneficiary':'donor'
  if(user) form.elements.email.value=user.email
  if(edit){
    $('#profile b').textContent=profile.role
    for(const key of ['phone','full_name','location']) form.elements[key].value=profile[key]
  }
  form.onsubmit=async e=>{
    e.preventDefault()
    const {email,password,confirm,...data}=Object.fromEntries(new FormData(form))
    data.phone=data.phone.replace(/[ ()-]/g,'')
    data.full_name=data.full_name.trim()
    data.location=data.location.trim()
    if(!/^[+]?[0-9]{7,15}$/.test(data.phone)) return message('Use 7–15 digits for the phone number.',true)
    if(data.full_name.length<2 || data.location.length<2) return message('Enter a name and location of at least two characters.',true)
    if(password!==confirm) return message('The passwords do not match.',true)
    form.querySelector('button').disabled=true
    try{
      if(signup){
        // Keep the app's port and deployment folder, excluding the signup route and query.
        const emailRedirectTo = new URL('.', window.location.href).href
        const session=result(await client.auth.signUp({
          email, password, options: {data, emailRedirectTo}
        })).session
        form.reset()
        if(!session) message('Check your email for a confirmation link. Open it on this device while Food-Ease is running. If already registered, use Log in.')
      }else{
        const table=client.from('profiles')
        result(await (edit?table.update(data).eq('id',user.id):table.insert(data)).select('id').single())
        if(location.hash==='#list') await route()
        else location.hash='list'
        if(edit) alert('Account updated.')
      }
    }catch(err){message(err.message || 'Could not save the account.',true)}
    finally{form.querySelector('button').disabled=false}
  }
}

export function directory({rows,profile,client,route,result,message,format,element}){
  const admin=profile.role==='admin'
  const hash=location.hash
  const link=(href,text)=>{const a=element('a',text,'button');a.href=href;return a}
  const when=r=>format.formatRange(new Date(r.collection_start),new Date(r.collection_end))
  const status=r=>r.collected_at?'Collected':r.claimed_by&&Date.parse(r.collection_end)>Date.now()?'Claimed':r.review+' · '+(!r.available?'Unavailable':Date.parse(r.collection_end)<=Date.now()?'Expired':'Available')
  const selected=rows.find(r=>'#details/'+r.id===hash)
  const pin=r=>r.latitude!=null && r.longitude!=null
  root.hidden=false
  if(hash.startsWith('#details/')){
    root.innerHTML='<a href="#list">← Back to listings</a>'
    if(!selected) {root.append(element('p','This listing is no longer available.'));return}
    const r=selected
    const box=element('article','','card stack')
    root.append(box)
    box.append(element('h1',r.food_name),element('b',status(r)))
    for(const [title,value] of Object.entries({
      Category:r.category,Quantity:r.quantity+' '+r.quantity_unit,'Pickup location':r.pickup_location,
      'Collection window':when(r),'Dietary information':r.dietary_info,
      'Prepared at':r.prepared_at&&format.format(new Date(r.prepared_at)),
      'Best before':r.best_before&&format.format(new Date(r.best_before)),
      'Description and storage':r.description,...(admin?{'Donor ID':r.donor_id,'Review reason':r.reason}:{})
    })){
      box.append(element('b',title),element('p',value||'Not provided'))
    }
    if(pin(r)){
      const div=element('div','','map')
      box.append(div)
      const point=[r.latitude,r.longitude]
      L.circleMarker(point,{color:'#176b4d',fillOpacity:1}).addTo(baseMap(div).setView(point,16))
    }
    box.append(link('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(pin(r)?[r.latitude,r.longitude].join(','):r.pickup_location),'Open pickup in Google Maps'))
    if (!admin) {
      const mine = !!r.claimed_by && r.claimed_by === profile.id
      const summary = r.quantity+' '+r.quantity_unit+' of '+r.food_name
      const info = element('section','','reservation')
      const action = element('button',mine?'Release claim':'Claim donation',mine?'danger':'primary')
      info.append(element('strong',mine?'Your pickup code · '+r.pickup_code:'Reserve this pickup'),
        element('p',mine?'Show this code to the donor at collection. Release your claim if you cannot attend.':
          'One person collects the whole listing. Wait for your pickup code before travelling.'),action)
      box.children[1].after(info)
      action.onclick=async()=>{
        if(!confirm(mine?'Release '+summary+' for another beneficiary?':'Claim all '+summary+' for pickup at '+r.pickup_location+'?')) return
        action.disabled=true
        try {
          const change=client.from('donations').update({claimed_by:mine?null:profile.id})
            .eq('id',r.id).eq('version',r.version)
          if(mine) change.eq('claimed_by',profile.id)
          else change.is('claimed_by',null)
          const saved=result(await change.select('id').maybeSingle())
          if(!action.isConnected) return
          await route()
          if(!saved) message('This offer changed or was already claimed. Check My claims before travelling.',true)
          else message(mine?'Claim released.':'Donation claimed. Your pickup code is saved in My claims.')
        } catch {
          if(action.isConnected) message('Could not confirm this change. Refresh and check My claims before retrying.',true)
        } finally {action.disabled=false}
      }
    }
    if(admin && r.review!=='removed'){
      const review=element('form','','stack')
      review.innerHTML=`<h2>Review listing</h2><p>Check preparation, storage, allergens, pickup window and location against the platform rules.</p>
        <label>Decision<select name="review"><option value="pending">Keep pending</option><option value="approved">Approve</option><option value="flagged">Flag</option><option value="restricted">Restrict</option><option value="removed">Remove from directory permanently</option></select></label>
        <label>Reason visible to donor<textarea name="reason" maxlength="500"></textarea></label><button class="primary">Save review</button>`
      box.append(review)
      review.elements.review.value=r.review
      review.elements.reason.value=r.reason||''
      review.onsubmit=async e=>{
        e.preventDefault()
        const decision=review.elements.review.value, reason=review.elements.reason.value.trim()
        if(!['pending','approved'].includes(decision)&&!reason) return message('Enter a reason for this decision.',true)
        if(decision==='removed'&&!confirm('Permanently remove this listing from discovery?')) return
        review.querySelector('button').disabled=true
        try{
          result(await client.from('donations').update({review:decision,reason}).eq('id',r.id).eq('version',r.version).select('id').single())
          location.hash='list'
        }catch{message('Review failed. Refresh and check whether the listing changed.',true)}
        finally{review.querySelector('button').disabled=false}
      }
    }
    return
  }
  const claims=!admin && hash==='#claims'
  const mine=rows.filter(r=>r.claimed_by && r.claimed_by===profile.id)
  if(!admin) rows=claims?mine:rows.filter(r=>!r.claimed_by)
  const mapped=hash==='#map'&&!admin
  root.innerHTML=`<div class="top"><div><h1>${admin?'Food safety and compliance':claims?'My claims':'Find food near you'}</h1>
  <p>${admin?'Review donations and monitor flagged listings.':claims?'Active pickups only. Open a listing for its code or to release it.':'Claim a donation before travelling. Each listing has one pickup.'}</p></div>
  ${admin?'<a class="button" href="#flagged">Flagged listings</a>':mapped?'<a class="button" href="#list">List view</a>':'<a class="button" href="#map">View map</a>'}</div>
  <div id="counts" class="cards"></div>
  <form id="filters" class="card cards"><label>Food name<input name="food_name" type="search"></label>
  <label>Location<input name="pickup_location" type="search"></label><label>Category<input name="category" type="search"></label>
  <label>Dietary information<input name="dietary_info" type="search"></label>
  ${admin?'<label>Review status<select name="review"><option value="">All</option><option>pending</option><option>approved</option><option>flagged</option><option>restricted</option><option>removed</option></select></label>':''}
  ${admin?'':'<label>Pickup time<select id="pickup-time"><option value="">Any time</option><option value="now">Open now</option><option value="later">Starts later</option></select></label>'}
  ${admin?'':'<label>Sort by<select id="pickup-order"><option value="">Newest first</option><option value="deadline">Closing soonest</option></select></label>'}
  <div class="actions"><button class="primary">Search</button><button type="reset">Clear filters</button></div></form>
  <h2 id="total" aria-live="polite" aria-atomic="true"></h2><div class="map" id="map" hidden></div><div id="results" class="cards"></div>`
  if(!admin) {
    const links=element('div','','actions')
    links.append(link(claims?'#list':'#claims',claims?'Browse donations':'My claims ('+mine.length+')'))
    const refresh=element('button','Refresh')
    refresh.onclick=route
    links.append(refresh)
    $('#counts').before(links)
  }
  const filters=$('#filters')
  if(admin){
    for(const state of ['pending','flagged','approved']){
      $('#counts').append(element('b',state+' · '+rows.filter(r=>r.review===state).length,'card'))
    }
    if(hash==='#flagged') filters.elements.review.value='flagged'
  }
  function draw(){
    const criteria=[...new FormData(filters)]
    const now = Date.now()
    const pickup = filters.querySelector('#pickup-time')?.value
    const filtered=rows.filter(r=>(admin||matchesPickup(r,pickup,now))&&criteria.every(([k,v])=>String(r[k]??'').toLowerCase().includes(v.toLowerCase().trim())))
    const matches = orderPickups(filtered, filters.querySelector('#pickup-order')?.value)
    const summary = matches.length
      ? matches.length + (matches.length === 1 ? ' listing' : ' listings')
      : 'No matching donations.'
    $('#results').replaceChildren()
    clearMap()
    const pins=matches.filter(pin)
    $('#map').hidden=!mapped||!pins.length
    const mapSummary = mapped && matches.length
      ? ' · ' + pins.length + ' pinned.' + (pins.length < matches.length ? ' Open details for unpinned addresses.' : '')
      : ''
    $('#total').textContent = summary + mapSummary
    if(mapped){
      if(pins.length){
        const m=baseMap('map')
        m.fitBounds(pins.map(r=>[r.latitude,r.longitude]),{maxZoom:15,padding:[25,25]})
        for(const r of pins){
          const pop=element('div','')
          pop.append(element('b',r.food_name),element('p',r.pickup_location),link('#details/'+r.id,'View details'))
          L.circleMarker([r.latitude,r.longitude],{radius:10,color:'#10523a',fillOpacity:1}).addTo(m).bindPopup(pop)
        }
      }
    }
    for(const r of matches){
      const card=element('article','','card')
      card.append(element('span',admin?status(r):claims?'Claimed by you':'Available','badge'),element('h2',r.food_name),
        element('p',r.category+' · '+r.quantity+' '+r.quantity_unit),element('p',r.dietary_info||'Dietary details not provided'),
        element('b',r.pickup_location),element('p',when(r)),link('#details/'+r.id,admin?'Review listing':claims?'Show pickup code':'View details'))
      $('#results').append(card)
    }
  }
  filters.onsubmit=e=>{e.preventDefault();draw()}
  filters.onreset=()=>setTimeout(()=>{if(filters.isConnected) draw()},0)
  filters.oninput=draw
  draw()
}
