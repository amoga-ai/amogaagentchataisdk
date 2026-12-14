// app/layout.tsx: Root layout. Loads the Bold Tech theme fonts (Roboto, Playfair Display, Fira Code) as CSS variables used by globals.css.
import type { Metadata } from "next";
import { Roboto, Playfair_Display, Fira_Code } from "next/font/google";
import "./globals.css";

const roboto = Roboto({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-roboto",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
});

const firaCode = Fira_Code({
  subsets: ["latin"],
  variable: "--font-fira-code",
});

export const metadata: Metadata = {
  title: "Sales Analyst Chat",
  description: "Sales Analyst chat",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${roboto.variable} ${playfair.variable} ${firaCode.variable}`}>
      <body className={`${roboto.className} antialiased`}>{children}</body>
    </html>
  );
}