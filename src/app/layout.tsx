import type { Metadata } from "next";
import "./globals.css";
import Providers from "@/components/providers";

export const metadata: Metadata = {
  title: "Smart Campus — Issue Reporting Platform",
  description:
    "Report, track, and resolve campus facility issues with transparency and accountability.",
  keywords: "campus, issues, reporting, facility, maintenance, university",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
