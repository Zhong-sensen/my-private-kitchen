/**
 * 图片批量上传到云存储 — 在微信开发者工具控制台运行
 *
 * ⚠️ 使用方法：
 * 1. 在微信开发者工具中，点击工具栏「云开发」
 * 2. 切换到「控制台」标签页
 * 3. 复制下方代码粘贴到控制台
 * 4. 按 Enter 执行
 *
 * 前提：需要先运行「开始迁移」上传菜谱数据
 */

;(async function() {
  console.log('  开始批量上传图片到云存储...')

  const db = wx.cloud.database()
  const _ = db.command

  // 从数据库获取所有菜谱
  let allRecipes = []
  let offset = 0
  while (true) {
    const res = await db.collection('recipe').skip(offset).limit(100).get()
    allRecipes = allRecipes.concat(res.data)
    if (res.data.length < 100) break
    offset += 100
  }

  console.log(`  共 ${allRecipes.length} 道菜谱`)

  // 筛选没有云图片的菜谱
  const needsUpload = allRecipes.filter(r => !r.cloudImage)
  console.log(`  需要上传图片: ${needsUpload.length} 道`)

  if (needsUpload.length === 0) {
    console.log('✅ 所有菜谱都已有云图片')
    return
  }

  // ⚠️ 注意：此脚本无法直接读取项目目录中的本地文件
  // 图片需要通过以下方式之一上传：
  //
  // 方式1：在云开发控制台「存储」页面手动上传
  //   - 点击「上传文件」
  //   - 选择 images/ 目录下的图片
  //   - 上传路径设为 recipe-images/
  //
  // 方式2：如果图片已在其他URL上，可以修改菜谱的 image 字段为URL
  //
  // 方式3：使用以下代码逐个上传（需要先用 wx.chooseMedia 选择图片）

  console.log('\n  图片上传方式说明：')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log('方式1（推荐）：')
  console.log('  在云开发控制台 → 存储 → 上传文件')
  console.log('  批量选择 images/ 目录下的图片')
  console.log('')
  console.log('方式2：')
  console.log('  在控制台逐个上传：')
  console.log('  wx.chooseMedia({ count: 1, mediaType: ["image"] })')
  console.log('  .then(res => wx.cloud.uploadFile({')
  console.log('    filePath: res.tempFiles[0].tempFilePath,')
  console.log('    cloudPath: "recipe-images/菜品名.png"')
  console.log('  }))')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━')

  // 如果图片已上传到云存储，运行此函数来更新数据库
  async function updateCloudImages() {
    console.log('\n  正在扫描云存储中的图片...')

    // 从云存储获取 recipe-images 目录下的文件
    const files = await wx.cloud.getTempFileURL({
      fileList: allRecipes
        .filter(r => r.cloudImage)
        .map(r => r.cloudImage)
    })

    console.log(` 已有云图片的菜谱: ${files.fileList.length}道`)
  }

  // 检查已有的云图片
  const withImage = allRecipes.filter(r => r.cloudImage)
  console.log(`\n  已有云图片: ${withImage.length}道`)
  console.log(`  待上传: ${needsUpload.length}道`)

})()
