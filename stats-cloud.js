import {createClient} from '@libsql/client/web'
import {createStats} from './stats.js'

function cloud(){
  const {TURSO_DATABASE_URL:url,TURSO_AUTH_TOKEN:authToken}=process.env
  if(!url||!authToken)return null
  try{
    return createStats(createClient({url,authToken}))
  }catch{
    console.warn('Chưa thể mở cơ sở dữ liệu thống kê.')
    return null
  }
}
export const cloudStats=cloud()
