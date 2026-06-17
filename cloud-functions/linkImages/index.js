// 云函数：关联图片（优化版，一次性批量检查）
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const CLOUD_PREFIX = 'cloud://cloud1-d9g7jrr4afc1fc7b4.636c-cloud1-d9g7jrr4afc1fc7b4-1444133089/'

exports.main = async () => {
  const db = cloud.database()

  // 1. 读取所有菜谱名
  let recipes = []
  let offset = 0
  while (true) {
    const res = await db.collection('recipe').field({ _id: 1, name: 1, cloudImage: 1 }).skip(offset).limit(20).get()
    recipes = recipes.concat(res.data)
    if (res.data.length < 20) break
    offset += 20
  }

  // 2. 收集所有需要检查的 fileID（只检查没有 cloudImage 的）
  const needCheck = recipes.filter(r => !r.cloudImage)
  const allFileIds = []
  needCheck.forEach(r => {
    allFileIds.push({ id: r._id, name: r.name, fileID: `${CLOUD_PREFIX}${r.name}.png` })
    allFileIds.push({ id: r._id, name: r.name, fileID: `${CLOUD_PREFIX}${r.name}.jpg` })
  })

  // 3. 一次性批量检查（最多50个）
  const found = new Map()
  for (let i = 0; i < allFileIds.length; i += 50) {
    const batch = allFileIds.slice(i, i + 50)
    try {
      const res = await cloud.getTempFileURL({ fileList: batch.map(f => f.fileID) })
      res.fileList.forEach((file, j) => {
        if (file.tempFileURL && !found.has(batch[j].id)) {
          found.set(batch[j].id, batch[j].fileID)
        }
      })
    } catch (e) {}
  }

  // 4. 更新数据库
  let updated = 0
  for (const [docId, fileID] of found) {
    try {
      await db.collection('recipe').doc(docId).update({ data: { cloudImage: fileID } })
      updated++
    } catch (e) {}
  }

  return { total: recipes.length, checked: needCheck.length, matched: found.size, updated }
}
