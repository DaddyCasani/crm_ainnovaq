"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    // `attribute="class"` toggles `.dark` on <html>, which is what globals.css listens to.
    // With no saved choice, `system` follows the OS (prefers-color-scheme); a choice made in
    // the topbar menu is saved in localStorage ("theme") and wins from then on.
    // `enableColorScheme` also writes `color-scheme: dark|light` on <html>, so the browser
    // paints its own widgets to match: scrollbars and the native <select> list (otherwise
    // light text on a white list).
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      enableColorScheme
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  );
}
