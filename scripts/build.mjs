// Build a standalone static site. The WebSocket function is deployed separately.
import {copyFile, cp, mkdir, writeFile, readFile, rm, stat} from 'node:fs/promises'
import {resolve} from 'node:path'

const root = resolve(import.meta.dirname, '..')
const assets = resolve(root, 'dist')
const modules = resolve(root, 'node_modules')

// Removed public pages must not survive a subsequent build.
await rm(assets, {recursive:true, force:true})
await cp(resolve(root, 'public'), assets, {
  recursive: true,
  filter: file => !file.endsWith('/.DS_Store')
})
if(process.env.GAME_SERVER_ORIGIN) {
  const url=new URL(process.env.GAME_SERVER_ORIGIN)
  if(url.protocol!=='https:'||url.href!==url.origin+'/') throw Error('GAME_SERVER_ORIGIN must be an HTTPS origin')
  await writeFile(resolve(assets,'network.js'),'export const gameOrigin='+JSON.stringify(url.origin)+'\n')
}
await copyFile(resolve(modules, 'qrcode-generator/dist/qrcode.mjs'), resolve(assets, 'qr.mjs'))
for(const file of ['three.core.min.js','three.module.min.js']) {
  await copyFile(resolve(modules,'three/build',file),resolve(assets,file))
}
await copyFile(resolve(modules,'three/LICENSE'),resolve(assets,'three-LICENSE.txt'))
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
const required = new Set([
  'animals.js','art.js','materials.js','breeze.js',
  'puzzles.js','tasks.js','activities.js','activities.css',
  'stage.js','cinema.js','graphics.js','scenery.js','tide.js','models.js','strikes.js','three.module.min.js','three.core.min.js','qr.mjs','deck.css',
  'art/deck.png','art/harbor.png','art/helm.svg','art/horizon.svg','art/bubbles.svg','art/voyages.svg',
  'audio.js','art/pursuit.mp3','art/signals.mp3','art/slash.mp3'
])
const { maps }=await import('../public/rules.js')
for(const map of Object.values(maps)) required.add(map.image.slice(1).split('?')[0])
for (const [,url] of html.matchAll(/(?:href|src)="\/([^"]+)"/g)) required.add(url)
for (const file of required) {
  const info = await stat(resolve(output, file))
  if (!info.isFile() || !info.size) throw new Error('Invalid static asset: ' + file)
}
console.log('Verified', entry, 'and', required.size, 'static assets in', config.outputDirectory)
