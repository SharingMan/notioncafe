# NotionCal - Notion Calendar Sync

将 Notion 日历同步到 Apple Calendar、Google Calendar 和 Outlook。

## 功能特性

- 🔐 **Notion OAuth 登录** - 安全的授权流程
- 📅 **自动发现日历数据库** - 自动识别包含日期属性的数据库
- 🔄 **iCalendar (.ics) 生成** - 标准格式，兼容所有日历应用
- 🚀 **实时同步** - Webhook 支持，Notion 变动自动同步
- 🔒 **安全可靠** - Token 加密存储，ICS 链接可随时重置

## 快速开始

### 1. 创建 Notion Integration

1. 访问 [Notion Integrations](https://www.notion.so/my-integrations)
2. 点击 "New integration"
3. 填写名称（如 "NotionCal"）
4. 选择关联的工作区
5. 复制 **Client ID** 和 **Client Secret**
6. 在 "OAuth Domain & URIs" 中添加回调地址：
   - 开发环境: `http://localhost:3000/api/auth/callback`
   - 生产环境: `https://your-domain.com/api/auth/callback`

### 2. 配置环境变量

```bash
cp .env.example .env.local
# 编辑 .env.local 填入你的配置
```

### 3. 设置数据库

```bash
npx prisma migrate dev --name init
```

### 4. 运行开发服务器

```bash
npm run dev
```

访问 http://localhost:3000

## 部署到 Vercel

### 一键部署

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

### 手动部署

1. 推送到 GitHub
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/yourusername/notioncal.git
git push -u origin main
```

2. 在 Vercel 创建新项目，导入 GitHub 仓库

3. 配置环境变量（在 Vercel Dashboard → Settings → Environment Variables）

4. 添加数据库（Vercel Postgres）

5. 部署

## 使用方法

1. **连接 Notion** - 点击"开始使用"，授权访问
2. **选择数据库** - 从列表中选择包含日期的数据库
3. **配置字段** - 选择日期字段和标题字段
4. **复制链接** - 在管理面板复制 .ics 链接
5. **添加到日历** - 在 iPhone/Mac/Outlook 中订阅该链接

## 技术栈

- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS + shadcn/ui
- Prisma + PostgreSQL
- NextAuth.js
- Notion SDK

## 许可证

MIT
