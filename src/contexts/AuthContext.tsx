import { createContext, useContext, useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { User } from "@/types";

type AuthContextType = {
	user: User | null;
	isLoading: boolean;
	register: (name: string, email: string, password: string) => Promise<void>;
	login: (email: string, password: string) => Promise<void>;
	logout: () => Promise<void>;
};

type StoredUser = User & {
	password: string;
};

const AuthContext = createContext<AuthContextType | null>(null);

const USERS_KEY = "@users";
const SESSION_KEY = "auth_user";

export function AuthProvider({ children }: { children: React.ReactNode }) {
	const [user, setUser] = useState<User | null>(null);
	const [isLoading, setIsLoading] = useState(true);

	useEffect(() => {
		const restoreSession = async () => {
			try {
				const savedUser = await SecureStore.getItemAsync(SESSION_KEY);

				if (savedUser) {
					setUser(JSON.parse(savedUser));
				}
			} finally {
				setIsLoading(false);
			}
		};
		restoreSession();
	}, []);

	const register = async (name: string, email: string, password: string) => {
		if (!name.trim || !email.trim() || !password.trim()) {
			throw new Error("Enter correct data");
		}

		if (typeof name !== "string") {
			throw new Error("Invalid name");
		}

		if (typeof email !== "string") {
			throw new Error("Invalid email");
		}

		if (typeof password !== "string") {
			throw new Error("Invalid password");
		}

		const emailLike = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;

		const normalizedEmail = email.trim().toLowerCase();

		if (!emailLike.test(normalizedEmail)) {
			throw new Error("Invalid email");
		}

		const normalizedPassword = password.trim();
		const hasNumber = /\d/.test(normalizedPassword);

		if (normalizedPassword.length < 8 || !hasNumber) {
			throw new Error("Invalid password");
		}

		const raw = await AsyncStorage.getItem(USERS_KEY);
		const users: StoredUser[] = raw ? JSON.parse(raw) : [];

		const existingUser = users.find(
			(u) => u.email.toLowerCase() === normalizedEmail,
		);

		if (existingUser) {
			throw new Error("User with this email already exists");
		}

		const newUser: StoredUser = {
			id: Date.now().toString(),
			name: name.trim(),
			email: normalizedEmail,
			password: normalizedPassword,
		};

		await AsyncStorage.setItem(
			USERS_KEY,
			JSON.stringify([...users, newUser]),
		);

		const { password: _, ...publicUser } = newUser;

		await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(publicUser));

		setUser(publicUser);
	};

	const login = async (email: string, password: string) => {
		const raw = await AsyncStorage.getItem(USERS_KEY);
		const users: StoredUser[] = raw ? JSON.parse(raw) : [];

		const normalizedEmail = email.trim().toLowerCase();

		const foundUser = users.find(
			(u) => u.email.toLowerCase() === normalizedEmail,
		);

		if (!foundUser || foundUser.password !== password) {
			throw new Error("Incorrect email or password");
		}

		const { password: _, ...publicUser } = foundUser;

		await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(publicUser));

		setUser(publicUser);
	};

	const logout = async () => {
		await SecureStore.deleteItemAsync(SESSION_KEY);
		setUser(null);
	};

	return (
		<AuthContext.Provider
			value={{
				user,
				isLoading,
				register,
				login,
				logout,
			}}
		>
			{children}
		</AuthContext.Provider>
	);
}

export function useAuth() {
	const ctx = useContext(AuthContext);

	if (!ctx) {
		throw new Error("useAuth out of AuthProvider");
	}

	return ctx;
}
