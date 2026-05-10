import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ThinkFlow — Intelligent Document Intelligence",
  description:
    "ThinkFlow: Upload PDFs or text files and engage in intelligent analysis with grounded citations. Get precise answers backed by your documents.",
  keywords: "ThinkFlow, RAG, document intelligence, AI analysis, PDF, insights, source citations, semantic search",
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    shortcut: [{ url: "/favicon.svg", type: "image/svg+xml" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
