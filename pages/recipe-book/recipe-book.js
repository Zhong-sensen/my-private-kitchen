// pages/recipe-book/recipe-book.js
const app = getApp()

Page({
  data: {
    searchText: '',
    filteredRecipes: [],
    todayMenuItems: [],
    orderHistory: [],
    // 制作记录
    showCookModal: false,
    currentCookRecipeId: null,
    cookNotes: '',
    // 评价
    showFeedbackModal: false,
    currentFeedbackOrderId: null,
    feedbackRating: 0,
    feedbackComment: '',
    toastVisible: false,
    toastMsg: ''
  },

  onLoad() {
    app.onCloudDataReady(() => {
      this.loadTodayMenu()
      this.loadOrderHistory()
    })
  },

  onShow() {
    this.loadTodayMenu()
    this.loadOrderHistory()
  },

  // 搜索
  onSearchInput(e) {
    const searchText = e.detail.value
    this.setData({ searchText })
    if (this._searchTimer) clearTimeout(this._searchTimer)
    this._searchTimer = setTimeout(() => this.doSearch(), 300)
  },

  doSearch() {
    const recipes = app.globalData.recipes || []
    const q = this.data.searchText.toLowerCase()
    if (!q) {
      this.setData({ filteredRecipes: [] })
      return
    }
    const filtered = recipes.filter(r => {
      const nameMatch = r.name && r.name.toLowerCase().includes(q)
      let ingredientMatch = false
      if (Array.isArray(r.ingredients)) {
        ingredientMatch = r.ingredients.some(ing => ing && ing.toLowerCase().includes(q))
      } else if (typeof r.ingredients === 'string') {
        ingredientMatch = r.ingredients.toLowerCase().includes(q)
      }
      return nameMatch || ingredientMatch
    }).map(r => ({ ...r, displayImage: this.getImageUrl(r) }))

    this.setData({ filteredRecipes: filtered })
  },

  getImageUrl(recipe) {
    if (!recipe) return ''
    if (recipe._tempImageUrl) return recipe._tempImageUrl
    if (recipe.cloudImage && recipe.cloudImage.startsWith('http')) return recipe.cloudImage
    if (recipe.image && recipe.image.startsWith('http') && !recipe.image.includes('placeholder')) return recipe.image
    return ''
  },

  // 今日菜单
  loadTodayMenu() {
    const now = new Date()
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    const orders = app.globalData.orders || []
    const todayOrders = orders.filter(o => o.createdAt.startsWith(todayStr))

    const itemsMap = {}
    todayOrders.forEach(order => {
      order.items.forEach(item => {
        if (itemsMap[item.recipeId]) {
          itemsMap[item.recipeId].quantity += item.quantity
        } else {
          const recipe = app.globalData.recipes.find(r => r.id === item.recipeId)
          itemsMap[item.recipeId] = {
            recipeId: item.recipeId,
            name: item.name,
            image: recipe ? recipe.image : '',
            displayImage: recipe ? this.getImageUrl(recipe) : '',
            quantity: item.quantity
          }
        }
      })
    })
    this.setData({ todayMenuItems: Object.values(itemsMap) })
  },

  // 点单记录
  loadOrderHistory() {
    const orders = app.globalData.orders || []
    const grouped = {}
    orders.forEach(order => {
      const date = order.createdAt.split(' ')[0]
      if (!grouped[date]) grouped[date] = { date, orders: [], total: 0, expanded: false }
      grouped[date].orders.push({
        ...order,
        time: order.createdAt.split(' ')[1],
        feedback: order.feedback ? {
          ...order.feedback,
          starsText: '★'.repeat(order.feedback.rating) + '☆'.repeat(5 - order.feedback.rating)
        } : null
      })
      grouped[date].total += order.total
    })

    const history = Object.values(grouped).sort((a, b) => b.date.localeCompare(a.date))
    this.setData({ orderHistory: history })
  },

  toggleDay(e) {
    const date = e.currentTarget.dataset.date
    const history = this.data.orderHistory.map(group => {
      if (group.date === date) return { ...group, expanded: !group.expanded }
      return group
    })
    this.setData({ orderHistory: history })
  },

  // 查看详情
  showDetail(e) {
    wx.navigateTo({ url: `/pages/recipe-detail/recipe-detail?id=${e.currentTarget.dataset.id}` })
  },

  // 收藏
  toggleFavorite(e) {
    const id = e.currentTarget.dataset.id
    const recipe = app.globalData.recipes.find(r => r.id === id)
    if (recipe) {
      recipe.favorite = !recipe.favorite
      app.saveRecipes()
      this.doSearch()
      this.showToast(recipe.favorite ? '已收藏' : '已取消收藏')
    }
  },

  // 记录制作
  quickCook(e) {
    this.setData({ showCookModal: true, currentCookRecipeId: e.currentTarget.dataset.id, cookNotes: '' })
  },
  hideCookModal() { this.setData({ showCookModal: false }) },
  onCookNotesInput(e) { this.setData({ cookNotes: e.detail.value }) },
  submitCookRecord() {
    const recipe = app.globalData.recipes.find(r => r.id === this.data.currentCookRecipeId)
    if (recipe) {
      recipe.cookedCount = (recipe.cookedCount || 0) + 1
      recipe.lastCooked = new Date().toISOString().split('T')[0]
      app.saveRecipes()
      app.globalData.cookingLogs.unshift({ recipeId: recipe.id, date: recipe.lastCooked, notes: this.data.cookNotes })
      app.saveCookingLogs()
    }
    this.setData({ showCookModal: false })
    this.showToast('已记录制作')
  },

  // 标记完成
  markCompleted(e) {
    try {
      const id = Number(e.currentTarget.dataset.id)
      if (!id) return
      const order = app.globalData.orders.find(o => Number(o.id) === id)
      if (order) {
        order.status = 'completed'
        app.saveOrders()
        this.loadOrderHistory()
        this.showToast('已标记完成')
      }
    } catch (err) {
      console.error('markCompleted error:', err)
    }
  },

  // 删除订单
  deleteOrder(e) {
    try {
      const id = Number(e.currentTarget.dataset.id)
      if (!id) return
      wx.showModal({
        title: '确认删除',
        content: '确定要删除这条订单吗？',
        success: (res) => {
          if (res.confirm) {
            app.globalData.orders = app.globalData.orders.filter(o => Number(o.id) !== id)
            app.saveOrders()
            this.loadOrderHistory()
            this.loadTodayMenu()
            this.showToast('已删除')
          }
        }
      })
    } catch (err) {
      console.error('deleteOrder error:', err)
    }
  },

  // 评价
  showFeedback(e) {
    try {
      const id = Number(e.currentTarget.dataset.id)
      if (!id) return
      this.setData({ showFeedbackModal: true, currentFeedbackOrderId: id, feedbackRating: 0, feedbackComment: '' })
    } catch (err) {
      console.error('showFeedback error:', err)
    }
  },
  hideFeedback() { this.setData({ showFeedbackModal: false }) },
  setRating(e) { this.setData({ feedbackRating: Number(e.currentTarget.dataset.rating) }) },
  onFeedbackInput(e) { this.setData({ feedbackComment: e.detail.value }) },
  submitFeedback() {
    try {
      const { currentFeedbackOrderId, feedbackRating, feedbackComment } = this.data
      if (!feedbackRating || feedbackRating === 0) { this.showToast('请选择评分'); return }
      const order = app.globalData.orders.find(o => Number(o.id) === Number(currentFeedbackOrderId))
      if (!order) return

      // 保存评价
      const now = new Date()
      order.feedback = {
        rating: feedbackRating,
        comment: feedbackComment,
        submittedAt: `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')} ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`
      }

      // 为订单中每道菜更新制作统计
      const masteredDishes = []
      order.items.forEach(item => {
        const recipe = app.globalData.recipes.find(r => r.id === item.recipeId)
        if (!recipe) return

        // 评分 >= 3：完成次数 +1
        if (feedbackRating >= 3) {
          recipe.completedCount = (recipe.completedCount || 0) + 1
        }
        // 评分 = 5：超级好评 +1
        if (feedbackRating === 5) {
          recipe.superbCount = (recipe.superbCount || 0) + 1
        }
        // 3次5星自动标记为拿手菜
        if ((recipe.superbCount || 0) >= 3) {
          recipe.isMastered = true
          masteredDishes.push(recipe.name)
        }
      })

      app.saveOrders()
      app.saveRecipes()
      this.loadOrderHistory()
      this.setData({ showFeedbackModal: false })

      if (masteredDishes.length > 0) {
        this.showToast(`🎉 ${masteredDishes.join('、')} 成为拿手菜！`)
      } else {
        this.showToast('评价成功')
      }
    } catch (err) {
      console.error('submitFeedback error:', err)
    }
  },

  showToast(msg) {
    this.setData({ toastVisible: true, toastMsg: msg })
    setTimeout(() => this.setData({ toastVisible: false }), 2500)
  }
})
