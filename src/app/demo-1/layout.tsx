import type { Metadata } from "next";
import { Archivo, IBM_Plex_Mono } from "next/font/google";
import "./demo-1.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });
const plex = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex", display: "swap" });

export const metadata: Metadata = {
  title: "Codename City, Bhubaneswar: see it before it stands",
  description:
    "Scroll an architect's plan into a finished home, a tower and its neighbourhood in Bhubaneswar. A demo by MindPolar Forge, with an invented building.",
};

export default function Demo1Layout({ children }: { children: React.ReactNode }) {
  return <div className={`d1 ${archivo.variable} ${plex.variable}`}>{children}</div>;
}
