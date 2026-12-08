import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Localbrief — Your places. Less noise.",
  description:
    "An ad-free local news reader. Follow Seattle and the places you care about, discover original local reporting, and create your own news feed. No account needed.",
  icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
  openGraph: {
    title: "Localbrief — Your places. Less noise.",
    description:
      "A little more local. A lot less noise. Your free, personal window into the Pacific Northwest.",
    type: "website",
  },
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
