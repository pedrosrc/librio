import type { ReactNode } from "react";

type ReaderMessageProps = {
  children: ReactNode;
  role?: "status" | "alert";
  action?: ReactNode;
};

/** A short message in place of the reading column, used while loading or when the book cannot be read. */
export function ReaderMessage({ children, role, action }: ReaderMessageProps) {
  return (
    <main className="mx-auto flex w-full max-w-prose flex-1 flex-col items-start justify-center gap-4 px-6 py-24">
      <p role={role} className="text-body-md text-on-surface-muted text-pretty">
        {children}
      </p>
      {action}
    </main>
  );
}
