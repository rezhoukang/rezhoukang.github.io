# 郑航的博客

基于 [Astro](https://astro.build) 和 Fuwari 主题搭建的个人博客。

- 网站：https://rezhoukang.github.io/
- 仓库：https://github.com/rezhoukang/rezhoukang.github.io

## 本地开发

```bash
pnpm install
pnpm dev
```

常用命令：

| 命令 | 作用 |
| --- | --- |
| `pnpm dev` | 启动本地开发服务器 |
| `pnpm build` | 构建静态网站到 `dist/` |
| `pnpm preview` | 预览构建结果 |
| `pnpm check` | 检查 Astro 和 TypeScript 错误 |
| `pnpm new-post <filename>` | 新建文章 |

## 写文章

文章放在 `src/content/posts/`，使用 Markdown 编写，示例 frontmatter：

```yaml
---
title: 文章标题
published: 2026-12-20
description: 文章摘要
tags: [随笔]
category: 技术/前端
draft: false
---
```

分类、标签、标题、头像等站点配置在 `src/config.ts`。分类树在 `src/data/categories.ts` 中维护。

## 部署

推送到 `main` 分支后，GitHub Actions 会自动构建并部署到 GitHub Pages。
