import type { Metadata } from "next";
import "./globals.css";
import Providers from "@/components/providers";

export const metadata: Metadata = {
  title: "Smart Campus — Student Union Hub & Campus Care",
  description:
    "Your campus Student Union platform for events, clubs, student voice, official campus notices, and Campus Care issue tracking.",
  keywords:
    "student union, campus events, clubs, student voice, campus care, issue reporting, university",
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
