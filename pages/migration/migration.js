// pages/migration/migration.js
const app = getApp()

Page({
  data: {
    recipeStatus: 'waiting',
    recipeStatusText: '等待迁移',
    recipeProgress: 0,
    migrating: false,
    logs: ['准备就绪...']
  },

  onLoad() {
    this.addLog('页面加载成功')
  },

  // 测试云连接
  async testCloud() {
    this.addLog('=== 测试云连接 ===')
    const db = wx.cloud.database()

    try {
      // 测试1: 写入一条
      this.addLog('测试写入...')
      const addRes = await db.collection('recipe').add({
        data: { name: '测试菜', _test: true }
      })
      this.addLog(`✅ 写入成功, _id: ${addRes._id}`)

      // 测试2: 读取
      this.addLog('测试读取...')
      const getRes = await db.collection('recipe').count()
      this.addLog(`✅ 读取成功, 总数: ${getRes.total}`)

      // 测试3: 删除测试数据
      await db.collection('recipe').doc(addRes._id).remove()
      this.addLog('✅ 删除测试数据成功')

      this.addLog('=== 云连接正常！可以开始迁移 ===')
    } catch (err) {
      this.addLog(`❌ 云连接失败: ${err.message}`)
      this.addLog('错误详情: ' + JSON.stringify(err))
    }
  },

  // 开始迁移
  async startMigration() {
    if (this.data.migrating) return

    // 先测试连接
    const db = wx.cloud.database()
    try {
      const testAdd = await db.collection('recipe').add({ data: { _test: true } })
      await db.collection('recipe').doc(testAdd._id).remove()
      this.addLog('✅ 云连接测试通过')
    } catch (err) {
      this.addLog('❌ 云连接失败，无法迁移: ' + err.message)
      return
    }

    this.setData({ migrating: true, recipeStatus: 'uploading', recipeStatusText: '上传中...' })
    this.addLog('=== 开始迁移菜谱数据 ===')

    // 加载本地数据
    let recipes = []
    try {
      recipes = require('../../data/all-recipes.js')
      this.addLog(`本地数据: ${recipes.length} 道菜谱`)
    } catch (e) {
      this.addLog('❌ 无法加载本地数据: ' + e.message)
      this.setData({ migrating: false })
      return
    }

    // 逐条上传（最稳的方式）
    let uploaded = 0
    let failed = 0

    for (let i = 0; i < recipes.length; i++) {
      const recipe = recipes[i]
      const data = { ...recipe }
      delete data._id
      if (data.image && data.image.startsWith('local:')) data.image = ''

      try {
        await db.collection('recipe').add({ data })
        uploaded++
      } catch (err) {
        failed++
        if (failed <= 3) this.addLog(`⚠️ 第${i+1}条失败: ${err.message}`)
      }

      // 每10条更新进度
      if ((uploaded + failed) % 10 === 0 || i === recipes.length - 1) {
        const progress = Math.round(((uploaded + failed) / recipes.length) * 100)
        this.setData({
          recipeProgress: progress,
          recipeStatusText: `${uploaded}/${recipes.length}`
        })
      }

      // 每条间隔50ms
      await new Promise(r => setTimeout(r, 50))
    }

    this.setData({ migrating: false, recipeStatus: 'done', recipeStatusText: `完成 ${uploaded} 道` })
    this.addLog(`✅ 迁移完成: ${uploaded}道成功, ${failed}道失败`)
  },

  // 清除云端数据并重新上传
  async reMigrate() {
    if (this.data.migrating) return
    this.setData({ migrating: true, recipeStatus: 'uploading', recipeStatusText: '清除中...' })
    const db = wx.cloud.database()

    try {
      // 获取所有记录的 _id
      this.addLog('=== 清除云端旧数据 ===')
      let totalDeleted = 0
      while (true) {
        const res = await db.collection('recipe').limit(100).get()
        if (res.data.length === 0) break
        const tasks = res.data.map(doc => db.collection('recipe').doc(doc._id).remove())
        await Promise.all(tasks)
        totalDeleted += res.data.length
        this.setData({ recipeStatusText: `已清除 ${totalDeleted} 条` })
        if (res.data.length < 100) break
      }
      this.addLog(`✅ 已清除 ${totalDeleted} 条旧数据`)
    } catch (err) {
      this.addLog(`⚠️ 清除出错: ${err.message}`)
    }

    // 重新上传
    this.setData({ recipeStatusText: '上传中...' })
    let recipes = []
    try {
      recipes = require('../../data/all-recipes.js')
      this.addLog(`本地数据: ${recipes.length} 道菜谱`)
    } catch (e) {
      this.addLog('❌ 无法加载本地数据')
      this.setData({ migrating: false })
      return
    }

    let uploaded = 0
    let failed = 0
    for (let i = 0; i < recipes.length; i++) {
      const recipe = recipes[i]
      const data = { ...recipe }
      delete data._id
      if (data.image && data.image.startsWith('local:')) data.image = ''
      try {
        await db.collection('recipe').add({ data })
        uploaded++
      } catch (err) {
        failed++
        if (failed <= 3) this.addLog(`⚠️ 第${i+1}条失败: ${err.message}`)
      }
      if ((uploaded + failed) % 10 === 0 || i === recipes.length - 1) {
        const progress = Math.round(((uploaded + failed) / recipes.length) * 100)
        this.setData({ recipeProgress: progress, recipeStatusText: `${uploaded}/${recipes.length}` })
      }
      await new Promise(r => setTimeout(r, 50))
    }

    this.setData({ migrating: false, recipeStatus: 'done', recipeStatusText: `完成 ${uploaded} 道` })
    this.addLog(`✅ 重新上传完成: ${uploaded}道成功, ${failed}道失败`)
  },

  // 关联云存储图片到菜谱（通过云函数，无查询限制）
  async linkImages() {
    if (this.data.migrating) return
    this.setData({ migrating: true, recipeStatus: 'uploading', recipeStatusText: '执行中...' })
    this.addLog('=== 通过云函数关联图片 ===')

    try {
      const res = await wx.cloud.callFunction({
        name: 'linkImages',
        data: {}
      })
      const result = res.result
      this.addLog(`菜谱总数: ${result.total}`)
      this.addLog(`更新: ${result.updated} 条`)
      this.addLog(`跳过: ${result.skipped} 条（已有图片）`)
      this.setData({ migrating: false, recipeStatus: 'done', recipeStatusText: `更新 ${result.updated} 条` })
      this.addLog('✅ 关联完成!')
    } catch (err) {
      this.addLog(`❌ 云函数调用失败: ${err.message}`)
      this.setData({ migrating: false })
    }
  },

  addLog(msg) {
    const now = new Date()
    const t = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}:${String(now.getSeconds()).padStart(2,'0')}`
    const logs = [`[${t}] ${msg}`, ...this.data.logs.slice(0, 49)]
    this.setData({ logs })
  }
})
