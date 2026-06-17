# 🍳 我的私房菜 — 微信小程序

# My Private Kitchen — WeChat Mini Program

> 记录学做菜的成长轨迹，从厨房小白到料理达人。
> Track your journey from kitchen beginner to cooking master.

---

## 📖 项目简介 / Overview

「我的私房菜」是一个基于微信云开发的个人烹饪菜单管理系统，收录 280+ 道家常菜谱，支持分类浏览、食材搜索、点菜下单、制作记录、星级评价和拿手菜成就追踪。

A personal cooking menu management system built on WeChat Cloud Development, featuring 280+ home-style recipes with category browsing, ingredient search, ordering, cooking records, star ratings, and mastery tracking.

## ✨ 功能特性 / Features

### 📋 菜谱浏览 / Recipe Browsing
- 15 个菜品分类（炒菜、炖菜、烤类、凉拌、卤菜、砂锅、汤品、烫菜、饮品、早餐、炸品、蒸菜、主食、煮锅、配料）
- 实时搜索（支持菜名和食材关键字）
- 菜谱详情：食材清单、调料清单、制作步骤

### 🛒 点菜系统 / Ordering System
- 购物车添加、数量调整、删除
- 下单确认流程
- 今日菜单聚合展示
- 订单状态管理（待完成/已完成）

### ⭐ 评价与成就 / Ratings & Achievements
- 1-5 星评分 + 文字评价
- 评分 ≥ 3 星：完成次数 +1
- 评分 = 5 星：超级好评 +1
- 累计 3 次 5 星自动标记「拿手菜 🏅」

### ❤️ 收藏管理 / Favorites
- 一键收藏/取消收藏
- 收藏分类快速筛选

### 📊 菜谱管理 / Recipe Management
- 新增菜谱（菜名、分类、难度、时间、价格、食材、调料、步骤）
- 编辑已有菜谱
- 删除菜谱

## 🏗️ 技术架构 / Tech Stack

| 层级 | 技术 |
|------|------|
| 前端 | 微信小程序原生开发（WXML + WXSS + JS） |
| 后端 | 微信云开发（CloudBase） |
| 数据库 | 云开发数据库（recipe 集合） |
| 存储 | 云存储（菜品图片） |
| 云函数 | loadAllRecipes、linkImages |

## 📁 项目结构 / Project Structure

```
miniprogram/
├── app.js                          # 小程序入口，全局数据管理
├── app.json                        # 全局配置（页面路由、TabBar）
├── app.wxss                        # 全局样式（暖色调主题）
├── sitemap.json                    # 站点地图
├── project.config.json             # 项目配置
│
├── pages/
│   ├── order/                      # 🍽️ 点菜页（首页）
│   │   ├── order.wxml              #   分类标签 + 菜品网格 + 购物车
│   │   ├── order.wxss
│   │   ├── order.js
│   │   └── order.json
│   ├── recipe-book/                # 📖 菜谱书页
│   │   ├── recipe-book.wxml        #   今日菜单 + 搜索 + 点单记录
│   │   ├── recipe-book.wxss
│   │   ├── recipe-book.js
│   │   └── recipe-book.json
│   ├── recipe-detail/              # 📝 菜谱详情页
│   │   ├── recipe-detail.wxml      #   食材/调料/步骤/评价
│   │   ├── recipe-detail.wxss
│   │   ├── recipe-detail.js
│   │   └── recipe-detail.json
│   ├── management/                 # ⚙️ 管理页
│   │   ├── management.wxml         #   搜索 + 菜谱CRUD表单
│   │   ├── management.wxss
│   │   ├── management.js
│   │   └── management.json
│   └── migration/                  # 📦 数据迁移工具（已禁用）
│       └── ...
│
├── cloud-functions/                # ☁️ 云函数
│   ├── loadAllRecipes/             #   加载全部菜谱数据
│   └── linkImages/                 #   关联图片到菜谱
│
├── data/
│   ├── all-recipes.js              # 📚 282 道菜谱数据（从 Markdown 解析）
│   └── default-recipes.js          #   15 道默认菜谱（备用）
│
├── images/                         # 🖼️ TabBar 图标 + 头像
│   ├── app-avatar.png
│   └── tab-*.png
│
├── scripts/                        # 🔧 开发工具脚本
│   ├── generate-icons.js           #   生成 TabBar 图标
│   ├── generate-avatar.js          #   生成小程序头像
│   ├── generate-data.js            #   生成菜谱数据
│   └── parse-original-recipes.js   #   从 Markdown 解析菜谱
│
└── utils/
    └── image.js                    # 图片工具函数
```

## 🚀 快速开始 / Quick Start

### 前置条件 / Prerequisites
- [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
- 微信小程序账号（[mp.weixin.qq.com](https://mp.weixin.qq.com)）

### 本地开发 / Local Development

1. **克隆仓库**
   ```bash
   git clone <your-repo-url>
   cd miniprogram
   ```

2. **导入项目**
   - 打开微信开发者工具
   - 「导入项目」→ 选择 `miniprogram/` 目录
   - 填入你的 AppID（或使用测试号）

3. **部署云函数**
   - 右键 `cloud-functions/loadAllRecipes` → 当前环境 → `你的环境ID`
   - 右键 `loadAllRecipes/index.js` → 「上传并部署：云端安装依赖」
   - 同样部署 `linkImages` 云函数

4. **初始化数据**
   - 在 `app.json` 中临时将 `pages/migration/migration` 放到 pages 数组第一位
   - 重新编译，进入迁移页
   - 点击「开始迁移」上传菜谱数据
   - 点击「关联图片到菜谱」匹配图片
   - 完成后恢复 `app.json` 中的页面顺序

5. **编译运行**
   - 点击工具栏「编译」即可预览

### 云开发环境配置 / Cloud Setup

1. 在微信开发者工具中点击「云开发」
2. 开通云开发环境
3. 在数据库中创建集合：`recipe`
4. 设置数据权限：「所有用户可读」
5. 在存储中设置权限：「所有用户可读」

## 📊 数据说明 / Data

- 菜谱数据来源于 [CookLikeHOC](https://github.com/Gar-b-age/CookLikeHOC) 开源项目
- 通过 `scripts/parse-original-recipes.js` 从 Markdown 文件解析生成
- 共 282 道菜谱，覆盖 14 个分类
- 菜品图片存储在微信云存储中

## 📱 页面说明 / Pages

### 点菜页（首页）
分类标签横向滚动，双列网格展示菜品卡片。支持收藏、加购、查看详情。

### 菜谱书页
今日菜单 → 搜索菜谱 → 点单记录（按日期分组，可展开/收起，支持标记完成、评价、删除）。

### 菜谱详情页
展示菜品图片、标签（分类/难度/时间/价格）、食材、调料、制作步骤、历史评价。底部操作栏支持收藏和加购。

### 管理页
搜索菜谱 → 增删改查表单（动态添加食材/调料/步骤）。

## 🔧 开发工具脚本 / Dev Scripts

```bash
# 生成 TabBar 图标
node scripts/generate-icons.js

# 生成小程序头像
node scripts/generate-avatar.js

# 从 Markdown 重新解析菜谱数据
node scripts/parse-original-recipes.js

# 生成菜谱数据（从 recipes.json）
node scripts/generate-data.js
```

## 📋 数据迁移工具 / Migration Tool

迁移工具页面默认已禁用。如需使用：

1. 在 `app.json` 中将 `pages/migration/migration` 加回 pages 数组
2. 重新编译
3. 使用迁移页的按钮进行数据操作
4. 完成后从 pages 数组中移除

## 🎨 设计风格 / Design

- 主色调：珊瑚橙 `#E07A5F`
- 背景色：暖白 `#FDF8F3`
- 卡片圆角：20rpx
- 字体：系统字体（PingFang SC / Noto Sans SC）

## 📄 License

MIT License

## 🙏 致谢 / Credits

- [CookLikeHOC](https://github.com/Gar-b-age/CookLikeHOC) — 菜谱数据来源
- [微信云开发](https://cloudbase.net/) — 后端服务
