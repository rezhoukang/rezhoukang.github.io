import { type CollectionEntry, getCollection } from "astro:content";
import { getCategoryUrl } from "@utils/url-utils.ts";
import {
	type CategoryDefinition,
	categoryDefinitions,
} from "../data/categories";

// // Retrieve posts and sort them by publication date
async function getRawSortedPosts() {
	const allBlogPosts = await getCollection("posts", ({ data }) => {
		return import.meta.env.PROD ? data.draft !== true : true;
	});

	const sorted = allBlogPosts.sort((a, b) => {
		const dateA = new Date(a.data.published);
		const dateB = new Date(b.data.published);
		return dateA > dateB ? -1 : 1;
	});
	return sorted;
}

export async function getSortedPosts() {
	const sorted = await getRawSortedPosts();

	for (let i = 1; i < sorted.length; i++) {
		sorted[i].data.nextSlug = sorted[i - 1].slug;
		sorted[i].data.nextTitle = sorted[i - 1].data.title;
	}
	for (let i = 0; i < sorted.length - 1; i++) {
		sorted[i].data.prevSlug = sorted[i + 1].slug;
		sorted[i].data.prevTitle = sorted[i + 1].data.title;
	}

	return sorted;
}
export type PostForList = {
	slug: string;
	data: CollectionEntry<"posts">["data"];
};
export async function getSortedPostsList(): Promise<PostForList[]> {
	const sortedFullPosts = await getRawSortedPosts();

	// delete post.body
	const sortedPostsList = sortedFullPosts.map((post) => ({
		slug: post.slug,
		data: post.data,
	}));

	return sortedPostsList;
}
export type Tag = {
	name: string;
	count: number;
};

export async function getTagList(): Promise<Tag[]> {
	const allBlogPosts = await getCollection<"posts">("posts", ({ data }) => {
		return import.meta.env.PROD ? data.draft !== true : true;
	});

	const countMap: { [key: string]: number } = {};
	allBlogPosts.forEach((post: { data: { tags: string[] } }) => {
		post.data.tags.forEach((tag: string) => {
			if (!countMap[tag]) countMap[tag] = 0;
			countMap[tag]++;
		});
	});

	// sort tags
	const keys: string[] = Object.keys(countMap).sort((a, b) => {
		return a.toLowerCase().localeCompare(b.toLowerCase());
	});

	return keys.map((key) => ({ name: key, count: countMap[key] }));
}

export type CategoryNode = {
	name: string;
	label: string;
	count: number;
	url: string;
	children: CategoryNode[];
};

type MutableCategoryNode = {
	name: string;
	label: string;
	directCount: number;
	children: MutableCategoryNode[];
};

function createCategoryNode(fullPath: string): MutableCategoryNode {
	const segments = fullPath.split("/").filter(Boolean);
	return {
		name: fullPath,
		label: segments[segments.length - 1] ?? fullPath,
		directCount: 0,
		children: [],
	};
}

function addCategoryDefinition(
	nodes: MutableCategoryNode[],
	definition: CategoryDefinition,
	parentPath = "",
) {
	const fullPath = parentPath
		? `${parentPath}/${definition.name}`
		: definition.name;
	let node = nodes.find((item) => item.name === fullPath);
	if (!node) {
		node = createCategoryNode(fullPath);
		nodes.push(node);
	}
	if (definition.children) {
		for (const child of definition.children) {
			addCategoryDefinition(node.children, child, fullPath);
		}
	}
}

function addPostCategory(nodes: MutableCategoryNode[], category: string) {
	const segments = category
		.split("/")
		.map((segment) => segment.trim())
		.filter(Boolean);
	if (segments.length === 0) return;

	let currentNodes = nodes;
	let fullPath = "";
	segments.forEach((segment, index) => {
		fullPath = fullPath ? `${fullPath}/${segment}` : segment;
		let node = currentNodes.find((item) => item.name === fullPath);
		if (!node) {
			node = createCategoryNode(fullPath);
			currentNodes.push(node);
		}
		if (index === segments.length - 1) node.directCount++;
		currentNodes = node.children;
	});
}

function finalizeCategoryTree(nodes: MutableCategoryNode[]): CategoryNode[] {
	return nodes.map((node) => {
		const children = finalizeCategoryTree(node.children);
		const count =
			node.directCount +
			children.reduce((total, child) => total + child.count, 0);
		return {
			name: node.name,
			label: node.label,
			count,
			url: getCategoryUrl(node.name),
			children,
		};
	});
}

export async function getCategoryTree(): Promise<CategoryNode[]> {
	const allBlogPosts = await getCollection("posts", ({ data }) => {
		return import.meta.env.PROD ? data.draft !== true : true;
	});

	const roots: MutableCategoryNode[] = [];
	for (const definition of categoryDefinitions) {
		addCategoryDefinition(roots, definition);
	}

	for (const post of allBlogPosts) {
		const category =
			typeof post.data.category === "string" ? post.data.category.trim() : "";
		if (!category) continue;
		addPostCategory(roots, category);
	}

	return finalizeCategoryTree(roots);
}
