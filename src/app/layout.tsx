import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GlobalConnect — Worldwide B2B Directory & Client Outreach Hub",
  description:
    "Explore, filter, and communicate with global companies across sectors, countries, and specialties.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
