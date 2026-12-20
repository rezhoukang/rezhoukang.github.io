# 郑航的博客

一个极简的静态 Markdown 博客：

- Markdown 写作
- 只有一套站点配置（`site.config.mjs`）
- 纯 CSS，无前端框架
- 无后端、无数据库
- 推送后自动部署到 GitHub Pages

## 目录结构

```text
content/
  about.md                         关于页
  posts/
    <分类路径>/<文件名>.md         文章，目录即分类/路由
site.config.mjs                    站点名称、简介、头像、域名
scripts/build.mjs                  Markdown → HTML 构建脚本
src/style.css                      全部样式
public/                            头像、favicon、静态资源
.github/workflows/deploy.yml       GitHub Pages 部署
```

## 写文章

在 `content/posts/` 下按分类建目录，例如：

```text
content/posts/技术/前端/example.md
```

会生成：

```text
/posts/技术/前端/example/
```

文件名就是文章 slug，建议使用英文、数字和短横线。分类名称会直接出现在路径里。

文章只需要 frontmatter：

```yaml
---
title: 文章标题
date: 2026-12-20
description: 一句话简介
draft: false
---
```

- `title` 和 `date`（`YYYY-MM-DD`）必填
- `draft: true` 的文章不会生成到站点里，但仍会留在公开仓库中
- 分类页、归档页、首页文章列表和分类树都会自动生成

图片放在 `public/images/`，文章里用 `/images/文件名.png` 引用。

## 本地构建

需要 Node.js 20 或更高版本：

```bash
npm install
npm run build
```

构建结果在 `dist/`。可以进入 `dist/` 后启动任意静态文件服务器预览，例如：

```bash
npx serve dist
```

## 部署

推送到 `main` 分支会触发 `.github/workflows/deploy.yml`，自动执行：

1. `npm ci`
2. `npm run build`
3. 上传 `dist/` 并部署到 GitHub Pages

首次部署时，仓库的 **Settings → Pages → Build and deployment → Source** 需要选择 **GitHub Actions**。

站点假设部署在域名根路径（当前是 `https://rezhoukang.github.io/`）。
