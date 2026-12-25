import {timingSafeEqual} from 'node:crypto'
import {validId} from './stats.js'

async function readBody(req){
  if(req.body!==undefined){
    if(typeof req.body==='string'||Buffer.isBuffer(req.body))return JSON.parse(req.body.toString())
    return req.body
  }
  let data=''
  for await(const part of req){
    data+=part
    if(data.length>1024)throw Error()
  }
  return JSON.parse(data)
}
export function statsHandler(stats,key){
  const secret=Buffer.from('Bearer '+(key||''))
  return async(req,res)=>{
    const reply=(status,data)=>{
      res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'})
      res.end(data?JSON.stringify(data):undefined)
    }
    if(!stats)return reply(503)
    try{
      if(req.method==='GET'){
        if(!key)return reply(503)
        const supplied=Buffer.from(req.headers.authorization||'')
        if(supplied.length!==secret.length||!timingSafeEqual(supplied,secret))return reply(401)
        const query=new URL(req.url,'http://localhost').searchParams
        const visitor=query.get('visitor')||''
        const search=(query.get('q')||'').trim().slice(0,48)
        const offset=Number(query.get('offset')||0)
        if((visitor&&!/^[a-f0-9]{24}$/.test(visitor))||!Number.isSafeInteger(offset)||offset<0)return reply(400)
        return reply(200,await stats.report({visitor,search,offset}))
      }
      if(req.method!=='POST')return reply(405)
      if(req.headers['sec-fetch-site']==='cross-site')return reply(403)
      if(req.headers['content-type']?.split(';')[0]!=='application/json')return reply(415)
      if(Number(req.headers['content-length'])>1024)return reply(413)
      const data=await readBody(req).catch(()=>null)
      if(!validId(data?.id)||!validId(data.tab)||typeof data.active!=='boolean')return reply(400)
      // The public route only measures visits. Names and games come from the room.
      await stats.record({id:data.id,stream:'home-'+data.tab,active:data.active})
      return reply(204)
    }catch{
      return reply(503)
    }
  }
}
