import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function SiteHeader() {
  return (
    <header className="border-b bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        {/* Logo and app name */}
        <Link href="/" className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary font-heading font-bold text-primary-foreground">
            M
          </span>
          <span className="flex flex-col leading-tight">
            <span className="font-heading font-semibold">Moments</span>
            <span className="hidden text-xs text-muted-foreground sm:block">
              Social listening for life events
            </span>
          </span>
        </Link>

        {/* Navigation */}
        <nav className="flex items-center gap-4 text-sm font-medium">
          <Link href="/" className="hover:text-primary">
            Search
          </Link>
          <Link href="/leads" className="hover:text-primary">
            Leads
          </Link>
          <Badge variant="outline" className="hidden sm:inline-flex">
            <ShieldCheck />
            Human review on
          </Badge>
        </nav>
      </div>
    </header>
  );
}
