"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

// A link in the header that is colored when its page is open.
// aria-current="page" also tells screen readers which page this is.
export function NavLink({ href, children }: { href: string; children: ReactNode }) {
  const active = usePathname() === href;
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className="hover:text-primary aria-[current=page]:text-primary"
    >
      {children}
    </Link>
  );
}
