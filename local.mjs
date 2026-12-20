import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import worker from './dist/server/index.js'
const local=new DatabaseSync(':memory:')
local.exec(readFileSync('drizzle/0001_portal.sql','utf8'))
const DB={prepare(sql){let stmt=local.prepare(sql);return {args:[],bind(...v){this.args=v;return this},first(){return stmt.get(...this.args)},run(){return {meta:stmt.run(...this.args)}}}}}
export const run=req=>worker.fetch(req,{DB})

