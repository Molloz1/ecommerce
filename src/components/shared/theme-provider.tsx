"use client"

import { ThemeProvider as NextThemesProvider } from "next-themes"
import type { ThemeProviderProps } from "next-themes"

// Thin wrapper so we can import ThemeProvider in the RSC layout.tsx.
// next-themes needs to run client-side — this "use client" boundary handles that.
export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>
}   