// Fills public/images. For each picture in image-list.mjs, uses your file from
// assets-original/images (png, jpg or webp) and leaves the current one alone if there is none.
import { mkdir, readdir } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import { images } from './image-list.mjs'

const from = 'assets-original/images'
const to = 'public/images'
await mkdir(from, { recursive: true })
await mkdir(to, { recursive: true })
const files = (await readdir(from)).filter((f) => /\.(png|jpe?g|webp)$/i.test(f))
const base = (f) => path.parse(f).name.toLowerCase()

const waiting = []
await Promise.all(images.map(async (image) => {
  const file = files.find((f) => base(f) === (image.from ?? image.name))
  if (!file) return void waiting.push(image.name)
  let source = path.join(from, file)
  if (image.crop) {
    // A close-up cut from another photo: left, top, width and height as parts of the whole
    const { width, height } = await sharp(source).metadata()
    const [left, top, w, h] = image.crop
    source = await sharp(source).extract({ left: Math.round(left * width), top: Math.round(top * height), width: Math.round(w * width), height: Math.round(h * height) }).png().toBuffer()
  }
  // image.w is the largest size the page shows, so phones never download more than they need
  await Promise.all([[image.w, ''], [900, '-900']].map(([width, suffix]) =>
    sharp(source).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 76 }).toFile(path.join(to, `${image.name}${suffix}.webp`))))
}))

const unknown = files.filter((f) => !images.some((i) => i.name === base(f)))
console.log(`${images.length - waiting.length} of ${images.length} pictures are yours.`)
if (waiting.length) console.log(`Not found: ${waiting.join(', ')}`)
if (unknown.length) console.log(`Names not recognised, please rename: ${unknown.join(', ')}`)
