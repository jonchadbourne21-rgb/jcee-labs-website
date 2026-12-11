import { useEffect, useState } from "react";

export type ProductTheme = "light" | "dark";
export const productThemeStorageKey = "jcee-product-theme";

export function resolveProductTheme(value: string | null): ProductTheme {
  return value === "light" ? "light" : "dark";
}

function storedTheme(): ProductTheme {
  try {
    return resolveProductTheme(
      window.localStorage.getItem(productThemeStorageKey)
    );
  } catch {
    // SSR and browsers that block storage keep the documented dark default.
    return "dark";
  }
}

export function useProductTheme() {
  const [theme, setTheme] = useState<ProductTheme>(storedTheme);
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === productThemeStorageKey || event.key === null) {
        setTheme(storedTheme());
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try {
      window.localStorage.setItem(productThemeStorageKey, next);
    } catch {
      // A usable in-memory choice is still available when persistence is denied.
    }
  }
  return { theme, toggleTheme };
}
