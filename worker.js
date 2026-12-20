const enc=s=>new TextEncoder().encode(s),hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join(''),digest=async s=>hex(await crypto.subtle.digest('SHA-256',enc(s)))
async function hash(p,salt){
 const k=await crypto.subtle.importKey('raw',enc(p),'PBKDF2',false,['deriveBits'])
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc(salt),iterations:100000},k,256))
}
function fail(msg){throw new Error('!'+msg)}
function reply(data,status=200){return Response.json(data,{status,headers:{'Cache-Control':'no-store'}})}
const sets=['orders','ledger','funds','requests','tx','team','drafts']
function scope(db,uid){
 if(uid===-1)return db
 let c=db.clients[uid],v={next:db.next,enabled:db.enabled,clients:[{...c,rates:c.rates.map(({cost,...r},i)=>r.on&&db.enabled[i]?r:{on:false})}],log:db.log.filter(l=>l[1]===c.name),seq:db.seq}
 if(c.rates[0].on&&db.enabled[0])Object.assign(v,{postexCities:db.postexCities,cityDate:db.cityDate})
 for(let k of sets)v[k]=(db[k]||[]).filter(o=>o.uid===uid).map(({cost,...o})=>({...o,uid:0}))
 return v
}
function merge(db,v,uid){
 const me=()=>db.clients[uid],list=()=>db.orders.filter(o=>o.uid===uid)
 /*VALIDATE*/
 let c=me(),client=v.clients[0],rows=list(),prev=scope(db,uid)
 for(let k of ['city','address','stores'])if(client[k]!=null)c[k]=client[k]
 let added=v.orders.filter(o=>!rows.some(p=>p.id===o.id)).reverse()
 if(v.orders.length!==rows.length+added.length)fail('Duplicate order');if(added.length>500)fail('Maximum 500 rows')
 let bal=c.bal
 for(let o of added){
 if(!Number.isSafeInteger(o.id)||typeof o.kg!=='string'&&typeof o.kg!=='number'||o.id!==db.next||![0,1].includes(o.cour)||!available(o.cour)||validate(o)||o.st!==0||o.fee!==price(o)||!['Online','Wallet'].includes(o.payMethod))fail('Booking rejected. Check access, rate or shipment data.')
 if(o.payMethod==='Wallet')bal=round(bal-o.fee)
 if(bal<0)fail('Insufficient funds')
 let rate=c.rates[o.cour]
 db.orders.unshift({...o,uid,cost:rate.cost,ret:rate.ret,st:0,pay:0,hold:false,ls:null,due:0,events:[[0,now()]]});db.next++
 }
 let sheet=false
 for(let o of rows){
 let x=v.orders.find(y=>y.id===o.id);if(!x)fail('Missing order')
 if(x.st!==o.st){
 if(o.st===0&&x.st===8&&!o.ls)bal+=o.fee
 else if(!(o.st===5&&x.st===3))fail('Invalid shipment update')
 o.st=x.st;o.events.unshift([o.st,now()])
 }
 if(x.ls&&!o.ls){if(o.st||o.hold||x.ls!=='LS-'+((db.seq||1000)+1))fail('Invalid load sheet');o.ls=x.ls;sheet=true}
 if(o.due&&x.due===0){bal-=o.due;o.due=0}
 }
 if(sheet)db.seq=(db.seq||1000)+1
 let deposits=v.ledger.slice(0,Math.max(0,v.ledger.length-prev.ledger.length))
 for(let l of deposits)if(l.text==='Test deposit'&&Number.isFinite(l.amount)&&l.amount>0)bal+=l.amount
 if(round(bal)!==client.bal||bal<0)fail('Wallet mismatch')
 c.bal=round(bal)
 for(let k of sets.slice(1)){
 let items=v[k]||[]
 if(k==='funds'){let extra=items.slice(0,items.length-prev.funds.length);db.funds.unshift(...extra.map(x=>({uid,ref:String(x.ref),amount:+x.amount,state:0})));continue}
 if(k==='ledger'){db.ledger.unshift(...deposits.map(x=>({...x,uid,at:now()})));continue}
 db[k]=[...(db[k]||[]).filter(x=>x.uid!==uid),...items.map(x=>({...x,uid}))]
 }
 db.log.unshift([now(),c.name,added.length?'Booked '+added.length+' shipment(s)':'Workspace updated'])
}
export default {async fetch(req,env){
 try{
 let path=new URL(req.url).pathname
 if(path!=='/api'){
 if(['/','/admin','/login','/signup'].includes(path))path='/index.html'
 if(!Object.hasOwn(assets,path))return new Response('Not found',{status:404})
 let type={webp:'image/webp',html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',ttf:'font/ttf',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}
 return new Response(Uint8Array.from(atob(assets[path]),c=>c.charCodeAt(0)),{headers:{'Content-Type':type[path.split('.').pop()]||'text/plain','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
 }
 const principal=req.headers.get('oai-authenticated-user-id')
 if(!principal||req.method!=='POST'||req.headers.get('content-type')!=='application/json')fail('Private site sign-in required')
 const data=await req.json(),{op,password}=data,login=String(data.login||'').trim().toLowerCase(),sql=(s,...args)=>env.DB.prepare(s).bind(...args)
 let row=await env.DB.prepare('SELECT * FROM portal WHERE id=1').first(),version=row?.version||0,p=row?JSON.parse(row.data):{db:seed(),users:[]},db=p.db
 async function write(){
 let s=JSON.stringify(p);if(enc(s).length>1850000)fail('Test storage full')
 let out=version?await sql('UPDATE portal SET version=version+1,data=? WHERE id=1 AND version=?',s,version).run():await sql('INSERT OR IGNORE INTO portal VALUES(1,1,?)',s).run()
 if(!out.meta.changes)fail('Workspace changed. Reload and try again.')
 version++
 }
 let t=Date.now(),keyHash=await digest(String(data.token||'')),sess=data.token?await sql('SELECT * FROM sessions WHERE hash=? AND principal=? AND expires>?',keyHash,principal,t).first():null
 let user=sess&&p.users.find(u=>u.login===sess.account&&u.salt===sess.stamp)
 if(op==='logout'){await sql('DELETE FROM sessions WHERE hash=?',keyHash).run();return reply({})}
 if(op==='status')return reply({setup:!version})
 if(op==='login'){
 let u=p.users.find(u=>u.login===login),attempt=await sql('SELECT * FROM attempts WHERE login=?',principal).first()
 if(attempt?.until_at>t&&attempt.failures>=8)fail('Please try again in 10 minutes')
 if(!u||u.hash!==await hash(password,u.salt)||(u.uid===-1)!==!!data.admin||u.uid===-1&&u.owner!==principal){
 await sql('INSERT OR REPLACE INTO attempts VALUES(?,?,?)',principal,attempt?.until_at>t?attempt.failures+1:1,t+600000).run();fail('Incorrect login ID or password')
 }
 if(u.uid>=0&&!db.clients[u.uid].active)fail('Account awaiting approval or suspended')
 await sql('DELETE FROM attempts WHERE login=?',principal).run()
 let token=crypto.randomUUID()+crypto.randomUUID()
 await sql('DELETE FROM sessions WHERE expires<?',t).run()
 await sql('INSERT INTO sessions VALUES(?,?,?,?,?)',await digest(token),principal,login,t+28800000,u.salt).run()
 return reply({token})
 }
 let admin=user?.uid===-1&&user.owner===principal
 if(['setup','signup','credentials'].includes(op)){
 if(op==='setup'&&version||op==='credentials'&&!admin||op==='signup'&&!version)fail('Admin setup required or already completed')
 if(!/^[a-z0-9@._+-]{3,80}$/.test(login)||typeof password!=='string'||password.length<10||password.length>128)fail('Use a valid login ID and 10–128 character password')
 let i=op==='setup'?-1:op==='signup'?db.clients.length:data.index
 if(op==='credentials'&&(!Number.isInteger(i)||i<0||!db.clients[i]))fail('Client not found')
 if(p.users.some(u=>u.login===login&&u.uid!==i))fail('Login ID already taken')
 if(op==='signup'){
 let name=String(data.business||'').trim()
 if(!name||[...db.clients.map(x=>x.name),'Admin'].some(n=>n.toLowerCase()===name.toLowerCase()))fail('Choose a unique business name')
 let c=client(name);c.city=String(data.city);c.address=String(data.address);c.phone=String(data.phone);c.email=String(data.email);c.active=false;c.rates.forEach(r=>r.on=false);db.clients.push(c)
 }
 let salt=crypto.randomUUID();p.users=p.users.filter(u=>u.uid!==i);p.users.push({uid:i,login,salt,hash:await hash(password,salt),owner:i===-1?principal:null})
 if(i>=0)db.clients[i].login=login
 await write();return reply({version})
 }
 if(!user||!admin&&!db.clients[user.uid]?.active)return reply({error:'Sign in again'},401)
 if(op==='save'){
 if(data.version!==version)return reply({error:'Access or records changed. Please refresh and retry.'},409)
 if(admin){p.db=data.db;db=p.db}
 else{
 if(/[<>]/.test(JSON.stringify(data.db).replaceAll(' · ',' ')))fail('Remove angle brackets from text')
 merge(db,data.db,user.uid)
 }
 await write()
 return reply({version})
 }
 return reply({version,admin,login:user.login,db:scope(db,user.uid)})
 }catch(e){return reply({error:e.message.startsWith('!')?e.message.slice(1):'Cannot process this request. Please reload.'},400)}
}}
