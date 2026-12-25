import {randomBytes} from 'node:crypto'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {createStats} from './stats.js'

const dir=resolve(process.env.STATS_DIR||join(import.meta.dirname,'.data'))
export function adminKey(){
  if(process.env.STATS_ADMIN_KEY)return process.env.STATS_ADMIN_KEY
  mkdirSync(dir,{recursive:true,mode:0o700})
  const path=join(dir,'stats-key')
  try{
    writeFileSync(path,randomBytes(32).toString('hex')+'\n',{mode:0o600,flag:'wx'})
  }catch(e){if(e.code!=='EEXIST')throw e}
  return readFileSync(path,'utf8').trim()
}
export async function localStats(){
  mkdirSync(dir,{recursive:true,mode:0o700})
  const {createClient}=await import('@libsql/client')
  return createStats(createClient({url:'file:'+join(dir,'stats.db')}))
}
