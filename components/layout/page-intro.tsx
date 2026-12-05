type PageIntroProps = {
  title: string;
  description: string;
};

export function PageIntro({ title, description }: PageIntroProps) {
  return (
    <header className="max-w-2xl space-y-2">
      <h1 className="font-serif text-headline-lg-mobile text-balance md:text-headline-lg">
        {title}
      </h1>
      <p className="text-body-md text-on-surface-muted text-pretty">
        {description}
      </p>
    </header>
  );
}
