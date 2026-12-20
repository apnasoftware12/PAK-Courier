const sampleCities=["Karachi", "Lahore", "Islamabad", "Rawalpindi", "Multan", "Faisalabad", "Peshawar", "Quetta", "Hyderabad", "Sialkot"]
const cityKey=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
const cityNames=()=>db.postexCities||sampleCities
const aliases={khi:'karachi',lhr:'lahore',isb:'islamabad',rwp:'rawalpindi',fsd:'faisalabad',pew:'peshawar',mux:'multan',uet:'quetta'}
function cityMatch(v){let key=cityKey(v);return cityNames().find(s=>s.toLowerCase()===String(v||"").trim().toLowerCase())||cityNames().find(s=>cityKey(s)===key)||cityNames().find(s=>cityKey(s)===aliases[key])}
function cityField(v){return '<div><label>Destination city<input name="city" autocomplete="off" placeholder="Type or browse cities" required value="'+esc(v)+'" list="destinations"></label><datalist id="destinations">'+cityNames().map(s=>'<option value="'+esc(s)+'"></option>').join('')+'</datalist>'+btn('Browse '+cityNames().length+' cities','browseCities()','MapPin','link small')+'</div>'}
function sourceInfo(){return db.postexCities?'Imported delivery list · '+esc(db.cityDate)+' PKT · Local to this browser':'Sample cities, no live sync.'}
function browseCities(){pop('Delivery cities',info(sourceInfo())+citySearch());showCities(0,true);$('cityQuery').focus()}
function citySearch(){return '<div class="search" style="margin:15px 0">'+I('Search')+'<input style="width:100%" id="cityQuery" autocomplete="off" placeholder="Search by city or abbreviation" oninput="showCities(0,this.closest(\'dialog\')!==null)"></div><div id="cityResults"></div>'}
function showCities(n=0,picking=false){
let term=cityKey($('cityQuery').value),a=cityNames().filter(s=>cityKey(s).includes(term)||cityKey(s)===aliases[term]),size=picking?10:36
a.sort((x,y)=>Number(cityKey(y).startsWith(term))-Number(cityKey(x).startsWith(term)))
$('cityResults').innerHTML='<div class="between"><small>'+a.length+' matches</small>'+actions((n?btn('Previous','showCities('+(n-size)+','+picking+')'):'')+(n+size<a.length?btn('Next','showCities('+(n+size)+','+picking+')'):''))+'</div><div class="city-grid">'+a.slice(n,n+size).map(s=>picking?btn(esc(s),'pickCity('+cityNames().indexOf(s)+')','MapPin'):('<div>'+I('MapPin',16)+' '+esc(s)+'</div>')).join('')+'</div>'}
function pickCity(i){q('#book input[name=city]').value=cityNames()[i];closePop();quote()}
function directory(){return title('PostEx cities',cityNames().length+' delivery destinations',btn('Download CSV','downloadCities()','Download','primary'))+stack(info(sourceInfo(),db.postexCities?'ok':'warn')+(admin?card('Import PostEx delivery cities','<p class="muted">Upload a delivery-only CSV or XLSX with a city, name or cityName column, or a PostEx JSON response with dist. Active rows only. Never upload credentials.</p><br><input type="file" accept=".xlsx,.csv,.json" onchange="importCities(this.files[0])"><div id="cityError"></div>'+(db.postexCities?btn('Restore PostEx list','restoreCities()','RotateCcw','block'):'')):'')+card('City directory',citySearch()))}
function downloadCities(){csv(db.postexCities?'PostEx-import':'Sample-cities',[['city','source'],...cityNames().map(c=>[c,db.postexCities?'imported':'Sample cities'])])}
function restoreCities(){if(confirm('Restore PostEx cities and remove your local list?')){delete db.postexCities;save('Restored PostEx directory');render()}}
let importList=[]
async function importCities(file){if(!file)return
try{if(file.size>5242880)throw Error('File exceeds 5 MB')
let rows
if(/\.json$/i.test(file.name)){let d=JSON.parse(await file.text()),a=Array.isArray(d)?d:d.dist
if(!Array.isArray(a))throw Error('Expected a city array.')
rows=[['city','active'],...a.map(x=>typeof x==='string'?[x]:[x?.cityName??x?.name??x?.city,x?.active??x?.is_active])]}
else rows=/\.csv$/i.test(file.name)?parseCSV(await file.text()):await readExcel(await file.arrayBuffer())
let h=rows.shift()?.map(cityKey)||[],col=h.findIndex(s=>['city','cityname','name','destinationcity','deliverycity'].includes(s)),active=h.findIndex(s=>['active','isactive','status'].includes(s))
if(col<0||h.includes('recipientname'))throw Error('Upload the courier city directory, not orders. Use a city header.')
let map=new Map()
for(let row of rows){
if(['Sample cities','unverified'].includes(cityKey(row[h.indexOf('source')])))throw Error('The PostEx directory cannot verify coverage.')
if(active>=0&&row[active]!=null&&!['active','true','1','yes','enabled'].includes(cityKey(row[active])))continue
let s=String(row[col]??'').trim().replace(/\s+/g,' ');if(!s)continue
if(!cityKey(s)||s.length>100||/^[=+@-]|[<>{}]/.test(s))throw Error('Invalid city value. Check the file.')
map.set(cityKey(s),s)}
importList=[...map.values()].sort((a,b)=>a.localeCompare(b))
if(!importList.length||importList.length>10000)throw Error('Expected 1 to 10,000 distinct active cities.')
if(page!=='PostEx cities'||!admin)return
pop('Replace city list?',info(importList.length+' unique cities. Confirm this is the active PostEx delivery list. Existing shipments will not change.')+'<p>'+esc(importList.slice(0,8).join(', '))+'</p>'+btn('Apply delivery list','applyCities()','Check','primary block'))
}catch(e){if($('cityError'))$('cityError').innerHTML=info(esc(e.message),'warn')}}
function applyCities(){if(!admin||!importList.length)return;db.postexCities=importList;db.cityDate=now();save('Imported '+importList.length+' PostEx destinations');go('PostEx cities')}
