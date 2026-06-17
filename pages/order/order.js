// pages/order/order.js
const app = getApp()

Page({
  data: {
    categories: [],
    currentCategory: 'all',
    searchText: '',
    displayRecipes: [],
    loading: true,
    // 购物车
    showCartPanel: false,
    cartItems: [],
    cartCount: 0,
    cartTotalItems: 0,
    // 下单确认
    showConfirm: false,
    confirmItems: [],
    // Toast
    toastVisible: false,
    toastMsg: ''
  },

  onLoad() {
    this.setData({
      categories: app.globalData.categories
    })
    // 云端数据加载完成后刷新
    app.onCloudDataReady(() => {
      this.loadRecipes()
    })
  },

  // 获取菜谱图片URL（优先临时URL）
  getImageUrl(recipe) {
    if (!recipe) return ''
    if (recipe._tempImageUrl) return recipe._tempImageUrl
    if (recipe.cloudImage && recipe.cloudImage.startsWith('http')) return recipe.cloudImage
    if (recipe.image && recipe.image.startsWith('http') && !recipe.image.includes('placeholder')) return recipe.image
    return ''
  },

  // 批量将云文件ID转为临时URL
  async resolveCloudImages(recipes) {
    const cloudIds = []
    const indexMap = {}
    recipes.forEach((r, i) => {
      if (r.cloudImage && r.cloudImage.startsWith('cloud://')) {
        indexMap[cloudIds.length] = i
        cloudIds.push(r.cloudImage)
      }
    })
    if (cloudIds.length === 0) return recipes

    console.log(`[图片] 需要解析 ${cloudIds.length} 个云图片`)

    // 每批最多20个
    for (let i = 0; i < cloudIds.length; i += 20) {
      const batch = cloudIds.slice(i, i + 20)
      try {
        const res = await wx.cloud.getTempFileURL({ fileList: batch })
        let successCount = 0
        res.fileList.forEach((file, j) => {
          const recipeIdx = indexMap[i + j]
          if (file.tempFileURL) {
            recipes[recipeIdx]._resolvedImage = file.tempFileURL
            successCount++
          } else {
            console.log(`[图片] 转换失败: ${recipes[recipeIdx].name}`, file.errCode, file.errMsg)
          }
        })
        console.log(`[图片] 第${Math.floor(i/20)+1}批: ${successCount}/${batch.length} 成功`)
      } catch (e) {
        console.log(`[图片] 批次${i}出错:`, e.message)
      }
    }
    return recipes
  },

  onShow() {
    this.loadRecipes()
    this.updateCartCount()
  },

  // 加载并筛选菜谱
  loadRecipes() {
    this.setData({ loading: true })
    const recipes = app.globalData.recipes || []
    const { currentCategory, searchText } = this.data

    // 调试：检查前3道菜的图片数据
    if (recipes.length > 0) {
      const sample = recipes.slice(0, 3).map(r => ({
        name: r.name,
        cloudImage: r.cloudImage || '(空)',
        image: r.image || '(空)'
      }))
      console.log('[点菜页] 样本数据:', JSON.stringify(sample))
    }

    const filtered = recipes.filter(recipe => {
      // 分类筛选
      let matchCategory = true
      if (currentCategory === 'all') {
        matchCategory = true
      } else if (currentCategory === 'favorite') {
        matchCategory = recipe.favorite === true
      } else {
        matchCategory = recipe.category === currentCategory
      }

      // 搜索筛选（兼容 ingredients 可能是数组或字符串）
      let matchSearch = true
      if (searchText) {
        const q = searchText.toLowerCase()
        const nameMatch = recipe.name && recipe.name.toLowerCase().includes(q)
        let ingredientMatch = false
        if (Array.isArray(recipe.ingredients)) {
          ingredientMatch = recipe.ingredients.some(ing => ing && ing.toLowerCase().includes(q))
        } else if (typeof recipe.ingredients === 'string') {
          ingredientMatch = recipe.ingredients.toLowerCase().includes(q)
        }
        matchSearch = nameMatch || ingredientMatch
      }

      return matchCategory && matchSearch
    })

    // 计算每道菜的显示图片
    let displayRecipes = filtered.map(recipe => ({
      ...recipe,
      displayImage: this.getImageUrl(recipe)
    }))

    this.setData({
      displayRecipes,
      loading: false
    })

    // 如果有未解析的云图片，异步批量转换
    const unresolved = displayRecipes.filter(r => r.cloudImage && r.cloudImage.startsWith('cloud://') && !r.displayImage)
    if (unresolved.length > 0) {
      this.resolveCloudImages(unresolved).then(resolved => {
        // 构建 recipeId → resolvedImage 映射
        const resolvedMap = {}
        resolved.forEach(r => { if (r._resolvedImage) resolvedMap[r.id] = r._resolvedImage })
        // 更新 displayRecipes
        const updated = this.data.displayRecipes.map(r => ({
          ...r,
          displayImage: resolvedMap[r.id] || r.displayImage
        }))
        this.setData({ displayRecipes: updated })
      })
    }
  },

  // 切换分类
  switchCategory(e) {
    const key = e.currentTarget.dataset.key
    this.setData({ currentCategory: key })
    this.loadRecipes()
  },

  // 搜索输入
  onSearchInput(e) {
    this.setData({ searchText: e.detail.value })
    // 防抖搜索
    if (this._searchTimer) clearTimeout(this._searchTimer)
    this._searchTimer = setTimeout(() => {
      this.loadRecipes()
    }, 300)
  },

  // 查看详情
  showDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/recipe-detail/recipe-detail?id=${id}`
    })
  },

  // 切换收藏
  toggleFavorite(e) {
    const id = e.currentTarget.dataset.id
    const recipes = app.globalData.recipes
    const recipe = recipes.find(r => r.id === id)
    if (recipe) {
      recipe.favorite = !recipe.favorite
      app.saveRecipes()
      this.loadRecipes()
      this.showToast(recipe.favorite ? '已收藏' : '已取消收藏')
    }
  },

  // 加入购物车
  addToCart(e) {
    const id = e.currentTarget.dataset.id
    const cart = app.globalData.cart
    const existing = cart.find(item => item.recipeId === id)
    if (existing) {
      existing.quantity++
    } else {
      cart.push({ recipeId: id, quantity: 1 })
    }
    app.saveCart()
    this.updateCartCount()
    this.showToast('已添加到购物车')
  },

  // 更新购物车计数
  updateCartCount() {
    const cart = app.globalData.cart
    const count = cart.reduce((sum, item) => sum + item.quantity, 0)
    this.setData({ cartCount: count })
  },

  // 显示购物车
  showCart() {
    this.loadCartItems()
    this.setData({ showCartPanel: true })
  },

  // 隐藏购物车
  hideCart() {
    this.setData({ showCartPanel: false })
  },

  // 加载购物车商品
  loadCartItems() {
    const cart = app.globalData.cart
    const recipes = app.globalData.recipes
    const items = cart.map(item => {
      const recipe = recipes.find(r => r.id === item.recipeId)
      if (!recipe) return null
      return {
        recipeId: item.recipeId,
        name: recipe.name,
        image: recipe.image,
        quantity: item.quantity,
        price: recipe.price
      }
    }).filter(Boolean)

    const totalItems = items.reduce((sum, item) => sum + item.quantity, 0)

    this.setData({
      cartItems: items,
      cartTotalItems: totalItems
    })
  },

  // 更新数量
  updateQty(e) {
    const { id, qty } = e.currentTarget.dataset
    const cart = app.globalData.cart
    if (qty <= 0) {
      const idx = cart.findIndex(item => item.recipeId === id)
      if (idx >= 0) cart.splice(idx, 1)
    } else {
      const item = cart.find(item => item.recipeId === id)
      if (item) item.quantity = qty
    }
    app.saveCart()
    this.updateCartCount()
    this.loadCartItems()
  },

  // 结算
  checkout() {
    if (this.data.cartItems.length === 0) {
      this.showToast('购物车为空')
      return
    }
    this.setData({
      showCartPanel: false,
      showConfirm: true,
      confirmItems: this.data.cartItems
    })
  },

  // 隐藏确认
  hideConfirm() {
    this.setData({ showConfirm: false })
  },

  // 提交订单
  submitOrder() {
    const cart = app.globalData.cart
    const recipes = app.globalData.recipes
    const now = new Date()
    const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`

    const items = cart.map(item => {
      const recipe = recipes.find(r => r.id === item.recipeId)
      if (!recipe) return null
      return {
        recipeId: recipe.id,
        name: recipe.name,
        quantity: item.quantity,
        price: recipe.price,
        subtotal: recipe.price * item.quantity
      }
    }).filter(Boolean)

    const total = items.reduce((sum, item) => sum + item.subtotal, 0)

    const order = {
      id: Date.now(),
      createdAt: dateStr,
      items,
      total,
      status: 'pending',
      feedback: null
    }

    app.globalData.orders.unshift(order)
    app.saveOrders()
    app.globalData.cart = []
    app.saveCart()
    this.updateCartCount()

    this.setData({
      showConfirm: false,
      confirmItems: []
    })

    this.showToast('下单成功！❤️')

    // 跳转到菜谱书页查看今日菜单
    wx.switchTab({
      url: '/pages/recipe-book/recipe-book'
    })
  },

  // Toast 提示
  showToast(msg) {
    this.setData({ toastVisible: true, toastMsg: msg })
    setTimeout(() => {
      this.setData({ toastVisible: false })
    }, 2500)
  }
})
