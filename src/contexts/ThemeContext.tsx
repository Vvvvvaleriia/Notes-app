import { Colors } from "@/constants/Colors";
import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

type ColorSheme = "light" | "dark";

type ThemeContextType = {
	scheme: ColorSheme;
	colors: typeof Colors.light;
	toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextType | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
	const [scheme, setScheme] = useState<ColorSheme>("light");

	useEffect(() => {
		AsyncStorage.getItem("@theme").then((saved) => {
			if (saved === "dark" || saved === "light") {
				setScheme(saved);
			}
		});
	}, []);

	const toggleTheme = async () => {
		const next = scheme === "light" ? "dark" : "light";
		setScheme(next);
		await AsyncStorage.setItem("@theme", next);
	};

	return (
		<ThemeContext.Provider
			value={{ scheme, colors: Colors[scheme], toggleTheme }}
		>
			{children}
		</ThemeContext.Provider>
	);
}

export function useTheme() {
	const ctx = useContext(ThemeContext);

	if (!ctx) throw new Error("useTheme out of ThemeProvider");

	return ctx;
}
