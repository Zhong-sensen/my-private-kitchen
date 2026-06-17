// 云函数：只加载菜谱数据（快速，不含图片URL转换）
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

exports.main = async () => {
  const db = cloud.database()
  let allRecipes = []
  let offset = 0
  while (true) {
    const res = await db.collection('recipe').skip(offset).limit(100).get()
    allRecipes = allRecipes.concat(res.data)
    if (res.data.length < 100) break
    offset += 100
  }
  return allRecipes
}
