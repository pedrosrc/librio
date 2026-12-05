export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-prose flex-1 flex-col justify-center gap-4 px-8 py-12">
      <span className="text-label-sm uppercase text-on-surface-muted">
        Librio
      </span>
      <h1 className="font-serif text-display-lg-mobile text-balance md:text-display-lg">
        A quiet place for your books.
      </h1>
      <p className="text-body-md text-on-surface-muted text-pretty">
        Processed locally in your browser. Your books never leave your device.
      </p>
    </main>
  );
}
