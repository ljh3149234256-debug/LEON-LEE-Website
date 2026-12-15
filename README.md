# LEON LEE Website — leonlee.life

报纸风格个人主页：自我介绍 + 项目展示 + 书籍与联系方式。

## 文件
- `index.html` — 主页（报纸长滚动：自我介绍 → 约100个项目 → 书与联系）
- `global-pharma-companies.html` — 全球20大制药公司全英文对比页

## 部署（Vercel）
1. 把本文件夹所有文件上传到 GitHub 仓库根目录
2. vercel.com 用 GitHub 登录 → Add New Project → Import 本仓库
3. Framework Preset 选 Other，直接 Deploy
4. 部署后在 Vercel 项目 Settings → Domains 添加 leonlee.life，按提示改 DNS

## 每日电讯（api/news.js）
- `api/news.js` 是 Vercel Serverless Function，服务端抓取 STAT News（生物科技）、Endpoints News、BioPharma Dive、FDA 新闻稿、GEN 的公开 RSS，返回最新 8 条生物医药新闻 JSON，CDN 缓存 1 小时。
- 主页打开时自动 fetch `/api/news` 渲染电讯条；失败回退静态快照。免费版可用，无需 cron。
- 上传 GitHub 时必须保留 `api/` 文件夹结构（api/news.js 在仓库根目录的 api 文件夹内）。
