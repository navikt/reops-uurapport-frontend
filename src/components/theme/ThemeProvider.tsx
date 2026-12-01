"use client";

import { ThemeProvider as NextThemeProvider } from "next-themes";
import { useIsClient } from "./useIsClient";

interface ThemeProviderProps {
  children: React.ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const isClient = useIsClient();

  return (
    <NextThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem
      // Only SSR needs the pre-paint script. Client mounts apply themes via
      // next-themes effects; executable inline scripts there trigger a React warning.
      scriptProps={{ type: isClient ? "text/plain" : "text/javascript" }}
    >
      {children}
    </NextThemeProvider>
  );
}
