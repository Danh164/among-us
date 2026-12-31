import { createServer } from 'node:http'
import {createClient} from '@libsql/client/web'
import {attachCloud} from '../cloud-game.js'
import { attachGame } from '../realtime.js'

const server = createServer((req, res) => {
  res.writeHead(426, { Upgrade: 'websocket' })
  res.end('WebSocket required')
})
const {TURSO_DATABASE_URL:url,TURSO_AUTH_TOKEN:authToken}=process.env
if(url&&authToken) attachCloud(server,createClient({url,authToken}))
else attachGame(server)
export default server
