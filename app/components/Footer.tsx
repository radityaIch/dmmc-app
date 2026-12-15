import Link from "next/link";

const quickLinks = [
  { href: "/", label: "Home" },
  { href: "/events", label: "Events" },
  { href: "/songs", label: "Songs" },
  { href: "/tournament", label: "Tournament" },
];

const menuLinks = [
  { href: "/about", label: "About" },
  { href: "/rules", label: "Rules" },
  { href: "/import-scores", label: "Import Scores" },
  { href: "/my-score", label: "My Score" },
];

const thanksLinks = [{ href: "https://maimai.sega.com/", label: "SEGA" }];

export function Footer() {
  return (
    <footer className="holiday-footer">
      <div className="holiday-footer-inner">
        <div>
          <h2>
            See you
            <br />
            <em>at the cabinet.</em>
          </h2>
          <p>Denpasar Maimai Community · Bali</p>
        </div>
        <nav aria-label="Explore DMMC">
          {[...quickLinks, ...menuLinks].map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="holiday-credits">
        <span>© {new Date().getFullYear()} DMMC</span>
        <span>
          Thanks to <a href={thanksLinks[0].href}>SEGA</a>, DMMC &amp; DMMC
          Scammers.
        </span>
        <span>An independent fan community, not affiliated with SEGA.</span>
      </div>
    </footer>
  );
}
