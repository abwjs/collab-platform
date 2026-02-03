# Collab Platform - 企业级协同文档平台

一个基于现代技术栈构建的实时协同文档编辑平台，支持多人同时编辑、实时同步和丰富的文本编辑功能。

## 🚀 项目概述

Collab Platform 是一个功能完备的协同文档编辑系统，提供以下核心特性：

- ✅ 实时多人协同编辑
- ✅ 丰富的文本格式化功能（字体、颜色、对齐方式等）
- ✅ 支持图片、链接和列表等富文本元素
- ✅ 实时用户光标显示和状态同步
- ✅ 响应式设计，适配各种设备
- ✅ 基于WebSocket的高效数据同步

## 🛠️ 技术栈

### 前端
- **框架**: React 19
- **构建工具**: Vite
- **类型系统**: TypeScript
- **编辑器**: Tiptap (基于ProseMirror)
- **状态管理**: Zustand
- **协同编辑**: Y.js + y-websocket
- **UI组件**: Lucide React (图标)

### 后端
- **运行环境**: Node.js
- **Web框架**: Express
- **WebSocket**: y-websocket
- **数据存储**: LevelDB
- **认证**: JSON Web Token (JWT)

### 开发工具
- **Monorepo管理**: Turborepo
- **代码质量**: ESLint + Prettier
- **测试**: Testing Library

## 📁 项目结构

```
collab-platform/
├── apps/
│   ├── server/          # WebSocket服务器
│   │   ├── src/
│   │   │   └── index.ts # 服务器入口
│   │   └── package.json
│   └── web/             # 前端应用
│       ├── src/
│       │   ├── components/
│       │   │   └── editor/   # 编辑器组件
│       │   │       └── CollaborativeEditor.tsx
│       │   ├── pages/
│       │   ├── App.tsx
│       │   └── main.tsx
│       └── package.json
├── packages/
│   ├── shared/          # 共享代码
│   ├── eslint-config/   # ESLint配置
│   ├── typescript-config/ # TypeScript配置
│   └── ui/              # 共享UI组件
├── package.json         # 根项目配置
└── turbo.json           # Turborepo配置
```

## 📦 快速开始

### 前置条件

- Node.js >= 18.0.0
- pnpm >= 9.0.0

### 安装依赖

```bash
# 安装所有依赖
pnpm install
```

### 启动开发服务器

```bash
# 同时启动前端和后端
pnpm dev

# 或分别启动
# 启动服务器
pnpm --filter server dev

# 启动前端
pnpm --filter web dev
```

### 访问应用

- 前端应用: http://localhost:5173
- WebSocket服务器: ws://localhost:3003

## 🔧 开发指南

### 构建项目

```bash
# 构建所有应用和包
pnpm build

# 仅构建特定应用
pnpm --filter server build
pnpm --filter web build
```

### 代码质量

```bash
# 检查代码格式
pnpm format

# 运行ESLint检查
pnpm lint

# 运行TypeScript类型检查
pnpm check-types
```

### 测试

```bash
# 运行所有测试
pnpm test
```

## 🚀 部署指南

### 生产环境构建

```bash
pnpm build
```

### 启动生产服务器

```bash
# 启动服务器
cd apps/server
pnpm start

# 启动前端（使用静态服务器）
cd apps/web
pnpm preview
```

### Docker部署

服务器应用包含Docker配置文件，可以通过以下命令部署：

```bash
cd apps/server
docker-compose up -d
```

## 📝 贡献指南

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开 Pull Request

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情

## 🤝 联系我们

如有问题或建议，请通过以下方式联系我们：

- 项目仓库: [GitHub Repository](https://github.com/yourusername/collab-platform)
- 问题反馈: [GitHub Issues](https://github.com/yourusername/collab-platform/issues)

## 📚 相关资源

- [Tiptap Documentation](https://tiptap.dev/)
- [Y.js Documentation](https://docs.yjs.dev/)
- [Turborepo Documentation](https://turbo.build/repo/docs)
- [Vite Documentation](https://vitejs.dev/guide/)

---

**Built with ❤️ using modern web technologies**