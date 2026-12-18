// app/layout.tsx: Root layout. Loads the Bold Tech theme fonts (Roboto, Playfair Display, Fira Code) from local packages and sets the CSS variables used by globals.css.
import type { CSSProperties } from "react";
import type { Metadata } from "next";
import "@fontsource/roboto/400.css";
import "@fontsource/roboto/500.css";
import "@fontsource/roboto/700.css";
import "@fontsource/playfair-display/400.css";
import "@fontsource/fira-code/400.css";
import "./globals.css";

// Same variable names as before, so globals.css doesn't change.
const fontVars = {
  "--font-roboto": "'Roboto', ui-sans-serif, system-ui, sans-serif",
  "--font-playfair": "'Playfair Display', ui-serif, Georgia, serif",
  "--font-fira-code": "'Fira Code', ui-monospace, monospace",
} as CSSProperties;

export const metadata: Metadata = {
  title: "amoga agent chat (AI SDK)",
  description: "AI SDK chat for amoga agents over AG-UI",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" style={fontVars}>
      <body className="antialiased" style={{ fontFamily: "var(--font-roboto)" }}>
        {children}
      </body>
    </html>
  );
}