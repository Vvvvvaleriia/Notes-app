export type Note = {
	id: string;
	userId: string;
	title: string;
	content: string;
	color: string;
	createdAt: number;
	updatedAt: number;
	isPinned: boolean;
};

export type User = {
	id: string;
	name: string;
	email: string;
};
