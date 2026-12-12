# Cyberpunk RPG

一个以《赛博朋克》为背景的 AI 文字 RPG 游戏：Vue 3 前端 + Flask 后端 + DeepSeek 大模型驱动剧情。

## 技术栈

- **前端**：Vue 3 + Vite + Pinia + Vue Router（`cyberpunk/src`）
- **后端**：Python Flask + SQLAlchemy + MySQL（`cyberpunk/server`）
- **AI**：DeepSeek API，两次调用（叙事生成 + 标记提取），19 种剧情标记驱动游戏状态

## 目录结构

| 路径 | 说明 |
| --- | --- |
| `cyberpunk/` | 主项目（前端 `src/`、后端 `server/`） |
| `tutorial/` | 完整开发教程，从零搭建该项目 |
| `ppt/` | 项目展示用幻灯片素材 |
| `ARCHITECTURE.md` / `DESIGN.md` / `RULEBOOK.md` | 架构、设计、规则文档 |
| `MAIN_STORY.md` | 主线剧情 |
| `CHANGELOG*.md` / `RELEASE_*.md` / `v*-plan.md` | 版本历史与迭代计划 |
| `PROJECT_STRUCTURE.md` | 逐文件的项目结构说明 |

## 快速开始

```bash
# 1. 后端
cd cyberpunk/server
pip install -r ../requirements.txt
cp ../.env.example .env      # 填入自己的 DEEPSEEK_KEY 与数据库配置
python app.py                # http://localhost:3001

# 2. 前端
cd cyberpunk
npm install
npm run dev                  # http://localhost:5173
```

数据库使用 MySQL，需先创建 `cyberpunk` 库（表结构由 SQLAlchemy 自动创建）。

## 关于本仓库

- `.env`、数据库密码、API Key 等隐私配置**不在仓库中**，请参考 `cyberpunk/.env.example` 自行创建。
- 游戏内背景音乐为第三方版权曲目，**未随仓库分发**；运行时如需音乐，请将 mp3 放入 `cyberpunk/public/music/`。
