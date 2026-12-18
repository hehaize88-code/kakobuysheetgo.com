import {DatabaseSync} from 'node:sqlite'
import {D1Mock} from './mock.js'
import worker from './dist/server/index.js'
import http from 'node:http'
const env={ACTIVATION_SHA256:process.env.ACTIVATION_SHA256,DB:new D1Mock(new DatabaseSync(':memory:'))}
http.createServer(async(req,res)=>{
const req2=new Request((req.headers.origin||'http://'+req.headers.host)+req.url,{method:req.method,headers:req.headers,...(req.method==='POST'?{body:req,duplex:'half'}:{})})
const r=await worker.fetch(req2,env,{waitUntil(){}})
res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))
}).listen(Number(process.argv[process.argv.indexOf('--port')+1]||3000),'127.0.0.1')
