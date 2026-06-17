/**
 * 生成 TabBar 占位图标
 * 使用方法: cd miniprogram && node scripts/generate-icons.js
 * 生成 81x81 像素的圆形图标（微信推荐尺寸）
 */

const fs = require('fs')
const path = require('path')

// 简易 PNG 生成器（无依赖）
function createPNG(width, height, r, g, b, alpha) {
  // PNG 文件结构：签名 + IHDR + IDAT + IEND
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

  // IHDR chunk
  const ihdrData = Buffer.alloc(13)
  ihdrData.writeUInt32BE(width, 0)
  ihdrData.writeUInt32BE(height, 4)
  ihdrData[8] = 8    // bit depth
  ihdrData[9] = 6    // color type: RGBA
  ihdrData[10] = 0   // compression
  ihdrData[11] = 0   // filter
  ihdrData[12] = 0   // interlace
  const ihdr = makeChunk('IHDR', ihdrData)

  // IDAT chunk - 图像数据
  // 创建原始像素数据（每行前加 filter byte 0）
  const rawData = Buffer.alloc((width * 4 + 1) * height)
  for (let y = 0; y < height; y++) {
    rawData[y * (width * 4 + 1)] = 0 // filter: none
    for (let x = 0; x < width; x++) {
      const offset = y * (width * 4 + 1) + 1 + x * 4
      // 画圆形
      const cx = width / 2, cy = height / 2, radius = width / 2 - 2
      const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2)
      if (dist <= radius) {
        rawData[offset] = r
        rawData[offset + 1] = g
        rawData[offset + 2] = b
        rawData[offset + 3] = alpha
      } else {
        rawData[offset] = 0
        rawData[offset + 1] = 0
        rawData[offset + 2] = 0
        rawData[offset + 3] = 0
      }
    }
  }

  // 使用 zlib 压缩
  const zlib = require('zlib')
  const compressed = zlib.deflateSync(rawData)
  const idat = makeChunk('IDAT', compressed)

  // IEND chunk
  const iend = makeChunk('IEND', Buffer.alloc(0))

  return Buffer.concat([signature, ihdr, idat, iend])
}

function makeChunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length, 0)
  const typeBuffer = Buffer.from(type, 'ascii')
  const crcData = Buffer.concat([typeBuffer, data])
  const crc = crc32(crcData)
  const crcBuffer = Buffer.alloc(4)
  crcBuffer.writeUInt32BE(crc, 0)
  return Buffer.concat([length, typeBuffer, data, crcBuffer])
}

function crc32(buf) {
  let crc = 0xFFFFFFFF
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i]
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xEDB88320 : 0)
    }
  }
  return (crc ^ 0xFFFFFFFF) >>> 0
}

// 图标配置
const icons = [
  // 点菜页
  { name: 'tab-order.png', r: 180, g: 180, b: 180, a: 255 },          // 灰色（未选中）
  { name: 'tab-order-active.png', r: 224, g: 122, b: 95, a: 255 },    // 珊瑚色（选中）
  // 菜谱书页
  { name: 'tab-book.png', r: 180, g: 180, b: 180, a: 255 },
  { name: 'tab-book-active.png', r: 224, g: 122, b: 95, a: 255 },
  // 管理页
  { name: 'tab-manage.png', r: 180, g: 180, b: 180, a: 255 },
  { name: 'tab-manage-active.png', r: 224, g: 122, b: 95, a: 255 },
]

const imagesDir = path.join(__dirname, '..', 'images')

icons.forEach(icon => {
  const png = createPNG(81, 81, icon.r, icon.g, icon.b, icon.a)
  const filePath = path.join(imagesDir, icon.name)
  fs.writeFileSync(filePath, png)
  console.log(`✅ 生成: ${icon.name}`)
})

console.log('\n🎉 所有图标已生成到 images/ 目录')
console.log('📝 提示：这些是占位图标，后续可替换为自定义设计的图标')
