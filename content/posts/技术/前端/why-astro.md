---
title: 这个博客是怎么搭的
date: 2026-12-19
description: 把博客收回到最朴素的方式：Markdown、一个构建脚本和一份 CSS。
draft: false
---

## 设计原则

这个站点尽量不引入框架：

- 不依赖后端、数据库或前端框架；
- 文章全部是 Markdown 文件；
- 样式只写原生 CSS，不引入 UI 组件库；
- 页面在构建时一次生成，浏览器只加载静态 HTML 和 CSS。

## 目录即路由

文章目录是：

```text
content/posts/<分类路径>/<文件名>.md
```

文件夹就是分类，文件名就是文章地址。例如：

```text
content/posts/技术/前端/example.md
```

会生成：

```text
/posts/技术/前端/example/
```

每篇文章只需要几个 frontmatter 字段：`title`、`date`、`description` 和 `draft`。

## 构建

构建脚本只有一个入口：

```bash
npm run build
```

它会读取 Markdown，生成首页、文章页、分类页、归档页、关于页和 404 页面，输出到 `dist/`。

## 样式与部署

页面样式在 `src/style.css`，使用系统字体和简单的浅色/深色配色。推送到 `main` 分支后，GitHub Actions 会运行构建并把 `dist/` 部署到 GitHub Pages。
