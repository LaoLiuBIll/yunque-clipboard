# 云雀剪贴

> 轻盈极速，秒存秒调，轻快不占内存

跨平台剪贴板管理工具，基于 Electron + React + SQLite 构建。

## 功能特性

- **自动记录** — 实时监听剪贴板，自动保存文本和图片
- **快捷呼出** — 可配置全局快捷键（默认 Win+V / Cmd+V）
- **智能搜索** — 快速检索历史剪贴内容
- **收藏置顶** — 重要内容一键收藏或置顶
- **标签分类** — 自定义标签，灵活归类管理
- **记录上限** — 可配置最大保存条数（默认 30 条），自动清理旧记录
- **深色模式** — 支持浅色 / 深色 / 跟随系统
- **开机自启** — 静默运行，系统托盘常驻
- **轻量高效** — SQLite 本地存储，零网络依赖

## 截图

<!-- 添加应用截图 -->

## 安装

### 下载

前往 [Releases](../../releases) 页面下载对应平台安装包：

| 平台 | 文件 |
|---|---|
| Windows 安装版 | `云雀剪贴 Setup x.x.x.exe` |
| Windows 便携版 | `yunque-clipboard-x.x.x-win-x64-portable.exe` |
| macOS (Intel) | `yunque-clipboard-x.x.x-mac-x64.dmg` |
| macOS (Apple Silicon) | `yunque-clipboard-x.x.x-mac-arm64.dmg` |

### 从源码构建

```bash
# 克隆项目
git clone https://github.com/你的用户名/yunque-clipboard.git
cd yunque-clipboard

# 安装依赖
npm install

# 开发模式
npm run dev

# 构建 Windows
npm run pack:win

# 构建 macOS（需在 macOS 上运行）
npm run pack:mac
```

## 技术栈

- **Electron 30** — 跨平台桌面框架
- **React 18** — UI 框架
- **Zustand** — 轻量状态管理
- **sql.js** — 纯 JS 的 SQLite 实现
- **TailwindCSS** — 原子化 CSS
- **Lucide Icons** — 图标库
- **esbuild + Vite** — 极速构建

## 快捷键

| 功能 | Windows | macOS |
|---|---|---|
| 显示/隐藏窗口 | `Win + V` | `⌘ + V` |

可在设置页面自定义快捷键。

## 许可

MIT
