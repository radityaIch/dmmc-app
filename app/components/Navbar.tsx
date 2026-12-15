"use client";

import { useConvexAuth } from "convex/react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const publicLinks = [
  ["/", "Home"],
  ["/events", "Events"],
  ["/songs", "Songs"],
  ["/tournament", "Tournament"],
  ["/about", "About"],
  ["/rules", "Rules"],
];

const InstallAppButton = dynamic(
  () => import("./InstallAppButton").then((m) => m.InstallAppButton),
  { ssr: false },
);

export function Navbar() {
  return process.env.NEXT_PUBLIC_CONVEX_URL ? <ConnectedNavbar /> : <Navigation signedIn={false} />;
}

function ConnectedNavbar() {
  const { isAuthenticated } = useConvexAuth();
  return <Navigation signedIn={isAuthenticated} />;
}

function Navigation({ signedIn }: { signedIn: boolean }) {
  const links = [...publicLinks, signedIn ? ["/dashboard", "Dashboard"] : ["/auth", "Sign In"]];
  const [open, setOpen] = useState(false);

  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <header className="holiday-header">
      <div className="holiday-nav">
        <Link href="/" aria-label="DMMC — Home" className="holiday-brand">
          <Image
            src="/assets/images/Logo 04.png"
            width={52}
            height={52}
            alt=""
          />
          <span>
            DMMC<small>Denpasar Maimai Community</small>
          </span>
        </Link>
        <nav aria-label="Main navigation" className="holiday-desktop">
          {links.map(([href, label]) => (
            <Link href={href} key={href}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="holiday-actions">
          <InstallAppButton />
          <a
            className="holiday-join"
            href="https://chat.whatsapp.com/KuYiYLO2OxgIY3EEQLCt7p"
          >
            Join the community
          </a>
          <button
            className="holiday-menu"
            type="button"
            aria-expanded={open}
            aria-controls="holiday-menu"
            ref={trigger}
            onClick={() => setOpen((value) => !value)}
          >
            Menu
          </button>
        </div>
      </div>
      {open && (
        <nav
          className="holiday-drawer"
          id="holiday-menu"
          aria-label="Mobile navigation"
        >
          {links.map(([href, label]) => (
            <Link key={href} href={href} onClick={() => setOpen(false)}>
              {label}
            </Link>
          ))}
          <a href="https://chat.whatsapp.com/KuYiYLO2OxgIY3EEQLCt7p">
            Join WhatsApp
          </a>
          <InstallAppButton />
        </nav>
      )}
    </header>
  );
}
