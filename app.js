// app.js
App({
  onLaunch() {
    // 初始化云开发
    if (wx.cloud) {
      wx.cloud.init({
        env: 'cloud1-d9g7jrr4afc1fc7b4',
        traceUser: true
      })
    }

    // 优先从本地缓存快速加载（保证页面立即有数据）
    this.loadRecipesLocal()

    // 后台从云端更新数据（有缓存，不每次都调用）
    this.loadRecipesFromCloud()
  },

  // 云端数据缓存（30分钟有效）
  _isCacheValid() {
    const cacheTime = wx.getStorageSync('recipes_cache_time')
    if (!cacheTime) return false
    return (Date.now() - cacheTime) < 30 * 60 * 1000  // 30分钟
  },

  _saveCacheTime() {
    wx.setStorageSync('recipes_cache_time', Date.now())
  },

  // 页面注册云端数据回调
  onCloudDataReady(callback) {
    if (!this._cloudDataCallbacks) this._cloudDataCallbacks = []
    this._cloudDataCallbacks.push(callback)
  },

  globalData: {
    recipes: [],
    cart: [],
    orders: [],
    cookingLogs: [],
    categories: [
      { key: 'all', name: '全部', icon: '📋' },
      { key: '炒菜', name: '炒菜', icon: '🍳' },
      { key: '炖菜', name: '炖菜', icon: '🍖' },
      { key: '烤类', name: '烤类', icon: '🔥' },
      { key: '凉拌', name: '凉拌', icon: '🥗' },
      { key: '卤菜', name: '卤菜', icon: '🥘' },
      { key: '砂锅菜', name: '砂锅', icon: '🍲' },
      { key: '汤', name: '汤品', icon: '🍜' },
      { key: '烫菜', name: '烫菜', icon: '🥘' },
      { key: '饮品', name: '饮品', icon: '🧋' },
      { key: '早餐', name: '早餐', icon: '🌅' },
      { key: '炸品', name: '炸品', icon: '🍟' },
      { key: '蒸菜', name: '蒸菜', icon: '🥟' },
      { key: '主食', name: '主食', icon: '🍚' },
      { key: '煮锅', name: '煮锅', icon: '🍲' },
      { key: '配料', name: '配料', icon: '🧂' },
      { key: 'favorite', name: '收藏', icon: '❤️' }
    ]
  },

  // ===== 云开发数据加载（有缓存，30分钟内不重复调用） =====
  loadRecipesFromCloud() {
    // 如果缓存有效，直接使用本地数据，不调用云函数
    if (this._isCacheValid()) {
      console.log('[云开发] 缓存有效，跳过云函数调用')
      return
    }

    wx.cloud.callFunction({
      name: 'loadAllRecipes',
      data: {}
    }).then(res => {
      const recipes = res.result
      if (recipes && recipes.length > 100) {
        console.log(`[云开发] 加载 ${recipes.length} 道菜谱`)
        // 清理 _openid 等服务端字段，保留 _tempImageUrl
        const cleaned = recipes.map(r => {
          const { _openid, ...rest } = r
          return rest
        })
        this.globalData.recipes = cleaned
        wx.setStorageSync('recipes', cleaned)
        this._saveCacheTime()
        // 通知所有页面刷新
        if (this._cloudDataCallbacks) {
          this._cloudDataCallbacks.forEach(cb => cb())
        }
      } else {
        console.log('[云开发] 云端数据不足，保留本地缓存')
      }
    }).catch(err => {
      console.warn('[云开发] 加载失败，保留本地缓存', err.message)
    })
  },

  _loadAllFromCloud() {
    const db = wx.cloud.database()
    const batchSize = 100
    let allRecipes = []

    const loadBatch = (offset) => {
      return db.collection('recipe')
        .skip(offset)
        .limit(batchSize)
        .get()
        .then(res => {
          allRecipes = allRecipes.concat(res.data)
          if (res.data.length === batchSize) {
            return loadBatch(offset + batchSize)
          }
          return allRecipes
        })
    }

    loadBatch(0).then(recipes => {
      // 只有加载到足够多的数据才覆盖本地缓存
      if (recipes.length >= 200) {
        const cleaned = recipes.map(r => ({
          ...r,
          image: (r.image && (r.image.startsWith('local:') || r.image.includes('placeholder'))) ? '' : r.image
        }))
        console.log(`[云开发] 加载 ${cleaned.length} 道菜谱，更新本地缓存`)
        this.globalData.recipes = cleaned
        wx.setStorageSync('recipes', cleaned)
      } else {
        console.log(`[云开发] 仅加载 ${recipes.length} 道，保留本地缓存`)
      }
    }).catch(err => {
      console.warn('[云开发] 加载失败，保留本地缓存', err.message)
    })
  },

  // 上传菜谱数据到云端（仅管理员调用）
  async uploadRecipesToCloud(recipes) {
    const db = wx.cloud.database()
    const batchSize = 20

    for (let i = 0; i < recipes.length; i += batchSize) {
      const batch = recipes.slice(i, i + batchSize)
      const tasks = batch.map(recipe => {
        return db.collection('recipe').add({ data: recipe })
      })
      await Promise.all(tasks)
      console.log(`[云开发] 已上传 ${Math.min(i + batchSize, recipes.length)}/${recipes.length}`)
    }
  },

  // 上传图片到云存储
  async uploadImageToCloud(filePath, cloudPath) {
    try {
      const res = await wx.cloud.uploadFile({
        filePath,
        cloudPath: `recipe-images/${cloudPath}`
      })
      return res.fileID
    } catch (err) {
      console.error(`[云开发] 图片上传失败: ${cloudPath}`, err)
      return ''
    }
  },

  // ===== 本地数据快速加载 =====
  loadRecipesLocal() {
    const DATA_VERSION = 6  // 修改此值可强制刷新缓存
    const cached = wx.getStorageSync('recipes')
    const cachedVersion = wx.getStorageSync('recipes_version')

    if (cached && cached.length > 100 && cachedVersion === DATA_VERSION) {
      this.globalData.recipes = cached
      console.log(`[本地] 加载缓存 ${cached.length} 道菜谱`)
    } else {
      try {
        const allRecipes = require('./data/all-recipes.js')
        const recipes = allRecipes.map(r => ({
          ...r,
          // 清理无效图片URL
          image: (r.image && (r.image.startsWith('local:') || r.image.includes('placeholder'))) ? '' : r.image
        }))
        this.globalData.recipes = recipes
        wx.setStorageSync('recipes', recipes)
        wx.setStorageSync('recipes_version', DATA_VERSION)
        console.log(`[本地] 加载内置 ${recipes.length} 道菜谱`)
      } catch (e) {
        const defaultRecipes = require('./data/default-recipes.js')
        this.globalData.recipes = defaultRecipes
        wx.setStorageSync('recipes', defaultRecipes)
      }
    }

    // 加载购物车
    const cart = wx.getStorageSync('cart')
    if (cart) this.globalData.cart = cart

    // 加载订单
    const orders = wx.getStorageSync('orders')
    if (orders) this.globalData.orders = orders

    // 加载制作记录
    const logs = wx.getStorageSync('cookingLogs')
    if (logs) this.globalData.cookingLogs = logs
  },

  // 保存菜谱到本地
  saveRecipes() {
    wx.setStorageSync('recipes', this.globalData.recipes)
  },

  // 保存购物车
  saveCart() {
    wx.setStorageSync('cart', this.globalData.cart)
  },

  // 保存订单
  saveOrders() {
    wx.setStorageSync('orders', this.globalData.orders)
  },

  // 保存制作记录
  saveCookingLogs() {
    wx.setStorageSync('cookingLogs', this.globalData.cookingLogs)
  }
})
