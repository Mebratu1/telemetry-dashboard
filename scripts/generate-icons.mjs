import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '..')
const svgPath = path.join(root, 'public/icons/icon.svg')
const outDir = path.join(root, 'public/icons')

async function main() {
  const { default: sharp } = await import('sharp')
  const svg = fs.readFileSync(svgPath)

  await sharp(svg).resize(192, 192).png().toFile(path.join(outDir, 'icon-192.png'))
  await sharp(svg).resize(512, 512).png().toFile(path.join(outDir, 'icon-512.png'))

  const inner = 384
  const iconBuf = await sharp(svg).resize(inner, inner).png().toBuffer()
  await sharp({
    create: {
      width: 512,
      height: 512,
      channels: 4,
      background: { r: 2, g: 6, b: 23, alpha: 1 },
    },
  })
    .composite([{ input: iconBuf, gravity: 'centre' }])
    .png()
    .toFile(path.join(outDir, 'icon-maskable-512.png'))

  console.log('Generated PWA icons in public/icons/')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
