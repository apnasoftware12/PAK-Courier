import {createServer} from 'node:http'
import {run} from './local.mjs'
const port=Number(process.env.PORT||process.argv[process.argv.indexOf('--port')+1])||4173
createServer(async(req,res)=>{
 let chunks=[];for await(let b of req)chunks.push(b)
 let out=await run(new Request('http://localhost'+req.url,{method:req.method,headers:{...req.headers,'oai-authenticated-user-id':'local-preview'},body:req.method==='POST'?Buffer.concat(chunks):undefined}))
 res.writeHead(out.status,Object.fromEntries(out.headers));res.end(Buffer.from(await out.arrayBuffer()))
}).listen(port,'127.0.0.1')
