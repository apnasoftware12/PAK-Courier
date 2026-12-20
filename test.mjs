import {run} from './local.mjs'
import assert from 'node:assert/strict'
let password=crypto.randomUUID(),token=''
async function call(op,p={},ok=true){let res=await run(new Request('https://test.local/api',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':'test'},body:JSON.stringify({token,op,...p})}));let d=await res.json();assert.equal(res.ok,ok,op+' '+d.error);return d}
let a={login:'owner',password,admin:true},b={login:'merchant',business:'Karachi Shop',password}
await call('setup',a);await call('signup',b);await call('login',b,false);await call('login',{...b,admin:true},false)
let admin=(await call('login',a)).token
for(let mask of [1,2,3,0]){
token=admin
let x=await call('read'),c=x.db.clients[2];c.active=true;c.rates.forEach((r,i)=>r.on=!!(mask&(1<<i)));await call('save',x)
token=(await call('login',b)).token
for(let i of [0,1]){
let d=await call('read');assert.equal(d.db.clients.length,1);assert(!d.db.orders.some(o=>o.uid!==0));assert.equal(d.db.clients[0].rates[i].on,!!(mask&(1<<i)))
d.db.orders.unshift({id:d.db.next,uid:0,ref:crypto.randomUUID(),name:'Test',addr:'Sample',city:'Lahore',phone:'03000000000',desc:'Goods',pieces:1,kg:1,cod:0,cour:i,fee:i?180:160,payMethod:'Online',st:0})
await call('save',d,!!(mask&(1<<i)))
}
console.log('Access matrix passed',mask)
}
let old=await call('read');token=admin;let x=await call('read');await call('save',x);token=(await call('login',b)).token;await call('save',old,false);await call('logout');await call('read',{},false);console.log('Session, isolation and stale booking checks passed')
