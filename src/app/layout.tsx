import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GIS Verification Portal — RF / RL Issue Tracker",
  description:
    "Desktop verification portal for RF/RL geospatial & area mismatch tracking.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
