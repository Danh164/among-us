// Build a standalone static site. The WebSocket function is deployed separately.
import {copyFile, cp, mkdir} from 'node:fs/promises'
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
