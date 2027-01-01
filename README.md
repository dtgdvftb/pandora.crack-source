# 🌍 世界生活模拟器 · 富豪版

## 直接开玩

打开仓库根目录的 **`index.html`** 即可（单文件、离线可玩、无需安装任何东西）：

- **GitHub Pages**（推荐，手机直接点开）：开启后地址为 `https://dtgdvftb.github.io/pandora.crack-source/`
- **手机本地**：把 `index.html` 下载到手机，用浏览器打开即可

游戏进度**自动保存在当前浏览器的 localStorage**，不需要服务器和数据库；清除浏览器数据会清空存档。

## 仓库内容

| 路径 | 说明 |
|---|---|
| `index.html` | 打包好的**单文件 HTML 游戏**（全部逻辑 + 样式 + 本地存档，直接可玩） |
| `src/game/` | 原始游戏逻辑（TypeScript） |
| `src/components/` | 原始 React 界面组件 |
| `src/app/` | 原始 Next.js 页面与 API 路由（服务端存档版） |
| `src/db/`、`package.json` 等 | 原始 Next.js + PostgreSQL 工程配置 |

原始压缩包 `comprehensive-life-simulation-expansion.zip` 里是 Next.js + PostgreSQL 项目，无法直接双击打开；`index.html` 是同一套游戏逻辑和界面的**纯浏览器版本**，所有 `run(state, type, args)` 操作与 AI 指令均完整保留，仅把服务端数据库存档换成了浏览器本地存档。

## 修改与重新构建

直接编辑 `index.html` 里的脚本即可改游戏；若要改 TypeScript 源码再重新打包，可在本仓库运行 `npm install && npm run dev` 启动原始 Next.js 版（需 PostgreSQL 数据库）。
