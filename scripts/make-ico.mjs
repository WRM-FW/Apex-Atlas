// FT-21: build assets/favicon.ico into dist/ from the existing favicon.png.
// The .ico is a binary file and this repository is published through a
// text-only pipeline, so it is generated at build time instead of being
// committed. Format: a single 64x64 PNG-compressed ICONDIR entry, which
// every modern browser accepts for the legacy .ico slot.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'

const src = 'assets/favicon.png'
const dst = 'dist/assets/favicon.ico'
if (!existsSync(src) || !existsSync('dist/assets')) {
  console.log('make-ico: skipped (missing', !existsSync(src) ? src : 'dist/assets', ')')
  process.exit(0)
}
const png = readFileSync(src)
// PNG IHDR: width/height are big-endian uint32 at bytes 16..24
const w = png.readUInt32BE(16)
const h = png.readUInt32BE(20)
const header = Buffer.alloc(6)
header.writeUInt16LE(0, 0) // reserved
header.writeUInt16LE(1, 2) // type: icon
header.writeUInt16LE(1, 4) // image count
const entry = Buffer.alloc(16)
entry.writeUInt8(w >= 256 ? 0 : w, 0)
entry.writeUInt8(h >= 256 ? 0 : h, 1)
entry.writeUInt8(0, 2) // palette colours
entry.writeUInt8(0, 3) // reserved
entry.writeUInt16LE(1, 4) // colour planes
entry.writeUInt16LE(32, 6) // bits per pixel
entry.writeUInt32LE(png.length, 8)
entry.writeUInt32LE(6 + 16, 12) // image offset
writeFileSync(dst, Buffer.concat([header, entry, png]))
console.log('wrote', dst, 'from', src, `(${w}x${h})`)
