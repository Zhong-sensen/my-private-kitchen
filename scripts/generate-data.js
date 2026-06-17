/**
 * 从原始 recipes.json 生成小程序可用的菜谱数据
 * 使用方法: cd miniprogram && node scripts/generate-data.js
 */

const fs = require('fs')
const path = require('path')

// 读取原始数据
const recipesPath = path.join(__dirname, '..', '..', 'recipes.json')
const recipes = JSON.parse(fs.readFileSync(recipesPath, 'utf-8'))

// 图片目录
const imagesDir = path.join(__dirname, '..', '..', 'images')

// 处理每道菜谱
const processed = recipes.map((r, i) => {
  let imagePath = ''

  if (r.image) {
    // 修复路径：去掉 images/images/ 前缀
    let imgFile = r.image.replace('images/images/', 'images/').replace('images/', '')

    // 检查本地文件是否存在
    const localPath = path.join(imagesDir, imgFile)
    if (fs.existsSync(localPath)) {
      imagePath = `local:${imgFile}`  // 标记为本地文件，待上传
    } else if (r.image.startsWith('http')) {
      imagePath = r.image  // 外部URL，直接使用
    } else {
      imagePath = ''  // 无可用图片
    }
  }

  return {
    _id: `recipe_${r.id || (i + 1)}`,  // 固定ID，方便后续更新
    id: r.id || (i + 1),
    name: r.name,
    category: r.category,
    difficulty: r.difficulty,
    time: r.time,
    image: imagePath,
    cloudImage: '',  // 云存储文件ID，上传后填入
    ingredients: r.ingredients || [],
    seasoning: r.seasoning || [],
    steps: r.steps || [],
    cookedCount: 0,
    completedCount: 0,
    superbCount: 0,
    isMastered: false,
    favorite: false,
    price: r.price || 25,
    lastCooked: ''
  }
})

// 生成数据文件
const output = `// 自动生成的菜谱数据（${processed.length}道菜）
// 由 scripts/generate-data.js 生成，请勿手动编辑
module.exports = ${JSON.stringify(processed, null, 2)}
`

const outputPath = path.join(__dirname, '..', 'data', 'all-recipes.js')
fs.writeFileSync(outputPath, output, 'utf-8')
console.log(`✅ 已生成 ${processed.length} 道菜谱数据 -> data/all-recipes.js`)

// 生成图片上传清单
const imageList = processed
  .filter(r => r.image.startsWith('local:'))
  .map(r => ({
    id: r._id,
    name: r.name,
    localFile: path.join(imagesDir, r.image.replace('local:', '')),
    cloudPath: `recipe-images/${r.id}_${r.name}.png`
  }))

const imageListPath = path.join(__dirname, 'image-upload-list.json')
fs.writeFileSync(imageListPath, JSON.stringify(imageList, null, 2), 'utf-8')
console.log(`📸 需上传图片: ${imageList.length} 张 -> scripts/image-upload-list.json`)

// 生成统计
const cats = {}
processed.forEach(r => { cats[r.category] = (cats[r.category] || 0) + 1 })
console.log('\n📊 分类统计:')
Object.entries(cats).sort((a, b) => b[1] - a[1]).forEach(([cat, count]) => {
  console.log(`   ${cat}: ${count}道`)
})
