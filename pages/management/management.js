// pages/management/management.js
const app = getApp()

Page({
  data: {
    searchText: '',
    filteredRecipes: [],
    // 表单
    editingId: null,
    formData: {
      name: '',
      category: '',
      difficulty: '',
      time: '',
      price: '',
      ingredients: [''],
      seasoning: [''],
      steps: ['']
    },
    categoryIndex: 0,
    difficultyIndex: 0,
    categoryNames: ['选择分类', '🍳 炒菜', '🍖 炖菜', '🔥 烤类', '🥗 凉拌', '🥘 卤菜', '🍲 砂锅菜', '🍜 汤', '🥘 烫菜', '🧋 饮品', '🌅 早餐', '🍟 炸品', '🥟 蒸菜', '🍚 主食', '🍲 煮锅', '🧂 配料'],
    categoryValues: ['', '炒菜', '炖菜', '烤类', '凉拌', '卤菜', '砂锅菜', '汤', '烫菜', '饮品', '早餐', '炸品', '蒸菜', '主食', '煮锅', '配料'],
    difficultyNames: ['选择难度', '⭐ 简单', '⭐⭐ 中等', '⭐⭐⭐ 困难'],
    difficultyValues: ['', '简单', '中等', '困难'],
    // Toast
    toastVisible: false,
    toastMsg: ''
  },

  onLoad() {
    app.onCloudDataReady(() => {
      this.loadRecipes()
    })
  },

  onShow() {
    // 只在有搜索文本时加载结果，否则显示空列表
  },

  // 搜索菜谱
  loadRecipes() {
    const recipes = app.globalData.recipes || []
    const searchText = this.data.searchText
    if (!searchText) {
      this.setData({ filteredRecipes: [] })
      return
    }
    const q = searchText.toLowerCase()
    const filtered = recipes.filter(r =>
      (r.name && r.name.toLowerCase().includes(q)) ||
      (r.category && r.category.includes(q))
    ).map(recipe => ({
      ...recipe,
      displayImage: this.getImageUrl(recipe)
    }))
    this.setData({ filteredRecipes: filtered })
  },

  // 获取菜谱图片URL
  getImageUrl(recipe) {
    if (!recipe) return ''
    if (recipe._tempImageUrl) return recipe._tempImageUrl
    if (recipe.cloudImage && recipe.cloudImage.startsWith('http')) return recipe.cloudImage
    if (recipe.image && recipe.image.startsWith('http') && !recipe.image.includes('placeholder')) return recipe.image
    return ''
  },

  // 搜索
  onSearchInput(e) {
    this.setData({ searchText: e.detail.value })
    if (this._searchTimer) clearTimeout(this._searchTimer)
    this._searchTimer = setTimeout(() => this.loadRecipes(), 300)
  },

  // 表单输入
  onInputName(e) { this.setData({ 'formData.name': e.detail.value }) },
  onInputTime(e) { this.setData({ 'formData.time': e.detail.value }) },
  onInputPrice(e) { this.setData({ 'formData.price': e.detail.value }) },

  onPickCategory(e) {
    const idx = parseInt(e.detail.value)
    this.setData({
      categoryIndex: idx,
      'formData.category': this.data.categoryValues[idx]
    })
  },

  onPickDifficulty(e) {
    const idx = parseInt(e.detail.value)
    this.setData({
      difficultyIndex: idx,
      'formData.difficulty': this.data.difficultyValues[idx]
    })
  },

  // 食材操作
  onInputIngredient(e) {
    const idx = e.currentTarget.dataset.index
    const ingredients = this.data.formData.ingredients.slice()
    ingredients[idx] = e.detail.value
    this.setData({ 'formData.ingredients': ingredients })
  },
  addIngredient() {
    const ingredients = this.data.formData.ingredients.concat([''])
    this.setData({ 'formData.ingredients': ingredients })
  },
  removeIngredient(e) {
    const idx = e.currentTarget.dataset.index
    const ingredients = this.data.formData.ingredients.slice()
    if (ingredients.length > 1) {
      ingredients.splice(idx, 1)
      this.setData({ 'formData.ingredients': ingredients })
    }
  },

  // 调料操作
  onInputSeasoning(e) {
    const idx = e.currentTarget.dataset.index
    const seasoning = this.data.formData.seasoning.slice()
    seasoning[idx] = e.detail.value
    this.setData({ 'formData.seasoning': seasoning })
  },
  addSeasoning() {
    const seasoning = this.data.formData.seasoning.concat([''])
    this.setData({ 'formData.seasoning': seasoning })
  },
  removeSeasoning(e) {
    const idx = e.currentTarget.dataset.index
    const seasoning = this.data.formData.seasoning.slice()
    if (seasoning.length > 1) {
      seasoning.splice(idx, 1)
      this.setData({ 'formData.seasoning': seasoning })
    }
  },

  // 步骤操作
  onInputStep(e) {
    const idx = e.currentTarget.dataset.index
    const steps = this.data.formData.steps.slice()
    steps[idx] = e.detail.value
    this.setData({ 'formData.steps': steps })
  },
  addStep() {
    const steps = this.data.formData.steps.concat([''])
    this.setData({ 'formData.steps': steps })
  },
  removeStep(e) {
    const idx = e.currentTarget.dataset.index
    const steps = this.data.formData.steps.slice()
    if (steps.length > 1) {
      steps.splice(idx, 1)
      this.setData({ 'formData.steps': steps })
    }
  },

  // 编辑菜谱
  editRecipe(e) {
    const id = e.currentTarget.dataset.id
    const recipes = app.globalData.recipes
    const recipe = recipes.find(r => r.id === id)
    if (!recipe) return

    const catIdx = this.data.categoryValues.indexOf(recipe.category)
    const diffIdx = this.data.difficultyValues.indexOf(recipe.difficulty)

    this.setData({
      editingId: id,
      formData: {
        name: recipe.name,
        category: recipe.category,
        difficulty: recipe.difficulty,
        time: recipe.time,
        price: String(recipe.price || ''),
        ingredients: (recipe.ingredients || ['']).slice(),
        seasoning: (recipe.seasoning || ['']).slice(),
        steps: (recipe.steps || ['']).slice()
      },
      categoryIndex: catIdx >= 0 ? catIdx : 0,
      difficultyIndex: diffIdx >= 0 ? diffIdx : 0
    })

    // 滚动到表单
    wx.pageScrollTo({ selector: '.form-section', duration: 300 })
  },

  // 删除菜谱
  deleteRecipe(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这道菜谱吗？',
      success: (res) => {
        if (res.confirm) {
          const recipes = app.globalData.recipes
          const idx = recipes.findIndex(r => r.id === id)
          if (idx >= 0) {
            recipes.splice(idx, 1)
            app.saveRecipes()
            this.loadRecipes()
            this.showToast('已删除')
            // 如果正在编辑这条，重置表单
            if (this.data.editingId === id) {
              this.resetForm()
            }
          }
        }
      }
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
    }
  },

  // 保存菜谱
  saveRecipe() {
    const { formData, editingId } = this.data

    // 验证
    if (!formData.name.trim()) {
      this.showToast('请输入菜名')
      return
    }
    if (!formData.category) {
      this.showToast('请选择分类')
      return
    }
    if (!formData.difficulty) {
      this.showToast('请选择难度')
      return
    }
    if (!formData.time.trim()) {
      this.showToast('请输入预估时间')
      return
    }

    // 清理数据
    const ingredients = formData.ingredients.filter(s => s.trim())
    const seasoning = formData.seasoning.filter(s => s.trim())
    const steps = formData.steps.filter(s => s.trim())

    if (ingredients.length === 0) {
      this.showToast('请至少添加一个食材')
      return
    }
    if (steps.length === 0) {
      this.showToast('请至少添加一个步骤')
      return
    }

    const recipes = app.globalData.recipes

    if (editingId) {
      // 编辑
      const recipe = recipes.find(r => r.id === editingId)
      if (recipe) {
        recipe.name = formData.name.trim()
        recipe.category = formData.category
        recipe.difficulty = formData.difficulty
        recipe.time = formData.time.trim()
        recipe.price = parseFloat(formData.price) || 25
        recipe.ingredients = ingredients
        recipe.seasoning = seasoning
        recipe.steps = steps
      }
      this.showToast('已更新')
    } else {
      // 新增
      const maxId = recipes.reduce((max, r) => Math.max(max, r.id), 0)
      const newRecipe = {
        id: maxId + 1,
        name: formData.name.trim(),
        category: formData.category,
        difficulty: formData.difficulty,
        time: formData.time.trim(),
        image: '',
        ingredients,
        seasoning,
        steps,
        cookedCount: 0,
        completedCount: 0,
        superbCount: 0,
        isMastered: false,
        favorite: false,
        price: parseFloat(formData.price) || 25
      }
      recipes.push(newRecipe)
      this.showToast('已添加')
    }

    app.saveRecipes()
    this.resetForm()
    this.loadRecipes()
  },

  // 重置表单
  resetForm() {
    this.setData({
      editingId: null,
      formData: {
        name: '',
        category: '',
        difficulty: '',
        time: '',
        price: '',
        ingredients: [''],
        seasoning: [''],
        steps: ['']
      },
      categoryIndex: 0,
      difficultyIndex: 0
    })
  },

  // Toast
  showToast(msg) {
    this.setData({ toastVisible: true, toastMsg: msg })
    setTimeout(() => {
      this.setData({ toastVisible: false })
    }, 2500)
  }
})
