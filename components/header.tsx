"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SHORTLIST_SIZE } from "@/lib/types";
import { useApp } from "./state";

const PAGES = [
  { href: "/", label: "Deals" },
  { href: "/triage", label: "Triage" },
  { href: "/shortlist", label: "Shortlist" },
  { href: "/assumptions", label: "Assumptions" },
];

export function Header() {
  const { strategy, setStrategy, kept, error, dismissError } = useApp();
  const path = usePathname();
  return (
    <>
      <header className="site-header">
        <div className="wrap site-header-inner">
          <Link href="/" className="wordmark">Breakpoint</Link>
          <div className="switch" role="group" aria-label="Plan for the house">
            <button type="button" aria-pressed={strategy === "flip"} onClick={() => setStrategy("flip")}>Flip</button>
            <button type="button" aria-pressed={strategy === "rent"} onClick={() => setStrategy("rent")}>Rent</button>
          </div>
          <nav aria-label="Main">
            {PAGES.map((page) => (
              <Link key={page.href} href={page.href} aria-current={path === page.href ? "page" : undefined}>
                {page.label}
                {page.href === "/shortlist" && <span className="count"> {kept.length}/{SHORTLIST_SIZE}</span>}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      {error && (
        <div className="error-bar" role="alert">
          <div className="wrap">
            <span>{error}</span>
            <button type="button" onClick={dismissError}>Dismiss</button>
          </div>
        </div>
      )}
    </>
  );
}
