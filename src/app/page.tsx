import Link from "next/link";
import { DEMO } from "@/shared/content";

const demos = [
  { href: "/demo-1", ready: true, title: "The Drawing Rises", line: "A flat plan stands up into a building as you scroll.", bg: "#F6F6F4", ink: "#141414" },
  { href: "/demo-2", ready: false, title: "Hold the Building", line: "A scale model you can spin, light and open floor by floor.", bg: "#E7F0EA", ink: "#12291F" },
  { href: "/demo-3", ready: false, title: "Walk In", line: "A film-like walk, from the garden to the roof.", bg: "#FCE9E6", ink: "#2B1533" },
];
const panel =
  "flex min-h-64 flex-1 flex-col justify-end gap-3 p-6 md:p-10 transition-[flex-grow] duration-500 ease-out motion-reduce:transition-none";

export default function Home() {
  return (
    <main className="flex min-h-svh flex-col lg:h-svh">
      <header className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 px-6 py-6 md:px-10">
        <h1 className="text-2xl font-semibold tracking-tight">Three ways to show one building</h1>
        <p>{DEMO.note}</p>
      </header>
      <nav aria-label="Demos" className="flex flex-1 flex-col lg:flex-row">
        {demos.map((d) => {
          const body = (
            <>
              <span className="text-4xl font-semibold tracking-tight text-balance xl:text-5xl">{d.title}</span>
              <span className="max-w-[34ch] text-lg">{d.line}</span>
              <span className={`mt-4 text-lg ${d.ready ? "underline underline-offset-4" : ""}`}>
                {d.ready ? "Open the demo" : "Coming soon"}
              </span>
            </>
          );
          const style = { background: d.bg, color: d.ink };
          return d.ready ? (
            <Link
              key={d.href}
              href={d.href}
              style={style}
              className={`${panel} outline-offset-[-6px] focus-visible:outline-3 lg:hover:grow-[1.5] lg:focus-visible:grow-[1.5]`}
            >
              {body}
            </Link>
          ) : (
            <div key={d.href} style={style} className={panel}>
              {body}
            </div>
          );
        })}
      </nav>
    </main>
  );
}
