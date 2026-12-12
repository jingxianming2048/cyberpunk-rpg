# 赛博朋克文字跑团 — 新机安装指南

> 从零到跑起来，约 10 分钟。

---

## 前置条件

| 软件 | 版本要求 | 安装方式 |
|------|----------|----------|
| Node.js | ≥18 | [nodejs.org](https://nodejs.org) |
| Python | ≥3.9 | 推荐 [Anaconda](https://www.anaconda.com) 或系统安装 |
| MySQL | ≥5.7 | [mysql.com](https://dev.mysql.com/downloads/) 或 XAMPP/WAMP |
| Git | 任意 | [git-scm.com](https://git-scm.com) |

---

## 1. 克隆项目

```bash
git clone <仓库地址> cyberpunk-rpg
cd cyberpunk-rpg/cyberpunk
```

---

## 2. 安装 Node 依赖

```bash
npm install
```

---

## 3. 安装 Python 依赖

```bash
pip install -r requirements.txt
```

---

## 4. 配置环境变量

```bash
# 复制模板
copy .env.example .env    # Windows
# cp .env.example .env    # macOS/Linux

# 编辑 .env，填入你自己的值：
#   DEEPSEEK_KEY  — DeepSeek API Key（https://platform.deepseek.com）
#   DB_USER/PASS  — 你的 MySQL 用户名和密码
#   SECRET_KEY    — 随便改一串乱码
```

`.env` 文件会被 `.gitignore` 忽略，不会提交到仓库。

---

## 5. 确保 MySQL 运行

MySQL 服务需要正在运行（端口 3306）。数据库 `cyberpunk` 和表会由 Flask 首次启动时自动创建。

```bash
# 检查 MySQL 是否运行
mysql -u root -p --execute "SELECT 1"

# 如果没运行（Windows）：
net start mysql
```

---

## 6. 启动

**终端 1 — Flask 后端**：
```bash
npm run server
# → Backend running on http://localhost:3001
# → 首次启动会输出：Database cyberpunk created OK
```

**终端 2 — Vite 前端**：
```bash
npm run dev
# → Local: http://localhost:5173
```

浏览器打开 `http://localhost:5173`，注册账户，开始游戏。

---

## 常见问题

### `pip install` 报权限错误

```bash
pip install --user -r requirements.txt
```

### MySQL 连接失败

1. 确认 MySQL 服务已启动
2. 检查 `.env` 中 `DB_USER` 和 `DB_PASS` 是否正确
3. 如端口不是 3306，修改 `.env` 中 `DB_PORT`

### `npm run server` 找不到 python 或报模块缺失

确保 **Python ≥3.9** 并在 PATH 中（Flask 3.1 需要 ≥3.9）：
```bash
python --version  # 应显示 Python 3.9+
```

如果装了 Anaconda 但 PATH 里是旧版系统 Python，修改 `package.json` 中 `server` 脚本指向 Anaconda 的 python 路径：
```json
"server": "cd server && E:\work\anaconda3\python app.py"
```

然后用正确的 Python 安装依赖：
```bash
完整路径\python -m pip install -r requirements.txt
```

### 音乐不播放

`public/music/` 目录需要包含 mp3 文件。原始项目有 11 首，如果没有，播放器会静默失败（不影响游戏）。

### 前端连不上后端

默认后端端口是 3001。如果改了端口，同步修改 `src/config.js`：
```js
export const BACKEND = 'http://localhost:你的端口'
```

---

## 最小配置检查

```bash
# 跑完这些都没报错就 OK
node --version       # ≥18
python --version     # ≥3.9
mysql --version      # ≥5.7
pip list | findstr Flask   # 应有 flask 3.x
npm list vue                # 应有 vue 3.x
```
