import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { marked } from "marked";
import site from "../site.config.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT_DIR = path.join(ROOT, "content");
const POSTS_DIR = path.join(CONTENT_DIR, "posts");
const PUBLIC_DIR = path.join(ROOT, "public");
const DIST_DIR = path.join(ROOT, "dist");
const ABOUT_FILE = path.join(CONTENT_DIR, "about.md");

let categoryTree = [];

const escapeHtml = (value = "") =>
	String(value)
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");

const encodeSegments = (segments) =>
	segments.map((segment) => encodeURIComponent(segment)).join("/");

const postUrl = (segments, slug) =>
	`/posts/${encodeSegments([...segments, slug])}/`;

const categoryUrl = (segments) => `/categories/${encodeSegments(segments)}/`;

const sameSegments = (a, b) =>
	Array.isArray(a) &&
	Array.isArray(b) &&
	a.length === b.length &&
	a.every((value, index) => value === b[index]);

function parseMarkdownFile(filePath) {
	const source = fs.readFileSync(filePath, "utf8");
	const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);

	if (!match) {
		return { data: {}, body: source.trimStart() };
	}

	const data = {};
	for (const line of match[1].split(/\r?\n/)) {
		const trimmed = line.trim();
		if (!trimmed || trimmed.startsWith("#")) continue;
		const separator = trimmed.indexOf(":");
		if (separator === -1) continue;

		const key = trimmed.slice(0, separator).trim();
		let value = trimmed.slice(separator + 1).trim();
		if (
			(value.startsWith('"') && value.endsWith('"')) ||
			(value.startsWith("'") && value.endsWith("'"))
		) {
			value = value.slice(1, -1);
		}
		data[key] = value;
	}

	return { data, body: source.slice(match[0].length).trimStart() };
}

function listPostFiles(dir, segments = []) {
	if (!fs.existsSync(dir)) return [];

	const entries = fs
		.readdirSync(dir, { withFileTypes: true })
		.sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));

	const files = [];
	for (const entry of entries) {
		if (entry.name.startsWith(".")) continue;
		const fullPath = path.join(dir, entry.name);

		if (entry.isDirectory()) {
			files.push(...listPostFiles(fullPath, [...segments, entry.name]));
		} else if (entry.isFile() && entry.name.endsWith(".md")) {
			files.push({
				filePath: fullPath,
				segments,
				slug: entry.name.slice(0, -3),
			});
		}
	}

	return files;
}

function makeExcerpt(body, maxLength = 96) {
	const text = body
		.replace(/```[\s\S]*?```/g, " ")
		.replace(/`[^`]*`/g, " ")
		.replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
		.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
		.replace(/[#>*_~\-]+/g, " ")
		.replace(/\s+/g, " ")
		.trim();

	return text.length > maxLength ? `${text.slice(0, maxLength)}…` : text;
}

function loadPosts() {
	return listPostFiles(POSTS_DIR)
		.map(({ filePath, segments, slug }) => {
			const relativePath = path.relative(ROOT, filePath);
			const { data, body } = parseMarkdownFile(filePath);
			const title = typeof data.title === "string" ? data.title.trim() : "";
			const date = typeof data.date === "string" ? data.date.trim() : "";

			if (!title) {
				throw new Error(`缺少 frontmatter title: ${relativePath}`);
			}
			if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
				throw new Error(`frontmatter date 必须是 YYYY-MM-DD: ${relativePath}`);
			}

			const html = marked.parse(body);
			if (typeof html !== "string") {
				throw new Error("Markdown 渲染必须是同步的");
			}

			const draft = String(data.draft ?? "false").toLowerCase() === "true";

			return {
				title,
				date,
				description:
					typeof data.description === "string" ? data.description.trim() : "",
				draft,
				body,
				html,
				slug,
				segments,
				url: postUrl(segments, slug),
				outFile: path.join(
					DIST_DIR,
					"posts",
					...segments,
					slug,
					"index.html",
				),
			};
		})
		.filter((post) => !post.draft)
		.sort(
			(a, b) =>
				b.date.localeCompare(a.date) ||
				a.title.localeCompare(b.title, "zh-CN"),
		);
}

function buildCategoryTree(posts) {
	const roots = [];

	const add = (nodes, post, index) => {
		const name = post.segments[index];
		let node = nodes.find((item) => item.name === name);
		if (!node) {
			node = {
				name,
				segments: post.segments.slice(0, index + 1),
				children: [],
				directPosts: [],
			};
			nodes.push(node);
		}

		if (index === post.segments.length - 1) {
			node.directPosts.push(post);
		} else {
			add(node.children, post, index + 1);
		}
	};

	for (const post of posts) {
		if (post.segments.length > 0) add(roots, post, 0);
	}

	const finalize = (nodes) => {
		nodes.sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
		for (const node of nodes) {
			finalize(node.children);
			node.posts = [...node.directPosts, ...node.children.flatMap((child) => child.posts)].sort(
				(a, b) =>
					b.date.localeCompare(a.date) ||
					a.title.localeCompare(b.title, "zh-CN"),
			);
		}
	};
	finalize(roots);
	return roots;
}

function flattenCategories(nodes) {
	const result = [];
	const visit = (list) => {
		for (const node of list) {
			result.push(node);
			visit(node.children);
		}
	};
	visit(nodes);
	return result;
}

function renderCategoryTree(nodes, activeSegments) {
	return `<ul class="category-tree">${nodes
		.map((node) => {
			const active = sameSegments(node.segments, activeSegments);
			const children = node.children.length
				? renderCategoryTree(node.children, activeSegments)
				: "";
			return `<li><a class="category-link${active ? " active" : ""}" href="${categoryUrl(node.segments)}"><span>${escapeHtml(node.name)}</span><span class="count">${node.posts.length}</span></a>${children}</li>`;
		})
		.join("")}</ul>`;
}

function renderSidebar(activeCategory) {
	const hasCategories = categoryTree.length > 0;
	return `<aside class="sidebar">
  <div class="profile">
    <img class="avatar" src="${escapeHtml(site.avatar || "/avatar.svg")}" alt="${escapeHtml(site.author)}" width="84" height="84">
    <div>
      <p class="profile-name">${escapeHtml(site.author || site.title)}</p>
      <p class="profile-desc">${escapeHtml(site.description || "")}</p>
    </div>
  </div>
  ${
		hasCategories
			? `<nav class="categories" aria-label="文章分类">
    <h2>分类</h2>
    ${renderCategoryTree(categoryTree, activeCategory)}
  </nav>`
			: ""
	}
</aside>`;
}

function renderLayout({
	title,
	description = "",
	content,
	currentPath,
	activeCategory = null,
	canonicalPath = currentPath,
	noindex = false,
}) {
	const hasAbout = fs.existsSync(ABOUT_FILE);
	const fullTitle =
		title && title !== site.title ? `${title} - ${site.title}` : site.title;
	const metaDescription = description || site.description || "";
	const canonical = canonicalPath
		? `${(site.url || "").replace(/\/+$/, "")}${canonicalPath}`
		: "";
	const navItems = [
		{ label: "首页", href: "/" },
		{ label: "归档", href: "/archive/" },
		...(hasAbout ? [{ label: "关于", href: "/about/" }] : []),
	];

	const nav = navItems
		.map((item) => {
			const active =
				item.href === "/"
					? currentPath === "/"
					: currentPath.startsWith(item.href);
			return `<a${active ? ' class="active"' : ""} href="${item.href}">${item.label}</a>`;
		})
		.join("\n      ");

	return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(fullTitle)}</title>
  <meta name="description" content="${escapeHtml(metaDescription)}">
  ${canonical ? `<link rel="canonical" href="${escapeHtml(canonical)}">` : ""}
  ${noindex ? '<meta name="robots" content="noindex">' : ""}
  <link rel="icon" type="image/png" sizes="32x32" href="/favicon/custom-32.png">
  <link rel="apple-touch-icon" href="/favicon/custom-180.png">
  <link rel="stylesheet" href="/style.css">
</head>
<body>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="/">
        <img src="${escapeHtml(site.avatar || "/avatar.svg")}" alt="" width="28" height="28">
        <span>${escapeHtml(site.title)}</span>
      </a>
      <nav class="site-nav" aria-label="主导航">
      ${nav}
      </nav>
    </div>
  </header>

  <main class="container layout">
    ${renderSidebar(activeCategory)}
    <div class="content">
${content}
    </div>
  </main>

  <footer class="site-footer">
    <div class="container">
      <p>© ${new Date().getFullYear()} ${escapeHtml(site.author)} · 用 Markdown 写成，由 Node.js 构建</p>
    </div>
  </footer>
</body>
</html>
`;
}

function renderPostSummary(post) {
	const category = post.segments.length
		? `<span class="dot">·</span> <a href="${categoryUrl(post.segments)}">${escapeHtml(post.segments.join(" / "))}</a>`
		: "";
	const description = post.description || makeExcerpt(post.body);
	return `<article class="post-item">
  <p class="post-meta"><time datetime="${escapeHtml(post.date)}">${escapeHtml(post.date)}</time> ${category}</p>
  <h2><a href="${post.url}">${escapeHtml(post.title)}</a></h2>
  ${description ? `<p class="post-excerpt">${escapeHtml(description)}</p>` : ""}
</article>`;
}

function renderHome(posts) {
	const content = `<section class="page-heading">
  <h1>文章</h1>
  <p>${escapeHtml(site.description || "")}</p>
</section>
${
	posts.length
		? `<div class="post-list">${posts.map(renderPostSummary).join("\n")}</div>`
		: '<p class="empty">还没有文章。</p>'
}`;
	return renderLayout({
		title: site.title,
		description: site.description,
		content,
		currentPath: "/",
		canonicalPath: "/",
	});
}

function renderCategoryPage(node) {
	const content = `<header class="page-heading">
  <p class="eyebrow">分类</p>
  <h1>${escapeHtml(node.segments.join(" / "))}</h1>
  <p>共 ${node.posts.length} 篇文章</p>
</header>
${
	node.posts.length
		? `<div class="post-list">${node.posts.map(renderPostSummary).join("\n")}</div>`
		: '<p class="empty">这个分类下还没有文章。</p>'
}`;
	return renderLayout({
		title: node.segments.join(" / "),
		description: `分类 ${node.segments.join(" / ")} 下的文章`,
		content,
		currentPath: categoryUrl(node.segments),
		activeCategory: node.segments,
	});
}

function renderPost(post) {
	const category = post.segments.length
		? post.segments
				.map(
					(segment, index) =>
						`<a href="${categoryUrl(post.segments.slice(0, index + 1))}">${escapeHtml(segment)}</a>`,
				)
				.join(" / ")
		: "";
	const description = post.description || makeExcerpt(post.body);

	const content = `<article class="post">
  <header class="post-header">
    <p class="post-meta"><time datetime="${escapeHtml(post.date)}">${escapeHtml(post.date)}</time>${category ? ` <span class="dot">·</span> ${category}` : ""}</p>
    <h1>${escapeHtml(post.title)}</h1>
    ${description ? `<p class="post-description">${escapeHtml(description)}</p>` : ""}
  </header>
  <div class="prose">
${post.html}
  </div>
  <footer class="post-footer">
    <a href="/">← 返回首页</a>
  </footer>
</article>`;

	return renderLayout({
		title: post.title,
		description,
		content,
		currentPath: post.url,
		activeCategory: post.segments.length ? post.segments : null,
	});
}

function renderArchive(posts) {
	const groups = new Map();
	for (const post of posts) {
		const year = post.date.slice(0, 4);
		if (!groups.has(year)) groups.set(year, []);
		groups.get(year).push(post);
	}

	const years = [...groups.keys()].sort((a, b) => b.localeCompare(a));
	const body = years
		.map((year) => {
			const items = groups
				.get(year)
				.map(
					(post) =>
						`<li><time datetime="${escapeHtml(post.date)}">${escapeHtml(post.date)}</time><a href="${post.url}">${escapeHtml(post.title)}</a></li>`,
				)
				.join("");
			return `<section>
  <h2 class="archive-year">${year}</h2>
  <ul class="archive-list">${items}</ul>
</section>`;
		})
		.join("\n");

	const content = `<section class="page-heading">
  <h1>归档</h1>
  <p>全部文章，共 ${posts.length} 篇</p>
</section>
${body || '<p class="empty">还没有文章。</p>'}`;

	return renderLayout({
		title: "归档",
		description: "全部文章归档",
		content,
		currentPath: "/archive/",
	});
}

function renderAbout() {
	if (!fs.existsSync(ABOUT_FILE)) return null;
	const { data, body } = parseMarkdownFile(ABOUT_FILE);
	const title = typeof data.title === "string" ? data.title.trim() : "关于";
	const html = marked.parse(body);
	const content = `<article class="post">
  <header class="post-header">
    <h1>${escapeHtml(title)}</h1>
  </header>
  <div class="prose">
${html}
  </div>
</article>`;

	return renderLayout({
		title,
		description: typeof data.description === "string" ? data.description : "",
		content,
		currentPath: "/about/",
		canonicalPath: "/about/",
	});
}

function renderNotFound() {
	const content = `<section class="page-heading">
  <p class="eyebrow">404</p>
  <h1>页面不存在</h1>
  <p>这个地址没有对应的页面，可能是链接写错了。</p>
</section>
<p><a href="/">← 返回首页</a></p>`;
	return renderLayout({
		title: "页面不存在",
		content,
		currentPath: "/404.html",
		canonicalPath: null,
		noindex: true,
	});
}

function writePage(outFile, html) {
	fs.mkdirSync(path.dirname(outFile), { recursive: true });
	fs.writeFileSync(outFile, html, "utf8");
}

function build() {
	fs.rmSync(DIST_DIR, { recursive: true, force: true });
	fs.mkdirSync(DIST_DIR, { recursive: true });

	if (fs.existsSync(PUBLIC_DIR)) {
		fs.cpSync(PUBLIC_DIR, DIST_DIR, { recursive: true });
	}
	fs.copyFileSync(
		path.join(ROOT, "src", "style.css"),
		path.join(DIST_DIR, "style.css"),
	);

	const posts = loadPosts();
	categoryTree = buildCategoryTree(posts);
	const categories = flattenCategories(categoryTree);

	writePage(path.join(DIST_DIR, "index.html"), renderHome(posts));
	writePage(path.join(DIST_DIR, "archive", "index.html"), renderArchive(posts));

	for (const node of categories) {
		writePage(
			path.join(DIST_DIR, "categories", ...node.segments, "index.html"),
			renderCategoryPage(node),
		);
	}

	for (const post of posts) {
		writePage(post.outFile, renderPost(post));
	}

	const aboutHtml = renderAbout();
	if (aboutHtml) {
		writePage(path.join(DIST_DIR, "about", "index.html"), aboutHtml);
	}

	writePage(path.join(DIST_DIR, "404.html"), renderNotFound());

	console.log(
		`Built ${posts.length} posts, ${categories.length} categories -> ${path.relative(ROOT, DIST_DIR)}`,
	);
}

build();
