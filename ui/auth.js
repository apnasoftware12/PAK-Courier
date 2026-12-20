const route=location.pathname,isAdmin=route==='/admin',sessionKey=isAdmin?'opsSession':'storeSession'
let version=0,loginName='',saving=Promise.resolve()
async function api(op,payload={}){
 let res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,op,token:sessionStorage.getItem(sessionKey)})})
 let x=await res.json()
 if(!res.ok){if(res.status===401)sessionStorage.removeItem(sessionKey);throw Error(x.error)}
 return x
}
function save(msg){
 if(msg)db.log.unshift([now(),admin?'Admin':me().name,msg])
 let data=structuredClone(db)
 document.body.inert=true
 saving=saving.then(async()=>{let r=await api('save',{db:data,version});version=r.version}).catch(e=>{alert('Changes not saved. '+e.message);location.reload();throw e}).finally(()=>document.body.inert=false)
 return saving
}
async function signout(){await saving;await api('logout');sessionStorage.removeItem(sessionKey);location.replace(route)}
const brand='<a class="wordmark" href="/"><i>'+I('Package',24)+'</i>PAK <span>Courier</span></a>'
const credentials=(login='',fresh=true)=>field('Login ID','login',login,'text','required minlength=3 maxlength=80 autocomplete=username autocapitalize=none')+field(fresh?'Password · minimum 10 characters':'Password','password','','password','required minlength=10 maxlength=128 autocomplete='+(fresh?'new-password':'current-password'))
function signupFields(){return field('Business name','business')+field('Contact number','phone','','tel')+field('Email','email','','email')+field('Pickup city','city')+field('Pickup address','address')+credentials()}
function authScreen(setup=false){
 const reg=route==='/signup',init=setup&&isAdmin
 $('app').innerHTML='<div class="entry">'+brand+'<div class="card gate"><small>'+(isAdmin?'OPERATIONS':'CLIENT PORTAL')+'</small><h1>'+(init?'Create admin login':reg?'Register your business':isAdmin?'Admin login':'Welcome back')+'</h1><p>'+(init?'Set your private admin ID and password.':reg?'Your admin will approve your account and assign couriers.':'Use your '+(isAdmin?'administrator':'client')+' ID and password.')+'</p>'+form('enterPortal','<input type=hidden name=mode value="'+(init?'setup':reg?'signup':'login')+'">'+(reg?signupFields():credentials('',init))+'<div class="full" id="notice"></div>'+submit(init?'Set up admin':reg?'Create account':'Log in'))+(isAdmin?'':'<p>'+(reg?'Already registered? <a href="/login">Log in</a>':'New here? <a href="/signup">Sign up</a>')+'</p>')+'</div><a href="/">← Back to home</a></div>'
}
async function enterPortal(d){
 let b=q('.gate button');b.disabled=true
 try{if(d.mode==='setup'){await api('setup',d);d.mode='login'}
 let x=await api(d.mode,{...d,admin:isAdmin})
 if(d.mode==='signup'){$('app').innerHTML='<div class="entry">'+brand+card('Registration received',item('Your login ID',esc(d.login))+info('Wait for admin approval and courier assignment.')+'<a href="/login">Go to login →</a>')+'</div>';return}
 sessionStorage.setItem(sessionKey,x.token);await boot()
 }catch(e){$('notice').innerHTML=info(esc(e.message),'warn');b.disabled=false}
}
async function boot(){
 if(route==='/')return home()
 try{
 if(route==='/signup'||!sessionStorage.getItem(sessionKey))return authScreen(isAdmin&&(await api('status')).setup)
 let x=await api('read');if(x.admin!==isAdmin)throw Error('Wrong portal')
 db=x.db;version=x.version;loginName=x.login;admin=x.admin;render()
 }catch(e){authScreen();$('notice').innerHTML=info(esc(e.message),'warn')}
}
function clients(){return title('Clients','Approve accounts, assign couriers and manage login IDs.',primary('Add client','signup()','UserPlus'))+stack(db.clients.map((c,i)=>card(company(i),'<div class="between">'+badge(c.active?'Active':'Pending / suspended',c.active?'#078760':'#c65025')+'<b>ID · '+esc(c.login||'Not set')+'</b><span>'+esc(c.city)+' · '+rs(c.bal)+'</span></div><p>'+esc([c.email,c.phone].filter(Boolean).join(' · '))+'</p>'+actions(cs.map((n,j)=>'<label class="permit"><input type="checkbox" id="p'+i+j+'" '+(c.rates[j].on?'checked':'')+'>'+n+(db.enabled[j]?'':' (globally off)')+'</label>').join('')+primary('Save access','permissions('+i+')')+btn(c.active?'Suspend':'Approve','toggleClient('+i+')')+btn(c.login?'Reset login':'Set login','setLogin('+i+')')+link('Rates',"go('Rate cards',"+i+")")))).join(''))}
async function permissions(i){let c=db.clients[i];c.rates.forEach((r,j)=>r.on=$('p'+i+j).checked);await save('Courier access · '+c.name);render();toast('Saved · '+(cs.filter((n,j)=>c.rates[j].on&&db.enabled[j]).join(' + ')||'Booking disabled'))}
function setLogin(i){pop('Client credentials',form('changeLogin','<input type=hidden name=index value="'+i+'">'+credentials(db.clients[i].login)+submit('Save login')))}
async function changeLogin(d){try{await api('credentials',{...d,index:+d.index});location.reload()}catch(e){alert(e.message)}}
function signup(){pop('Register client',form('adminRegister',signupFields()+submit('Create pending account')))}
async function adminRegister(d){try{await api('signup',d);await boot();go('Clients')}catch(e){alert(e.message)}}
function settings(){return title('Account settings','Signed in as '+esc(loginName))+stack((admin?'':card('Pickup location',form('addressSave',field('City','city',me().city)+field('Address','address',me().address)+submit('Save location'))))+card('Session',btn('Log out','signout()')))}
function chooser(t,n,v,attr=''){return '<label>'+t+'<select name="'+n+'" '+attr+'>'+cs.map((c,i)=>available(i)?'<option value="'+i+'" '+(i==v?'selected':'')+'>'+c+'</option>':'').join('')+'</select></label>'}
const allowed=()=>cs.filter((c,i)=>available(i))
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
window.addEventListener('focus',async()=>{if(!db||document.body.inert)return;try{let x=await api('read');if(version!==x.version&&!admin){db=x.db;version=x.version;batch=[];draft={};go('Overview');toast('Account updated · '+(allowed().join(' + ')||'No courier assigned'))}}catch{location.reload()}})
