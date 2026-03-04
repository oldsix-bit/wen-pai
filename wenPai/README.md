# 问牌 — 私域塔罗占卜工作室

## 一键部署到 Vercel（5分钟）

### 第一步：上传到 GitHub
1. 打开 https://github.com/new 新建仓库，名字写 `wen-pai`，选 Private，点 Create
2. 把整个 `wenPai` 文件夹拖入仓库页面上传

### 第二步：部署到 Vercel
1. 打开 https://vercel.com，用 GitHub 账号登录
2. 点 "Add New Project" → 选 `wen-pai` 仓库
3. Framework Preset 选 **Vite**
4. 点 "Deploy"（第一次不填环境变量也能部署，只是 AI 解牌功能暂时不可用）

### 第三步：添加 AI API Key（让 AI 解牌生效）
1. 部署成功后，进入项目 Settings → Environment Variables
2. 添加一条：
   - Name: `ANTHROPIC_API_KEY`
   - Value: 你的 Anthropic API Key（从 https://console.anthropic.com 获取）
3. 点 Save，然后回到 Deployments 页面点 "Redeploy"

完成！你会得到一个 `xxx.vercel.app` 的公开链接，可以直接分享给朋友测试。

## 管理员入口
访问 `你的域名/#/admin` 或在首页点击底部「管理员入口」

## 接入真实数据库（可选）
目前使用内存模拟数据，刷新页面数据会清空。
接入 Supabase 只需把 `src/App.jsx` 顶部两行替换为真实的项目地址和 Key：
```
const SUPABASE_URL = "https://你的项目.supabase.co"
const SUPABASE_ANON_KEY = "你的 anon key"
```
并将 `useMock()` 改为 `return false`
