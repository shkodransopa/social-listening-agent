import type { Metadata } from "next";
import { LeadsPage } from "@/components/leads-page";

export const metadata: Metadata = {
  title: "Leads · Moments",
};

export default function Leads() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8">
      <LeadsPage />
    </main>
  );
}
