import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Codename City, Bhubaneswar: three concept demos",
  description:
    "Three concept demos for a residential tower in Bhubaneswar: a drawing that rises into 3D, a building you can open, and a walk through its rooms.",
  authors: [{ name: "MindPolar Forge" }],
  // The building is invented, so these pages stay out of search results.
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
