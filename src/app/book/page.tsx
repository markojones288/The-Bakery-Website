import type { Metadata } from "next";
import { PageShell } from "@/components/site";
import { isDemo } from "@/lib/env";
import { BookingFlow } from "./booking-flow";

export const metadata: Metadata = {
  title: "Book the studio",
  description: "See live availability and book The Bakery online. $95/hr, 2-hour minimum.",
};
export const dynamic = "force-dynamic";

export default function BookPage() {
  return (
    <PageShell>
      <div style={{ height: 78 }} />
      <hr className="divider" />
      <BookingFlow demo={isDemo} />
    </PageShell>
  );
}
