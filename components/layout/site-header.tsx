import { Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { buttonClassName } from "@/components/ui/button";
import { LibrioLogo } from "./librio-logo";
import { PrimaryNav, PrimaryNavLinks } from "./primary-nav";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-outline bg-background">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-8">
        <div className="flex items-center gap-6 sm:gap-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-sm transition-opacity duration-150 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <LibrioLogo className="size-[22px] text-primary" />
            <span className="font-serif text-headline-sm tracking-tight">
              Librio
            </span>
          </Link>
          <Suspense fallback={<PrimaryNavLinks pathname={null} />}>
            <PrimaryNav />
          </Suspense>
        </div>

        <Link
          href="/import"
          className={`${buttonClassName("secondary")} px-3.5 py-1.5`}
        >
          <Plus aria-hidden className="size-4 text-primary" strokeWidth={1.5} />
          <span className="sr-only sm:not-sr-only">Importar PDF</span>
        </Link>
      </div>
    </header>
  );
}
