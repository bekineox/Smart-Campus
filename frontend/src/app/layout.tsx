import type { Metadata } from "next";
import "./globals.css";
import Providers from "@/components/providers";

export const metadata: Metadata = {
  title: "Arba Minch University Student Union — Smart Campus",
  description:
    "Official Student Union portal for Arba Minch University: student organizations, representation, Campus Care issue reporting, events, dispatches, and opportunities.",
  keywords:
    "Arba Minch University, AMU Student Union, student union, campus events, clubs, campus care, student voice",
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
