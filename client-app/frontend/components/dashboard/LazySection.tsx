"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A dashboard section whose report mounts, and so loads its data, only when
 * it comes near the screen, or straight away when the address names it
 * (#inventory). Until then it keeps a height, so jumping to a later section
 * lands close to the right place.
 */
export function LazySection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (location.hash === `#${id}`) {
      setShown(true);
      return;
    }
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [id]);

  return (
    <section id={id} ref={ref} aria-labelledby={`${id}-title`} className="scroll-mt-32 border-t border-ink-200 pt-8">
      <h2 id={`${id}-title`} className="mb-4 text-lg font-semibold text-ink-900">
        {title}
      </h2>
      {shown ? children : <div className="min-h-96" aria-hidden />}
    </section>
  );
}
