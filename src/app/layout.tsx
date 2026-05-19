import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { cn } from "@/lib/utils"
import { Toaster } from "@/components/ui/sonner"
import { ThemeProvider } from "@/components/shared/theme-provider"
import { Suspense } from "react"
import { TwoFactorRedirect } from "@/components/auth/two-factor-redirect"


const inter = Inter({ subsets: ["latin"], variable: "--font-sans" })

export const metadata: Metadata = {
  title: "e-shope — Marketplace",
  description: "Buy and sell products with ease",
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning is required by next-themes to avoid mismatch
    <html lang="en" className={cn("h-full antialiased", inter.variable)} suppressHydrationWarning>
      <body className="min-h-full flex flex-col">
        {/*
          ThemeProvider from next-themes manages the .dark class on <html>.
          defaultTheme="dark" starts in dark mode (matching your original design).
          attribute="class" matches your CSS: @custom-variant dark (&:is(.dark *))
        */}
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
          <Suspense fallback={null}>
            <TwoFactorRedirect />
          </Suspense>
          {children}
          <Toaster richColors position="bottom-right" />
        </ThemeProvider>
      </body>
    </html>
  )
}