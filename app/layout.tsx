import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DOCFLOW AI",
  description: "AI-powered business document management platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
