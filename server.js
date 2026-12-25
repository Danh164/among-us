import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve } from 'node:path'
import { networkInterfaces } from 'node:os'
import { attachGame } from './realtime.js'
import {adminKey,localStats} from './stats-local.js'
import {statsHandler} from './stats-http.js'

const port = Number(process.env.PORT || 3000)
const ip = Object.entries(networkInterfaces()).sort(([a],[b])=>Number(b==='en0')-Number(a==='en0'))
  .flatMap(([,list])=>list).find(v=>!v.internal&&v.family==='IPv4'&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(v.address))?.address
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.wav':'audio/wav','.mp3':'audio/mpeg'}
const root=resolve(import.meta.dirname,'public')
const modules=resolve(import.meta.dirname,'node_modules')
let stats,key
try{
  stats=await localStats()
  key=adminKey()
}catch{
  console.warn('Thống kê chưa sẵn sàng. Kiểm tra npm ci và quyền ghi thư mục .data.')
}
const handleStats=statsHandler(stats,key)
const server=createServer(async(req,res)=>{
  try {
    let path=new URL(req.url,'http://localhost').pathname
    if(path==='/api/stats')return handleStats(req,res)
    if(path==='/admin'||path==='/admin/')path='/admin.html'
    if(path==='/') path='/index.html'
    const ext=extname(path)
    if(!Object.hasOwn(types,ext)) throw Error()
    let file=resolve(root,'.'+path)
    if(!file.startsWith(root+'/')) throw Error()
    if(/^\/three\.(core|module)\.min\.js$/.test(path)) file=modules+'/three/build'+path
    if(path==='/qr.mjs') file=modules+'/qrcode-generator/dist/qrcode.mjs'
    if(/^\/fonts\/(nunito|baloo-2)\/(index\.css|files\/[\w-]+\.woff2)$/.test(path)) file=modules+'/@fontsource-variable/'+path.slice(7)
    const content=await readFile(file)
    res.writeHead(200,{'Content-Type':types[ext],'Cache-Control':/png|woff2|wav|mp3/.test(ext)?'public, max-age=86400':'no-cache','X-Content-Type-Options':'nosniff'})
    res.end(content)
  } catch {
    res.writeHead(404)
    res.end('404')
  }
})
attachGame(server,{stats,local:true, lanUrl:ip?'http://'+ip+':'+port:null})
server.listen(port,process.env.HOST||'0.0.0.0',()=>{
  console.log('Mèo Nội Gián • http://localhost:'+port)
  if(key)console.log('Thống kê • http://localhost:'+port+'/admin • Xem khóa bằng npm run stats:key')
  if(ip) console.log('Cùng Wi-Fi • http://'+ip+':'+port)
})
