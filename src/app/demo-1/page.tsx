import Link from "next/link";
import { DEMO } from "@/shared/content";
import { Booking } from "./_components/Booking";
import { Story } from "./_components/Story";

export default function Page() {
  return (
    <>
      <header className="d1-head">
        <span className="d1-word">{DEMO.name}</span>
        <Link href="/">All demos</Link>
      </header>
      <main>
        <Story />
      </main>
      <p className="d1-note">{DEMO.note}</p>
      <Booking />
    </>
  );
}
