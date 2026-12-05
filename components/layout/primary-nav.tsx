"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavigationLink = {
  href: string;
  label: string;
};

const navigationLinks: NavigationLink[] = [
  { href: "/", label: "Biblioteca" },
  { href: "/search", label: "Buscar" },
];

const linkClassName =
  "border-b-2 py-5 text-label-lg transition-colors duration-150 ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

function isActiveLink(href: string, pathname: string | null) {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function PrimaryNav() {
  const pathname = usePathname();

  return <PrimaryNavLinks pathname={pathname} />;
}

export function PrimaryNavLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Principal" className="flex items-center gap-4 sm:gap-6">
      {navigationLinks.map((navigationLink) => {
        const isActive = isActiveLink(navigationLink.href, pathname);

        return (
          <Link
            key={navigationLink.href}
            href={navigationLink.href}
            aria-current={isActive ? "page" : undefined}
            className={`${linkClassName} ${
              isActive
                ? "border-primary text-on-surface"
                : "border-transparent text-on-surface-muted hover:text-on-surface"
            }`}
          >
            {navigationLink.label}
          </Link>
        );
      })}
    </nav>
  );
}
