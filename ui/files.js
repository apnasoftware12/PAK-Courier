function download(name,data,type){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
function csv(name,rows){download(name+'.csv','\ufeff'+rows.map(row=>row.map(x=>{let v=String(x??'');return '"'+(typeof x==='string'&&/^[=+@-]/.test(v)?"'":'')+v.replaceAll('"','""')+'"'}).join(',')).join('\r\n'),'text/csv')}
function parseCSV(text){let rows=[],row=[],s='',quoted=false;for(let i=0;i<=text.length;i++){let c=text[i]??'\n';if(c==='"'){if(quoted&&text[i+1]==='"'){s+='"';i++}else quoted=!quoted}else if(!quoted&&(c===','||c==='\n')){row.push(s.trim());s='';if(c==='\n'){if(row.some(Boolean))rows.push(row);row=[]}}else s+=c}return rows}
async function upload(f){if(!f)return;try{if(f.size>5242880)throw Error('File exceeds 5 MB');let rows=f.name.toLowerCase().endsWith('.csv')?parseCSV(await f.text()):await readExcel(await f.arrayBuffer());if(page==='Excel')importRows(rows)}catch(e){if($('importError')){$('importError').innerHTML=info(esc(e.message),'warn');$('preview').innerHTML='';batch=[]}}}
async function readExcel(buf){
let dv=new DataView(buf),int=p=>dv.getUint32(p,true),short=p=>dv.getUint16(p,true),p=buf.byteLength-22,dec=new TextDecoder(),files=new Map()
while(p>=0&&int(p)!==0x06054b50)p--;if(p<0)throw Error('Select an XLSX workbook or CSV file.')
let count=short(p+10);p=int(p+16)
for(let i=0;i<count;i++){if(int(p)!==0x02014b50)throw Error('Invalid workbook');let n=short(p+28),name=dec.decode(new Uint8Array(buf,p+46,n));files.set(name,[int(p+42),int(p+20),short(p+10)]);p+=46+n+short(p+30)+short(p+32)}
let remaining=24000000
async function xml(name){if(!files.has(name))throw Error('Missing workbook sheet');let [s,l,m]=files.get(name),data=new Blob([new Uint8Array(buf,s+30+short(s+26)+short(s+28),l)]).stream();if(m)data=data.pipeThrough(new DecompressionStream('deflate-raw'))
let reader=data.getReader(),str='';let utf=new TextDecoder();while(true){let {value,done}=await reader.read();if(done)break;remaining-=value.length;if(remaining<0){reader.cancel();throw Error('Workbook too large')}str+=utf.decode(value,{stream:true})}
return new DOMParser().parseFromString(str+utf.decode(),'application/xml')}
let book=await xml('xl/workbook.xml'),sheet=book.querySelector('sheet[name="Shipments"]')||book.querySelector('sheet'),rel=await xml('xl/_rels/workbook.xml.rels'),target=[...rel.querySelectorAll('Relationship')].find(r=>r.getAttribute('Id')===sheet.getAttribute('r:id')).getAttribute('Target')
let doc=await xml(target.startsWith('/')?target.slice(1):'xl/'+target),ss=files.has('xl/sharedStrings.xml')?[...(await xml('xl/sharedStrings.xml')).querySelectorAll('si')].map(n=>n.textContent):[]
if(doc.querySelector('f'))throw Error('Remove formulas before importing. Paste values only.')
let rows=[]
for(let row of doc.querySelectorAll('row')){let a=[];a.line=row.getAttribute('r')
for(let cell of row.querySelectorAll('c')){let j=0;for(let c of cell.getAttribute('r').replace(/[0-9]/g,''))j=j*26+c.charCodeAt(0)-64;let v=cell.querySelector('v')?.textContent,t=cell.getAttribute('t');if(j<256)a[j-1]=t==='s'?ss[+v]:t==='inlineStr'?cell.textContent:v??''}
if(a.some(Boolean))rows.push(a)}
return rows}
function labelPDF(ids,invoice=false){
let os=[ids].flat().map(find).filter(Boolean),objs=['','<< /Type /Catalog /Pages 2 0 R >>','','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'],refs=[]
for(let o of os){let s='';function text(x,y,v,z=12){let safe=String(v).replace(/[^ -~]/g,' ').replace(/[()\\]/g,' ');s+='BT /F1 '+z+' Tf '+x+' '+y+' Td ('+safe+') Tj ET\n'}
text(14,405,'SAMPLE - NOT FOR SHIPPING',13);text(14,370,cs[o.cour],22);text(14,340,'TEST-'+o.id,18);text(14,316,'From '+o.origin.slice(0,24));text(14,290,o.city.slice(0,21),18);text(14,265,o.name.slice(0,32));text(14,245,o.phone);for(let i=0;i<3;i++)text(14,225-i*15,o.addr.slice(i*39,i*39+39),10)
text(14,161,'COD '+rs(o.cod),18);text(14,135,o.kg+' kg   /   '+o.pieces+' pc');text(14,114,'Order '+o.ref.slice(0,26));for(let j=14;j<273;j+=7)s+=j+' 38 '+(1+j%5)+' 52 re f\n';text(14,16,'TEST ONLY - NO COURIER SERVICE',10)
if(invoice){s='';text(16,400,'Courier Portal',20);text(16,375,'TEST INVOICE  /  SH-'+o.id,13);text(16,339,db.clients[o.uid].name.slice(0,28));text(16,316,'Order '+o.ref.slice(0,25));text(16,295,cs[o.cour]+'   /   '+o.kg+' kg');text(16,270,'Shipping fee     '+rs(o.fee));text(16,248,'Return fee       '+rs(o.st===7?o.ret:0));text(16,226,'Refund           '+rs(o.st===8?o.fee:0));text(16,184,'Balance due   '+rs(o.due||0),15);text(16,143,'COD (separate)    '+rs(o.cod));text(16,40,'SIMULATION - NO REAL PAYMENT',11)}
let i=objs.length;refs.push(i+' 0 R');objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 288 432] /Resources << /Font << /F1 3 0 R >> >> /Contents '+(i+1)+' 0 R >>','<< /Length '+s.length+' >>\nstream\n'+s+'endstream')}
objs[2]='<< /Type /Pages /Kids ['+refs.join(' ')+'] /Count '+refs.length+' >>';let pdf='%PDF-1.4\n',xref='xref\n0 '+objs.length+'\n0000000000 65535 f \n';for(let i=1;i<objs.length;i++){xref+=String(pdf.length).padStart(10,'0')+' 00000 n \n';pdf+=i+' 0 obj\n'+objs[i]+'\nendobj\n'}
download((invoice?'Test-Invoice-':'Test-Labels-')+os[0].id+'.pdf',pdf+xref+'trailer\n<< /Size '+objs.length+' /Root 1 0 R >>\nstartxref\n'+pdf.length+'\n%%EOF','application/pdf')}
