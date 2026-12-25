import { createServer } from 'node:http'
import { attachGame } from '../realtime.js'
import { cloudStats } from '../stats-cloud.js'

const server = createServer((req, res) => {
  res.writeHead(426, { Upgrade: 'websocket' })
  res.end('WebSocket required')
})
attachGame(server,{stats:cloudStats})
export default server
