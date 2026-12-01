"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  {
    href: "/",
    label: "Ordens",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M8 7h8M8 12h8M8 17h5" />
        <rect x="4" y="3.5" width="16" height="17" rx="2.5" />
      </svg>
    ),
  },
  {
    href: "/os/nova",
    label: "Nova OS",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 7.5v9M7.5 12h9" />
        <rect x="4" y="4" width="16" height="16" rx="4" />
      </svg>
    ),
  },
  {
    href: "/pecas",
    label: "Peças",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 4.5 19 8.5v7L12 19.5 5 15.5v-7L12 4.5Z" />
        <path d="M12 12 19 8.5M12 12v7.5M12 12 5 8.5" />
      </svg>
    ),
  },
];

export function Nav() {
  const pathname = usePathname();

  return (
    <aside className="sidenav">
      <Link href="/" className="brand">
        <span className="brand-mark">SE</span>
        <span>
          <strong>Smart Empresarial</strong>
          <small>Manutenção</small>
        </span>
      </Link>
      <nav aria-label="Principal">
        <p className="nav-label">Laboratório</p>
        {links.map((link) => {
          const active =
            link.href === "/"
              ? pathname === "/"
              : pathname.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`nav-link${active ? " active" : ""}`}
              aria-current={active ? "page" : undefined}
            >
              <span className="nav-ico">{link.icon}</span>
              {link.label}
            </Link>
          );
        })}
      </nav>
      <p className="nav-foot">Relógios e catracas</p>
    </aside>
  );
}
