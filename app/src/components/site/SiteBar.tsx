"use client";
import { useEffect, useState } from "react";
import { DESIGN_URL, STUDIO_URL } from "../../../constants";

export type SitePage = "work" | "blog" | "speaking" | "labs";
type BarLink = SitePage | "design";

/**
 * The one navigation bar for every page below the homepage: blog, work, case
 * studies, speaking and Labs. It is the homepage's condensed lens nav in every visible
 * respect (same wordmark, type, glass and underline), always shown because
 * there is no hero to scroll past, with the site's sections in place of the
 * lenses. Labs resolves per host so it never moves you across hosts unasked;
 * Work, Blog and Speaking live on sammii.dev, so from Labs they are absolute.
 * Hire me always goes to the contracting site and sits outside the link
 * group, so the narrow-screen scroll fade never covers it.
 */
export function SiteBar({ current }: { current?: SitePage }) {
  const [onLabsHost, setOnLabsHost] = useState(false);
  useEffect(() => { setOnLabsHost(window.location.host.startsWith("labs.")); }, []);
  const main = onLabsHost ? "https://sammii.dev" : "";
  const links: { page: BarLink; label: string; href: string }[] = [
    { page: "work", label: "Work", href: `${main}/work/` },
    { page: "blog", label: "Writing", href: `${main}/blog/` },
    { page: "speaking", label: "Speaking", href: `${main}/speaking/` },
    { page: "labs", label: "Labs", href: onLabsHost ? "/" : "/labs/" },
    { page: "design", label: "Design", href: DESIGN_URL },
  ];
  return (
    <nav className="lens-nav site-bar" aria-label="Site" data-shown="">
      <a href={`${main}/`} className="lens-nav-wordmark">SAMMII</a>
      <div className="lens-nav-lenses site-bar-links">
        {links.map((l) => (
          <a
            key={l.page}
            href={l.href}
            className="lens-phrase lens-nav-phrase"
            data-state={current === l.page ? "committed" : "idle"}
            aria-current={current === l.page ? "page" : undefined}
          >
            {l.label}
          </a>
        ))}
      </div>
      <a href={STUDIO_URL} className="lens-phrase lens-nav-phrase lens-nav-hire" data-state="idle">
        Hire me
      </a>
    </nav>
  );
}
