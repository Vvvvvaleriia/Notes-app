import { Note } from "@/types";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useState,
} from "react";
import { useAuth } from "@/contexts/AuthContext";

type NotesContextType = {
	notes: Note[];
	isLoading: boolean;
	createNote: (
		title: string,
		content: string,
		color: string,
	) => Promise<Note>;
	updateNote: (id: string, updates: Partial<Note>) => Promise<void>;
	deleteNote: (id: string) => Promise<void>;
	togglePin: (id: string) => Promise<void>;
};

const NotesContext = createContext<NotesContextType | null>(null);

export function NotesProvider({ children }: { children: React.ReactNode }) {
	const { user } = useAuth();
	const [notes, setNotes] = useState<Note[]>([]);
	const [isLoading, setIsLoading] = useState(true);

	const storageKey = user ? `@notes:${user.id}` : null;

	useEffect(() => {
		let isActive = true;

		const loadNotes = async () => {
			setIsLoading(true);

			if (!storageKey) {
				setNotes([]);
				setIsLoading(false);
				return;
			}

			try {
				const raw = await AsyncStorage.getItem(storageKey);

				if (isActive) {
					setNotes(raw ? JSON.parse(raw) : []);
				}
			} catch (error) {
				console.error("Error loading notes:", error);

				if (isActive) {
					setNotes([]);
				}
			} finally {
				if (isActive) {
					setIsLoading(false);
				}
			}
		};

		loadNotes();

		return () => {
			isActive = false;
		};
	}, [storageKey]);

	const save = async (newNotes: Note[]) => {
		if (!storageKey) {
			throw new Error("User is not authorized");
		}
		await AsyncStorage.setItem(storageKey, JSON.stringify(newNotes));
		setNotes(newNotes);
	};

	const createNote = useCallback(
		async (
			title: string,
			content: string,
			color: string,
		): Promise<Note> => {
			if (!user) {
				throw new Error("User is not authorized");
			}

			const note: Note = {
				id: Date.now().toString(),
				userId: user.id,
				title,
				content,
				color,
				createdAt: Date.now(),
				updatedAt: Date.now(),
				isPinned: false,
			};
			await save([note, ...notes]);
			return note;
		},
		[notes, user, storageKey],
	);

	const updateNote = useCallback(
		async (id: string, updates: Partial<Note>) => {
			const updated = notes.map((note) =>
				note.id === id
					? {
							...note,
							...updates,
							userId: note.userId,
							updatedAt: Date.now(),
						}
					: note,
			);
			await save(updated);
		},
		[notes],
	);

	const deleteNote = useCallback(
		async (id: string) => {
			await save(notes.filter((note) => note.id !== id));
		},
		[notes],
	);

	const togglePin = useCallback(
		async (id: string) => {
			const updated = notes.map((note) =>
				note.id === id ? { ...note, isPinned: !note.isPinned } : note,
			);

			await save([
				...updated.filter((n) => n.isPinned),
				...updated.filter((n) => !n.isPinned),
			]);
		},
		[notes],
	);

	return (
		<NotesContext.Provider
			value={{
				notes,
				isLoading,
				createNote,
				updateNote,
				deleteNote,
				togglePin,
			}}
		>
			{children}
		</NotesContext.Provider>
	);
}

export function useNote() {
	const ctx = useContext(NotesContext);

	if (!ctx) throw new Error("useNotes out of NotesProvider");
	return ctx;
}
