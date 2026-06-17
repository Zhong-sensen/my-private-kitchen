// pages/recipe-detail/recipe-detail.js
const app = getApp()

Page({
  data: {
    recipe: null,
    feedbackList: [],
    toastVisible: false,
    toastMsg: ''
  },

  onLoad(options) {
    const id = parseInt(options.id)
    this.loadRecipe(id)
    // 云端数据加载完成后刷新
    app.onCloudDataReady(() => {
      this.loadRecipe(id)
    })
  },

  loadRecipe(id) {
    const recipes = app.globalData.recipes || []
    const recipe = recipes.find(r => r.id === id)
    if (!recipe) return

    // 加载评价
    const orders = app.globalData.orders || []
    const feedbackList = []
    orders.forEach(order => {
      if (order.status === 'completed' && order.feedback && order.items.some(item => item.recipeId === id)) {
        feedbackList.push({
          orderId: order.id,
          rating: order.feedback.rating,
          starsText: '★'.repeat(order.feedback.rating) + '☆'.repeat(5 - order.feedback.rating),
          comment: order.feedback.comment,
          submittedAt: order.feedback.submittedAt
        })
      }
    })

    // 计算图片URL
    recipe.displayImage = this.getImageUrl(recipe)

    this.setData({
      recipe,
      feedbackList
    })

    // 设置页面标题
    wx.setNavigationBarTitle({
      title: recipe.name
    })
  },

  // 获取菜谱图片URL（云图片优先）
  getImageUrl(recipe) {
    if (!recipe) return ''
    if (recipe._tempImageUrl) return recipe._tempImageUrl
    if (recipe.cloudImage && recipe.cloudImage.startsWith('http')) return recipe.cloudImage
    if (recipe.image && recipe.image.startsWith('http') && !recipe.image.includes('placeholder')) return recipe.image
    return ''
  },

  // 切换收藏
  toggleFavorite() {
    const recipes = app.globalData.recipes
    const recipe = recipes.find(r => r.id === this.data.recipe.id)
    if (recipe) {
      recipe.favorite = !recipe.favorite
      app.saveRecipes()
      this.setData({ recipe })
      this.showToast(recipe.favorite ? '已收藏' : '已取消收藏')
    }
  },

  // 加入购物车
  addToCart() {
    const cart = app.globalData.cart
    const id = this.data.recipe.id
    const existing = cart.find(item => item.recipeId === id)
    if (existing) {
      existing.quantity++
    } else {
      cart.push({ recipeId: id, quantity: 1 })
    }
    app.saveCart()
    this.showToast('已添加到购物车')
  },

  // Toast
  showToast(msg) {
    this.setData({ toastVisible: true, toastMsg: msg })
    setTimeout(() => {
      this.setData({ toastVisible: false })
    }, 2500)
  }
})
