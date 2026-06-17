/**
 * 生成小程序头像 144x144px
 * 使用方法: cd miniprogram && node scripts/generate-avatar.js
 */

const fs = require('fs')
const path = require('path')

// 简易 PNG 生成（144x144 圆形头像）
function createPNG(size, pixels) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

  // IHDR
  const ihdrData = Buffer.alloc(13)
  ihdrData.writeUInt32BE(size, 0)
  ihdrData.writeUInt32BE(size, 4)
  ihdrData[8] = 8; ihdrData[9] = 6; ihdrData[10] = 0; ihdrData[11] = 0; ihdrData[12] = 0
  const ihdr = makeChunk('IHDR', ihdrData)

  // IDAT
  const rawData = Buffer.alloc((size * 4 + 1) * size)
  for (let y = 0; y < size; y++) {
    rawData[y * (size * 4 + 1)] = 0
    for (let x = 0; x < size; x++) {
      const offset = y * (size * 4 + 1) + 1 + x * 4
      const idx = (y * size + x) * 4
      rawData[offset] = pixels[idx]
      rawData[offset + 1] = pixels[idx + 1]
      rawData[offset + 2] = pixels[idx + 2]
      rawData[offset + 3] = pixels[idx + 3]
    }
  }
  const zlib = require('zlib')
  const compressed = zlib.deflateSync(rawData)
  const idat = makeChunk('IDAT', compressed)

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

// 生成像素数据
const size = 144
const pixels = Buffer.alloc(size * size * 4)
const cx = size / 2, cy = size / 2, radius = size / 2 - 2

// 颜色
const bgColor = [253, 248, 243]     // #FDF8F3 暖白背景
const circleColor = [224, 122, 95]   // #E07A5F 珊瑚色
const iconColor = [255, 255, 255]    // 白色图标
const shadowColor = [200, 100, 75]   // 深一点的珊瑚色

for (let y = 0; y < size; y++) {
  for (let x = 0; x < size; x++) {
    const idx = (y * size + x) * 4
    const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2)

    if (dist <= radius) {
      // 圆形背景
      pixels[idx] = circleColor[0]
      pixels[idx + 1] = circleColor[1]
      pixels[idx + 2] = circleColor[2]
      pixels[idx + 3] = 255

      // 绘制勺子图标（简化版）
      const nx = (x - cx) / radius  // 归一化坐标 -1 到 1
      const ny = (y - cy) / radius

      // 勺子头部（圆形）- 在上方
      const spoonHeadDist = Math.sqrt((nx - 0) ** 2 + (ny + 0.15) ** 2)
      if (spoonHeadDist < 0.28) {
        pixels[idx] = iconColor[0]
        pixels[idx + 1] = iconColor[1]
        pixels[idx + 2] = iconColor[2]
      }

      // 勺子手柄（竖线）- 在下方
      if (Math.abs(nx) < 0.06 && ny > 0.1 && ny < 0.55) {
        pixels[idx] = iconColor[0]
        pixels[idx + 1] = iconColor[1]
        pixels[idx + 2] = iconColor[2]
      }

      // 小蒸汽线条（勺子上方）
      // 蒸汽1
      const steam1Dist = Math.sqrt((nx + 0.12) ** 2 + (ny + 0.52) ** 2)
      if (steam1Dist < 0.04 && ny < -0.45) {
        pixels[idx] = iconColor[0]
        pixels[idx + 1] = iconColor[1]
        pixels[idx + 2] = iconColor[2]
        pixels[idx + 3] = 180
      }
      // 蒸汽2
      const steam2Dist = Math.sqrt((nx - 0.05) ** 2 + (ny + 0.55) ** 2)
      if (steam2Dist < 0.035 && ny < -0.48) {
        pixels[idx] = iconColor[0]
        pixels[idx + 1] = iconColor[1]
        pixels[idx + 2] = iconColor[2]
        pixels[idx + 3] = 160
      }
      // 蒸汽3
      const steam3Dist = Math.sqrt((nx + 0.2) ** 2 + (ny + 0.48) ** 2)
      if (steam3Dist < 0.03 && ny < -0.42) {
        pixels[idx] = iconColor[0]
        pixels[idx + 1] = iconColor[1]
        pixels[idx + 2] = iconColor[2]
        pixels[idx + 3] = 140
      }
    } else {
      // 透明背景
      pixels[idx] = 0
      pixels[idx + 1] = 0
      pixels[idx + 2] = 0
      pixels[idx + 3] = 0
    }
  }
}

const png = createPNG(size, pixels)
const outputPath = path.join(__dirname, '..', 'images', 'app-avatar.png')
fs.writeFileSync(outputPath, png)
console.log(`✅ 头像已生成: ${outputPath}`)
console.log(`   尺寸: ${size}x${size}px`)
console.log(`   大小: ${png.length} bytes`)
