import Link from "next/link";
import { Bookmark, Search } from "lucide-react";
import { NavLink } from "@/components/nav-link";

// The two pages of the app
const PAGES = [
  { href: "/", label: "Discover", icon: Search },
  { href: "/leads", label: "Leads", icon: Bookmark },
];

// The app's name at the top of the navigation, with what it does under it
function Brand() {
  return (
    <Link href="/" className="block leading-tight">
      <span className="font-heading text-xl font-bold text-white">Moments</span>
      <span className="mt-0.5 block text-[11px] font-semibold tracking-[0.18em] text-sidebar-foreground">
        SOCIAL LISTENING
      </span>
    </Link>
  );
}

// Wide screens: a dark sidebar on the left that stays in place while the page scrolls
export function SiteSidebar() {
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col bg-sidebar px-3 py-6 lg:flex">
      <div className="px-3">
        <Brand />
      </div>

      <nav aria-label="Main" className="mt-8 flex flex-col gap-1">
        {PAGES.map(({ href, label, icon: Icon }) => (
          <NavLink
            key={href}
            href={href}
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-white/5 hover:text-white aria-[current=page]:bg-sidebar-accent aria-[current=page]:text-white"
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}

// Phones and small screens: the same navigation as a dark bar at the top
export function SiteTopBar() {
  return (
    <header className="bg-sidebar lg:hidden">
      <div className="flex items-center justify-between gap-4 px-4 py-3">
        <Brand />
        <nav aria-label="Main" className="flex items-center gap-1">
          {PAGES.map(({ href, label }) => (
            <NavLink
              key={href}
              href={href}
              className="rounded-md px-3 py-1.5 text-sm font-medium text-sidebar-foreground transition-colors hover:text-white aria-[current=page]:bg-sidebar-accent aria-[current=page]:text-white"
            >
              {label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
