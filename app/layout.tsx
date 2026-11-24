import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "OURGYM · Management Portal", description: "Modern gym management workspace" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
