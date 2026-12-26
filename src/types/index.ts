export type Note = {
	id: string;
	title: string;
	content: string;
	color: string;
	createdAt: string;
	updatedAt: string;
	isPinned: boolean;
};

export type User = {
	id: string;
	name: string;
	email: string;
};
