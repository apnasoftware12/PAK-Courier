import {readFileSync as read,writeFileSync as write,mkdirSync as mkdir,copyFileSync as copy,readdirSync} from 'node:fs'
for(let p of ['server','drizzle'])mkdir('dist/'+p,{recursive:true})
for(let n of readdirSync('drizzle'))copy('drizzle/'+n,'dist/drizzle/'+n)
let assets={}
for(let n of readdirSync('ui'))assets['/'+n]=read('ui/'+n).toString('base64')
let app=read('ui/app.js','utf8'),functions=app.slice(0,app.indexOf('let db='))+app.slice(app.indexOf('function available'),app.indexOf('function newOrder'))
let cities=read('ui/cities.js','utf8').split('function cityField')[0],ops=read('ui/ops.js','utf8').split('\n')
write('dist/server/index.js','const assets='+JSON.stringify(assets)+'\n'+functions.slice(0,functions.indexOf('function available'))+cities.split('const cityNames')[0]+ops.filter(x=>/^const (leoList|services)|^function leoMatch/.test(x)).join('\n')+'\n'+read('worker.js','utf8').replace('/*VALIDATE*/',functions.slice(functions.indexOf('function available'))+cities.slice(cities.indexOf('const cityNames'))))
