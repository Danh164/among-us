// Build a standalone static site. The WebSocket function is deployed separately.
import {copyFile, cp, mkdir, readFile, stat} from 'node:fs/promises'
import {resolve} from 'node:path'

const root = resolve(import.meta.dirname, '..')
const assets = resolve(root, 'dist')
const modules = resolve(root, 'node_modules')

await cp(resolve(root, 'public'), assets, {
  recursive: true,
  filter: file => !file.endsWith('/.DS_Store')
})
await copyFile(resolve(modules, 'qrcode-generator/dist/qrcode.mjs'), resolve(assets, 'qr.mjs'))
for (const family of ['nunito', 'baloo-2']) {
  const from = resolve(modules, '@fontsource-variable', family)
  const to = resolve(assets, 'fonts', family)
  await mkdir(to, {recursive: true})
  for (const file of ['index.css', 'LICENSE', 'files']) {
    await cp(resolve(from, file), resolve(to, file), {recursive: true})
  }
}

// Fail the build if a static route depends on the LAN server to return a file.
const config = JSON.parse(await readFile(resolve(root, 'vercel.json'), 'utf8'))
const output = resolve(root, config.outputDirectory)
const entry = config.rewrites.find(route => route.source === '/')?.destination ?? '/index.html'
const html = await readFile(resolve(output, '.' + entry), 'utf8')
const required = new Set(['qr.mjs', 'deck.css', 'art/deck.png', 'art/harbor.png', 'audio.js', 'art/pursuit.mp3', 'art/signals.mp3'])
for (const [,url] of html.matchAll(/(?:href|src)="\/([^"]+)"/g)) required.add(url)
for (const file of required) {
  const info = await stat(resolve(output, file))
  if (!info.isFile() || !info.size) throw new Error('Invalid static asset: ' + file)
}
console.log('Verified', entry, 'and', required.size, 'static assets in', config.outputDirectory)
