import { createServer } from 'node:http'
import { attachGame } from '../realtime.js'

const server = createServer((req, res) => {
  res.writeHead(426, { Upgrade: 'websocket' })
  res.end('WebSocket required')
})
attachGame(server)
export default server
