# 项目框架说明

```
cyberpunk-rpg/
│
├── cyberpunk/                        ← 🎯 主项目目录（你打开的就是这个）
│   │
│   ├── server/                       ← 🐍 Flask 后端（Python）
│   │   ├── app.py                    ← 入口：注册路由、启动服务
│   │   ├── config.py                 ← 读 .env 里的数据库配置
│   │   ├── models.py                 ← 数据库表定义（User + Save）
│   │   ├── auth.py                   ← 注册/登录/登出 + 认证装饰器
│   │   ├── .env                      ← 🔒 密钥（API Key、数据库密码）
│   │   ├── routes/                   ← URL 路由（接口）
│   │   │   ├── turn.py               ← POST /api/turn（游戏核心：调 AI）
│   │   │   └── saves.py              ← 存档 CRUD（需登录）
│   │   ├── services/                 ← 外部服务
│   │   │   └── deepseek.py           ← 调 DeepSeek API
│   │   ├── prompts/                  ← AI Prompt 模板
│   │   │   ├── narrative.py          ← 「写故事」的 Prompt
│   │   │   └── extraction.py         ← 「提取标记」的 Prompt
│   │   └── utils/                    ← 工具函数
│   │       ├── parser.py             ← 从 AI 输出解析 19 种标记
│   │       └── merge.py              ← 合并两次调用 + 智能兜底
│   │
│   ├── src/                          ← 🖥️ Vue 3 前端（JavaScript）
│   │   ├── main.js                   ← 入口：创建 Vue App
│   │   ├── App.vue                   ← 根组件（只放 <RouterView>）
│   │   ├── config.js                 ← 后端地址（http://localhost:3001）
│   │   ├── router/                   ← 页面路由
│   │   │   └── index.js              ← /login → / → /setup → /game
│   │   ├── stores/                   ← 📦 数据仓库（Pinia）
│   │   │   ├── authStore.js          ← 登录状态、token
│   │   │   ├── gameStore.js          ← 回合、战斗、深潜
│   │   │   ├── characterStore.js     ← 属性、HP、人性、义体、物品
│   │   │   ├── implantStore.js       ← 义体槽位管理
│   │   │   ├── chatStore.js          ← 对话历史、调后端、处理标记
│   │   │   └── worldStore.js         ← 地点、NPC、场景、词条
│   │   ├── services/                 ← 🔧 工具函数（纯逻辑）
│   │   │   ├── aiService.js          ← postTurn() 调后端
│   │   │   ├── saveService.js        ← 存档 API（getSaves/saveGame/…）
│   │   │   ├── diceService.js        ← 掷骰子（d20/d100）
│   │   │   ├── combatService.js      ← 战斗伤害计算
│   │   │   └── promptBuilder.js      ← parseDMAnnotations（前端备用）
│   │   ├── components/               ← 🧩 界面组件
│   │   │   ├── auth/                 ← 认证相关
│   │   │   │   └── LoginPage.vue     ← 登录/注册页
│   │   │   ├── home/                 ← 首页
│   │   │   │   └── HomePage.vue      ← 新游戏/继续/退出
│   │   │   ├── setup/                ← 角色创建
│   │   │   │   └── SetupWizard.vue   ← 选出身、分配属性
│   │   │   ├── game/                 ← 🎮 游戏核心（最多组件）
│   │   │   │   ├── GameBoard.vue     ← 三栏布局容器
│   │   │   │   ├── MapPanel.vue      ← 左侧像素地图
│   │   │   │   ├── StatusPanel.vue   ← 右侧状态+义体+音乐
│   │   │   │   ├── SceneView.vue     ← 当前场景名+氛围
│   │   │   │   ├── NpcBar.vue        ← 在场 NPC 栏
│   │   │   │   ├── MessageBox.vue    ← 叙事滚动区
│   │   │   │   ├── ChoicePanel.vue   ← 选项按钮
│   │   │   │   ├── InputPanel.vue    ← 文字输入框
│   │   │   │   ├── CombatPanel.vue   ← 战斗界面
│   │   │   │   ├── NetrunPanel.vue   ← 深潜（黑客）界面
│   │   │   │   ├── DiceRoller.vue    ← 骰子弹窗
│   │   │   │   ├── SaveManager.vue   ← 存档管理（5 槽位）
│   │   │   │   ├── MenuOverlay.vue   ← 菜单覆盖层（6 个子面板）
│   │   │   │   ├── MessageLog.vue    ← 浮动历史消息
│   │   │   │   ├── BadEndScreen.vue  ← Bad End 画面
│   │   │   │   ├── HumanGlitch.vue   ← 人性不稳特效
│   │   │   │   └── ImplantReplaceModal.vue ← 义体替换弹窗
│   │   │   └── ui/                   ← 通用 UI 小零件
│   │   │       ├── MusicPlayer.vue   ← 音乐播放器
│   │   │       ├── Modal.vue         ← 弹窗壳
│   │   │       ├── HumanityBar.vue   ← 人性进度条
│   │   │       └── StatRow.vue       ← 属性行
│   │   └── styles/                   ← 🎨 样式
│   │       ├── variables.scss        ← 赛博朋克色板+字体
│   │       └── global.scss           ← 全局样式+滚动条
│   │
│   ├── public/                       ← 📁 静态文件（浏览器直接访问）
│   │   ├── music/                    ← 11 首 mp3
│   │   └── favicon.svg               ← 网页图标
│   │
│   ├── package.json                  ← Node 依赖 + 启动脚本
│   ├── requirements.txt              ← Python 依赖
│   ├── .env.example                  ← 配置模板（复制改 .env）
│   ├── .gitignore                    ← 不上传 Git 的文件
│   ├── SETUP.md                      ← 新机安装指南
│   └── vite.config.js                ← Vite 配置（@ 别名）
│
├── tutorial/                         ← 📚 教程（6 篇）
├── DESIGN.md                         ← 游戏设计文档
├── RULEBOOK.md                       ← 规则速查
├── MAIN_STORY.md                     ← 主线剧情 + NPC 档案
├── ARCHITECTURE.md                   ← 架构设计决策
├── CHANGELOG.md                      ← 版本记录
├── RELEASE_v0.6.0.md                 ← 当前版本报告
└── v0.*.md                           ← 各版本方案文档
```

---

## 一图流：哪个文件夹干什么

```
server/     = 后端（API + AI + 数据库）    → Python
src/        = 前端（页面 + 逻辑 + 样式）    → Vue/JS
public/     = 静态资源（音乐/图片）         → 浏览器直读
tutorial/   = 教程                          → 给人看的
根目录 .md  = 设计/规则/剧情/版本记录       → 项目文档
```

## 新手常问

**Q: 想改页面长什么样？** → `src/components/` 找对应 `.vue` 文件
**Q: 想改数据怎么存的？** → `src/stores/` 找对应 Store
**Q: 想改 AI 的行为？** → `server/prompts/` 改 Prompt
**Q: 想加新 API？** → `server/routes/` 加路由
**Q: 想加数据库字段？** → `server/models.py` 加 Column
