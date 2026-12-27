import {account,directory,clearMap,picker} from './community.js'
import { createClient } from '@supabase/supabase-js'

const $ = selector => document.querySelector(selector)
const form = $('#listing')
const dialog = $('dialog')
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
let expiryTimer, client, user, revision = 0, busy = false, notice = ''
const dates = ['collection_start','collection_end','prepared_at','best_before']

function message(text = '', error = false) {
  const box = $('#message')
  box.hidden = !text
  box.textContent = text
  box.classList.toggle('error', error)
  if (error) box.scrollIntoView({block:'center'})
}

function element(tag, text, cls = '') {
  const node = document.createElement(tag)
  node.textContent = text
  node.className = cls
  return node
}

function result({data,error}) {
  if (error) throw error
  return data
}

function local(value) {
  const date = new Date(value)
  return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16)
}
const format = new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'})

function details(row) {
  return `${row.quantity} ${row.quantity_unit} · ${row.pickup_location}`
}

function promptUser(title, body, callback) {
  $('#title').textContent = title
  $('dialog p').textContent = body
  $('dialog .danger').hidden = !callback
  $('dialog [autofocus]').textContent = callback ? 'Cancel' : 'Close'
  dialog.returnValue = ''
  dialog.onclose = () => {
    if (dialog.returnValue === 'confirm') callback?.()
  }
  dialog.showModal()
}

function renderRows(rows) {
  // Match the beneficiary visibility rule in supabase/community.sql.
  const now = Date.now()
  const expired = row => Date.parse(row.collection_end) <= now
  const visible = row => !row.claimed_by && row.review === 'approved' && row.available && Date.parse(row.collection_end) > now
  const reviewLabels = {
    pending: 'Awaiting approval', approved: 'Approved', flagged: 'Flagged',
    restricted: 'Restricted', removed: 'Removed'
  }
  const count = rows.filter(visible).length
  $('#stats').replaceChildren()
  for (const [title,value,caption] of [
    ['Total listings',rows.length,'All your donations'],
    ['Visible',count,'Shown in beneficiary search'],
    ['Hidden',rows.length-count,'Excluded from beneficiary search']
  ]) {
    const card = element('article','','card')
    card.append(element('p',title),element('strong',value),element('small',caption))
    $('#stats').append(card)
  }
  $('table').hidden = !rows.length
  $('#empty').hidden = !!rows.length
  $('tbody').replaceChildren()
  for (const row of rows) {
    const tr = $('tbody').insertRow()
    tr.insertCell().append(element('b',row.food_name),element('small',row.category+' • '+row.pickup_location))
    const quantity = tr.insertCell()
    quantity.dataset.label = 'Quantity'
    quantity.textContent = row.quantity+' '+row.quantity_unit
    const slot = tr.insertCell()
    slot.dataset.label = 'Pickup'
    slot.textContent = format.formatRange(new Date(row.collection_start),new Date(row.collection_end))
    const status = tr.insertCell()
    const reserved = row.claimed_by && !expired(row)
    const pickup = row.collected_at ? 'Collected' : reserved ? 'Claimed · '+row.pickup_code : expired(row) ? 'Expired' : row.available ? 'Pickup enabled' : 'Unavailable'
    const review = reviewLabels[row.review] || 'Review unknown'
    const listed = visible(row)
    status.append(
      element('span', listed ? 'Visible' : 'Hidden', listed ? 'badge' : 'badge off'),
      element('small', row.review === 'removed' ? review : review + ' · ' + pickup)
    )
    if (row.reason) status.append(element('small', row.reason))
    const actions = element('div','','actions')
    tr.insertCell().append(actions)
    const button = (text,fn,cls) => {
      const btn = element('button',text,cls)
      btn.onclick = fn
      btn.setAttribute('aria-label',text+' · '+row.food_name)
      actions.append(btn)
      return btn
    }
    if (reserved) {
      button('Mark collected', () => {
        if (confirm('Check pickup code '+row.pickup_code+' with the beneficiary. Confirm handover of the entire donation?')) {
          save(row.id,{available:false,collected_at:new Date().toISOString()},'Pickup completed.',row.version)
        }
      },'primary')
      continue
    }
    if(row.review!=='removed' && !row.collected_at){
    button('Edit',()=>location.hash='edit/'+row.id)
    button('Status',()=>!row.available && Date.parse(row.collection_end)<=Date.now()?message('Edit the expired pickup window first.',true):save(row.id,{available:!row.available},'Availability updated.')).title =
      row.available?'Mark unavailable':'Mark available'
    }
    button('Delete',()=>promptUser('Delete '+row.food_name+'?',details(row)+'. This action cannot be undone.',
      ()=>save(row.id,null,'Listing deleted.')),'danger')
  }
}

function own() {
  return client.from('donations').select('*').eq('donor_id',user.id)
}

async function route() {
  const token = ++revision
  clearTimeout(expiryTimer)
  clearMap()
  $('#community').replaceChildren()
  dialog.close()
  for (const section of document.querySelectorAll('section')) section.hidden = true
  $('#links').hidden = !user
  window.scrollTo(0,0)
  $('#guest').hidden=!!user
  const context={user,client,route,message,result,element,format}
  if (!user) {
    message()
    account(context)
    return
  }
  const hash = location.hash
  const edit = hash.startsWith('#edit/')
  message('Loading listings…')
  try {
    const profiles=client.from('profiles')
    let profile=result(await profiles.select('*').eq('id',user.id).maybeSingle())
    if(token!==revision) return
    if(!profile){
      const {role,full_name,phone,location:area}=user.user_metadata||{}
      if(['donor','beneficiary'].includes(role)&&full_name&&phone&&area){
        const created=await profiles.insert({role,full_name,phone,location:area}).select('*').single()
        if(token!==revision) return
        profile=created.data
      }
    }
    const role=profile?.role
    $('#start').textContent=role==='admin'?'Moderation':role==='beneficiary'?'Browse donations':'My listings'
    if(!profile||hash==='#account'){
      message()
      account({...context,profile})
      return
    }
    if(role!=='donor'){
      const rows=[]
      while(true){
        const page=result(await client.from('donations').select('*').order('created_at',{ascending:false}).order('id').range(rows.length,rows.length+199))
        if(token!==revision) return
        rows.push(...page)
        if(page.length<200) break
      }
      message()
      if(role==='beneficiary' && rows.length){
        const next=Math.min(...rows.map(r=>Date.parse(r.collection_end)))
        expiryTimer=setTimeout(route,Math.min(2147483647,Math.max(1500,next-Date.now()+100)))
      }
      directory({...context,profile,rows})
      return
    }
    if (edit || hash === '#new') {
      const row = edit ? result(await own().eq('id',hash.slice(6)).single()) : null
      if (token !== revision) return
      if(row && (row.collected_at || (row.claimed_by && Date.parse(row.collection_end)>Date.now()))) {
        notice='Reserved and collected donations cannot be edited.'
        location.hash='list'
        return
      }
      form.reset()
      document.querySelectorAll('aside input').forEach(input=>input.checked=false)
      for (const input of form.elements) {
        input.setCustomValidity('')
        if (!row || !input.name) continue
        const value = row[input.name]
        input.value = dates.includes(input.name) && value ? local(value) : value ?? ''
      }
      picker(form)
      form.dataset.id = row?.id || ''
      form.dataset.version = row?.version ?? ''
      $('#editor h1').textContent = edit?'Edit food listing':'Create a food listing'
      $('#editor p').textContent = edit?'Make changes to your donation details or availability.':'Share accurate details so beneficiaries know what is available and when to collect it.'
      $('#listing button').textContent = edit?'Save changes':'Publish donation'
      $('#editor').hidden = false
    } else {
      const rows = []
      while (true) {
        const page = result(await own().order('created_at',{ascending:false}).order('id').range(rows.length,rows.length+199))
        if (token !== revision) return
        rows.push(...page)
        if (page.length < 200) break
      }
      const ends=rows.map(r=>Date.parse(r.collection_end)).filter(t=>t>Date.now())
      if(ends.length) expiryTimer=setTimeout(route,Math.min(2147483647,Math.min(...ends)-Date.now()+100))
      renderRows(rows)
      $('#dashboard').hidden = false
    }
    message(notice)
    notice = ''
  } catch {
    if (token !== revision) return
    message('Could not load the requested listings. Check your connection or return to My listings. ',true)
    const retry = element('button','Retry')
    retry.onclick = route
    $('#message').append(retry)
  }
}

async function save(id,values,success,expectedVersion) {
  if (busy || !user) return
  busy = true
  const token = revision
  document.querySelectorAll('main button').forEach(btn=>btn.disabled=true)
  try {
    const table = client.from('donations')
    const request = !id ? table.insert(values) :
      (values ? table.update(values) : table.delete()).eq('id',id).eq('donor_id',user.id)
    if (expectedVersion != null) request.eq('version',expectedVersion)
    const saved = result(await request.select('id').maybeSingle())
    if (token !== revision) return
    if (!saved) {
      message('This listing changed or is unavailable. Reopen it from My listings before retrying.',true)
      return
    }
    notice = success
    if (location.hash === '#list') await route()
    else location.hash = 'list'
  } catch {
    if (token === revision) message('Change could not be confirmed. Check your connection and refresh My listings before retrying.',true)
  } finally {
    busy = false
    document.querySelectorAll('main button').forEach(btn=>btn.disabled=false)
  }
}

// Reveal invalid coordinates even when the donor has collapsed the map.
form.addEventListener('invalid', event => {
  const panel = event.target.closest('details')
  if (panel) panel.open = true
}, true)

form.oninput = () => {
  for (const input of form.elements) input.setCustomValidity('')
}
form.onsubmit = event => {
  event.preventDefault()
  const values = Object.fromEntries(new FormData(form))
  for (const name in values) {
    values[name] = values[name].trim()
    if (!values[name] && form.elements[name].required) form.elements[name].setCustomValidity('Enter a value.')
  }
  for(const key of ['latitude','longitude']) values[key]=values[key]===''?null:Number(values[key])
  if ((values.latitude === null) !== (values.longitude === null)) {
    const missing = values.latitude === null ? 'latitude' : 'longitude'
    form.elements[missing].setCustomValidity('Enter the missing ' + missing + ' or leave both coordinates blank.')
  }
  values.available = values.available === 'true'
  values.quantity = Number(values.quantity)
  for (const name of dates) values[name] = values[name] ? new Date(values[name]).toISOString() : null
  if(values.available && Date.parse(values.collection_end)<=Date.now()) form.elements.collection_end.setCustomValidity('Choose a future pickup end or mark the listing unavailable.')
  const {collection_start:start,collection_end:end,prepared_at,best_before} = values
  if (end <= start) form.elements.collection_end.setCustomValidity('Collection must end after it starts.')
  if (prepared_at && prepared_at > start) form.elements.prepared_at.setCustomValidity('Prepare the donation before pickup starts.')
  if (best_before && best_before < end) form.elements.best_before.setCustomValidity('Best before must cover the collection window.')
  if (!form.reportValidity()) return
  const id = form.dataset.id
  const expected = id && form.dataset.version ? Number(form.dataset.version) : null
  save(id,values,id?'Changes saved.':'Donation submitted for review.',expected)
}

$('#signin').onsubmit = async event => {
  event.preventDefault()
  const login = event.target
  $('#signin button').disabled = true
  try {
    result(await client.auth.signInWithPassword(Object.fromEntries(new FormData(login))))
    login.reset()
  } catch {
    message('Could not log in. Check your email, password and connection.',true)
  } finally {
    $('#signin button').disabled = false
  }
}
$('#logout').onclick = async () => {
  const {error} = await client.auth.signOut({scope:'local'})
  if (error) message('Log out failed. Please try again.',true)
}
$('#account').onclick = () => (location.hash='account')

if (!url || !key?.startsWith('sb_publishable_') || key.includes('REPLACE_ME')) {
  message('Set the Supabase URL and publishable key in .env.local, then restart Vite.',true)
} else {
  client = createClient(url,key)
  window.onhashchange = route
  client.auth.onAuthStateChange((event,session) => {
    if (event !== 'INITIAL_SESSION' && user?.id === session?.user.id) return
    user = session?.user
    if (!user) {
      $('tbody').replaceChildren()
      $('#stats').replaceChildren()
      $('#title').textContent = $('dialog p').textContent = ''
      form.reset()
      notice = ''
      if(event==='SIGNED_OUT') history.replaceState(null,'',location.pathname+'#login')
    }
    setTimeout(route,0)
  })
}
