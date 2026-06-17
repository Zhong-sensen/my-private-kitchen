/**
 * 图片工具函数 - 统一处理菜谱图片来源
 *
 * 图片优先级：
 * 1. cloudImage - 云存储文件ID（cloud://xxx）
 * 2. image - 外部URL（https://xxx）或本地路径
 * 3. 占位符
 */

// 获取菜谱图片URL
function getRecipeImage(recipe) {
  if (!recipe) return ''

  // 优先使用云存储图片
  if (recipe.cloudImage) {
    return recipe.cloudImage
  }

  // 使用外部URL
  if (recipe.image && recipe.image.startsWith('http')) {
    return recipe.image
  }

  // 本地图片路径（小程序项目内）
  if (recipe.image && !recipe.image.startsWith('local:')) {
    return `/images/recipe-${recipe.id}.png`
  }

  // 无图片
  return ''
}

// 获取占位符
function getPlaceholder() {
  return ''  // 在 wxml 中用条件渲染处理
}

module.exports = {
  getRecipeImage,
  getPlaceholder
}
