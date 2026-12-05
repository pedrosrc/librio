"use client";

import { useEffect, useRef } from "react";

type BookCoverProps = {
  coverImage: Blob | null;
  title: string;
  author: string | null;
};

/** The first page of the book, or a typographic cover when the PDF had none to render. */
export function BookCover({ coverImage, title, author }: BookCoverProps) {
  return (
    <div className="aspect-[2/3] overflow-hidden rounded-xs border border-outline bg-surface-subtle">
      {coverImage ? (
        <CoverImage coverImage={coverImage} />
      ) : (
        <div aria-hidden className="flex size-full flex-col justify-between p-4">
          <p className="line-clamp-5 font-serif text-headline-sm text-balance text-on-surface">
            {title}
          </p>
          {author && <p className="line-clamp-2 text-label-sm text-on-surface-muted">{author}</p>}
        </div>
      )}
    </div>
  );
}

function CoverImage({ coverImage }: { coverImage: Blob }) {
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const image = imageRef.current;
    if (!image) return;

    const objectUrl = URL.createObjectURL(coverImage);
    image.src = objectUrl;

    return () => {
      image.removeAttribute("src");
      URL.revokeObjectURL(objectUrl);
    };
  }, [coverImage]);

  // eslint-disable-next-line @next/next/no-img-element -- object URLs of local blobs cannot go through next/image
  return <img ref={imageRef} alt="" className="size-full object-cover" />;
}
