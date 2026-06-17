/**
 * 从 CookLikeHOC-main 的 Markdown 文件重新解析菜谱数据
 * 使用方法: cd miniprogram && node scripts/parse-original-recipes.js
 */

const fs = require('fs')
const path = require('path')

const BASE_DIR = path.join(__dirname, '..', '..', 'CookLikeHOC-main')
const CATEGORIES = ['炒菜', '炖菜', '烤类', '凉拌', '卤菜', '砂锅菜', '汤', '烫菜', '饮品', '早餐', '炸品', '蒸菜', '主食', '煮锅', '配料']

// 分类难度映射
const DIFFICULTY_MAP = {
  '简单': '简单', '中等': '中等', '困难': '困难'
}

// 分类时间估算
const TIME_MAP = {
  '炒菜': '20分钟', '炖菜': '40分钟', '烤类': '30分钟', '凉拌': '15分钟',
  '卤菜': '60分钟', '砂锅菜': '30分钟', '汤': '30分钟', '烫菜': '20分钟',
  '饮品': '10分钟', '早餐': '20分钟', '炸品': '25分钟', '蒸菜': '30分钟',
  '主食': '25分钟', '煮锅': '30分钟', '配料': '10分钟'
}

// 价格估算
const PRICE_MAP = {
  '炒菜': 22, '炖菜': 35, '烤类': 30, '凉拌': 16, '卤菜': 28,
  '砂锅菜': 32, '汤': 20, '烫菜': 25, '饮品': 12, '早餐': 15,
  '炸品': 18, '蒸菜': 20, '主食': 18, '煮锅': 28, '配料': 8
}

function parseMarkdown(filePath, category) {
  const content = fs.readFileSync(filePath, 'utf-8')
  const lines = content.split('\n')

  // 提取标题
  let name = ''
  for (const line of lines) {
    const m = line.match(/^#\s+(.+)/)
    if (m) { name = m[1].trim(); break }
  }
  if (!name) return null

  // 提取配料
  let ingredients = []
  let inIngredients = false
  let inSteps = false
  let steps = []

  for (const line of lines) {
    const trimmed = line.trim()

    if (trimmed.match(/^##\s*(配料|原料|食材|材料)/)) {
      inIngredients = true
      inSteps = false
      continue
    }
    if (trimmed.match(/^##\s*步骤/)) {
      inIngredients = false
      inSteps = true
      continue
    }
    if (trimmed.match(/^##\s*(营养|热量|贴士|小贴)/)) {
      inIngredients = false
      inSteps = false
      continue
    }
    if (trimmed.startsWith('## ')) {
      inIngredients = false
      inSteps = false
      continue
    }

    if (inIngredients) {
      const m = trimmed.match(/^[-*]\s+(.+)/)
      if (m) {
        let ing = m[1].trim()
        // 清理括号内的品牌信息
        ing = ing.replace(/（.*?）/g, '').replace(/\(.*?\)/g, '').trim()
        if (ing && ing !== '适量') ingredients.push(ing)
      }
    }

    if (inSteps) {
      const m = trimmed.match(/^[-*]\s*(\d+\.?\s*)?(.+)/)
      if (m && m[2]) {
        let step = m[2].trim()
        // 清理步骤中的特殊字符
        step = step.replace(/^[\d]+\.\s*/, '').trim()
        if (step && step.length > 2) steps.push(step)
      }
    }
  }

  // 分离食材和调料
  const seasonings = ['盐', '油', '生抽', '老抽', '醋', '糖', '鸡精', '味精', '蚝油',
    '料酒', '淀粉', '花椒', '辣椒', '蒜', '姜', '葱', '酱油', '豆瓣酱',
    '藤椒油', '芝麻香油', '白砂糖', '胡椒粉', '五香粉', '十三香', '八角',
    '桂皮', '香叶', '干辣椒', '蒜蓉', '蒜花', '香菜', '蒜子']

  const mainIngredients = ingredients.filter(i => !seasonings.some(s => i.includes(s)))
  const recipeSeasonings = ingredients.filter(i => seasonings.some(s => i.includes(s)))

  // 如果没有分离出调料，全部放到食材里
  if (recipeSeasonings.length === 0 && mainIngredients.length > 0) {
    return {
      name,
      category,
      ingredients: mainIngredients,
      seasoning: [],
      steps
    }
  }

  return {
    name,
    category,
    ingredients: mainIngredients.length > 0 ? mainIngredients : ingredients,
    seasoning: recipeSeasonings,
    steps
  }
}

// 主流程
const allRecipes = []
let id = 1

for (const cat of CATEGORIES) {
  const catDir = path.join(BASE_DIR, cat)
  if (!fs.existsSync(catDir)) continue

  const files = fs.readdirSync(catDir).filter(f => f.endsWith('.md'))
  for (const file of files) {
    const filePath = path.join(catDir, file)
    const recipe = parseMarkdown(filePath, cat)
    if (recipe && recipe.name && recipe.steps.length > 0) {
      // 检查图片是否存在
      const imgPath = path.join(BASE_DIR, 'images', `${recipe.name}.png`)
      const hasImage = fs.existsSync(imgPath)

      allRecipes.push({
        id: id++,
        name: recipe.name,
        category: recipe.category,
        difficulty: recipe.steps.length > 3 ? '中等' : '简单',
        time: TIME_MAP[recipe.category] || '20分钟',
        image: hasImage ? `${recipe.name}.png` : '',
        cloudImage: '',
        ingredients: recipe.ingredients,
        seasoning: recipe.seasoning,
        steps: recipe.steps,
        cookedCount: 0,
        completedCount: 0,
        superbCount: 0,
        isMastered: false,
        favorite: false,
        price: PRICE_MAP[recipe.category] || 25,
        lastCooked: ''
      })
    }
  }
}

console.log(`✅ 解析完成: ${allRecipes.length} 道菜谱`)

// 输出分类统计
const cats = {}
allRecipes.forEach(r => { cats[r.category] = (cats[r.category] || 0) + 1 })
console.log('\n📊 分类统计:')
Object.entries(cats).sort((a, b) => b[1] - a[1]).forEach(([cat, count]) => {
  console.log(`   ${cat}: ${count}道`)
})

// 生成数据文件
const output = `// 从 CookLikeHOC 原始 Markdown 重新解析的菜谱数据
// 由 scripts/parse-original-recipes.js 自动生成
module.exports = ${JSON.stringify(allRecipes, null, 2)}
`

const outputPath = path.join(__dirname, '..', 'data', 'all-recipes.js')
fs.writeFileSync(outputPath, output, 'utf-8')
console.log(`\n📁 已保存到: data/all-recipes.js`)

// 同时生成到项目根目录供原版使用
const rootOutput = fs.readFileSync(path.join(__dirname, '..', '..', 'recipes-data.js'), 'utf-8')
