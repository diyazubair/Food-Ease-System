const {PGlite}=require('@electric-sql/pglite'), assert=require('node:assert/strict');
(async()=>{
const db=new PGlite();
await db.exec("create role authenticated; create role anon; create schema auth; create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$select current_setting('app.uid')::uuid$$; grant usage on schema auth to authenticated;");
await db.exec(require('fs').readFileSync('supabase/schema.sql','utf8'));
const a=crypto.randomUUID(), b=crypto.randomUUID();
await db.exec(`insert into auth.users values ('${a}'),('${b}');set role authenticated; set app.uid='${a}'`);
const insert="insert into donations(food_name,category,quantity,pickup_location,collection_start,collection_end) values ('Bread','Bakery',2,'Lahore',now(),now()+interval '1h')";
await db.exec(insert);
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
