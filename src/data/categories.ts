export interface CategoryDefinition {
	name: string;
	children?: CategoryDefinition[];
}

// Use "/" in a post's category field to point to a nested category,
// e.g. category: "技术/前端".
export const categoryDefinitions: CategoryDefinition[] = [
	{
		name: "技术",
		children: [{ name: "前端" }, { name: "后端" }, { name: "项目开发" }],
	},
	{ name: "剪辑" },
	{ name: "自媒体" },
	{ name: "音乐" },
];
