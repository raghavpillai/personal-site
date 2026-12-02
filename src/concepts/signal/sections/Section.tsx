import { useEffect, useRef, type ReactNode } from "react";

// A homepage section, set like a magazine spread: its serif title sticks on the left and
// the content sits on the right. The content eases in the
// first time it scrolls into view.
export function Section({
  children,
  id,
  title,
}: {
  children: ReactNode;
  id: string;
  title: string;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (!("IntersectionObserver" in window)) {
      element.setAttribute("data-revealed", "");
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          element.setAttribute("data-revealed", "");
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <section aria-labelledby={`${id}-heading`} className="section" id={id} ref={ref}>
      <header className="section-head">
        <h2 className="section-title" id={`${id}-heading`}>
          {title}
        </h2>
      </header>
      <div className="section-body">{children}</div>
    </section>
  );
}
