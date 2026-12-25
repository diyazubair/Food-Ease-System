const {PGlite}=require('@electric-sql/pglite'), assert=require('node:assert/strict');
(async()=>{
const db=new PGlite();
await db.exec("create role authenticated; create role anon; create schema auth; create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$select current_setting('app.uid')::uuid$$; grant usage on schema auth to authenticated;");
await db.exec(require('fs').readFileSync('supabase/schema.sql','utf8'));
await db.exec(require('fs').readFileSync('supabase/community.sql','utf8'));
await db.exec(require('fs').readFileSync('supabase/claims.sql','utf8'));
const admin=crypto.randomUUID(), reader=crypto.randomUUID()
const a=crypto.randomUUID(), b=crypto.randomUUID();
await db.exec(`insert into auth.users values ('${a}'),('${b}');insert into auth.users values ('${admin}'),('${reader}');
insert into profiles select id,case id when '${admin}' then 'admin' when '${reader}' then 'beneficiary' else 'donor' end,'Example','03000000000','City' from auth.users;
set role authenticated; set app.uid='${a}'`);
const insert="insert into donations(food_name,category,quantity,pickup_location,collection_start,collection_end) values ('Bread','Bakery',2,'Lahore',now(),now()+interval '1h')";
await db.exec(insert);
const asUser=id=>db.exec("set app.uid='"+id+"'")
const count=async()=>Number((await db.query("select count(*) from donations")).rows[0].count)
await assert.rejects(db.exec("update profiles set role='admin'"),{code:'42501'})
await assert.rejects(db.exec("update donations set review='approved'"),{code:'42501'})
await asUser(reader);assert.equal(await count(),0)
await assert.rejects(db.exec(insert),{code:'42501'})
await asUser(admin);await db.exec("update donations set review='approved'")
await asUser(reader);assert.equal(await count(),1)
const other=crypto.randomUUID()
await db.exec(`reset role; insert into auth.users values ('${other}');insert into profiles values ('${other}','beneficiary','Second','03000000000','City'); set role authenticated`)
const claim="update donations set claimed_by=auth.uid() where claimed_by is null returning *"
const release="update donations set claimed_by=null where claimed_by=auth.uid() returning *"
const change=async sql=>(await db.query(sql)).rows
await assert.rejects(change("update donations set quantity=50"),{code:'42501'})
assert.equal((await change(claim))[0].pickup_code.length,8)
await asUser(other)
assert.equal(await count(),0)
assert.equal((await change(claim)).length,0)
assert.equal((await change(release)).length,0)
await asUser(a)
assert.equal((await change('delete from donations returning id')).length,0)
await assert.rejects(change("update donations set available=false"),{code:'42501'})
await asUser(reader)
assert.equal((await change(release))[0].pickup_code,null)
await asUser(other)
assert.equal((await change(claim)).length,1)
await asUser(admin)
await change("update donations set review='flagged',reason='Check location'")
await change("update donations set review='approved'")
await asUser(reader)
assert.equal((await change(claim)).length,1)
await asUser(a)
assert.ok((await change("update donations set available=false,collected_at=now() returning *"))[0].collected_at)
await asUser(other)
assert.equal(await count(),0)
await asUser(a)
await db.exec("delete from donations;"+insert)
await asUser(admin);await db.exec("update donations set review='approved'")
console.log('PASS claim, isolation, release, moderation, handover')
await asUser(a);await db.exec("update donations set food_name='Changed'")
await asUser(reader);assert.equal(await count(),0)
await asUser(admin);await db.exec("update donations set review='flagged',reason='Verify details'")
await asUser(a);await db.exec("update donations set available=false")
assert.equal((await db.query("select review from donations")).rows[0].review,'flagged')

await assert.rejects(db.exec(insert.replace(',2,',',0,')),{code:'23514'});
await assert.rejects(db.exec(insert.replace('+interval','-interval')),{code:'23514'});
await assert.rejects(db.exec("update donations set donor_id='"+b+"'"),{code:'42501'});
await db.exec("set app.uid='"+b+"'");
for(const q of ['select * from donations','update donations set available=false returning *','delete from donations returning *'])assert.equal((await db.query(q)).rows.length,0);
await db.exec("set app.uid='"+a+"'");
assert.equal((await db.query("update donations set available=false returning available")).rows[0].available,false);
assert.equal((await db.query('delete from donations returning *')).rows.length,1);
await db.exec('set role anon');await assert.rejects(db.exec('select * from donations'),{code:'42501'});
console.log('PASS isolation, ownership transfer, constraints, CRUD, anon');await db.close()})();
