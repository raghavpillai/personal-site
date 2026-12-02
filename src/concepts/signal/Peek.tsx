import { Popover } from "@base-ui/react/popover";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import type { Image } from "../../data/profile";

// A phrase that shows a captioned screenshot: on hover with a mouse, on tap otherwise.

const CAN_HOVER = "(hover: hover) and (pointer: fine)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(CAN_HOVER);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function Peek({
  caption,
  children,
  image,
  title,
}: {
  caption: string;
  children: ReactNode;
  image: Image;
  title: string;
}) {
  const canHover = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(CAN_HOVER).matches,
    () => false,
  );
  // The card is portaled into the concept's root (not <body>), so its scoped styles apply.
  const [container, setContainer] = useState<HTMLElement | null>(null);
  useEffect(() => setContainer(document.querySelector<HTMLElement>(".c-signal")), []);
  return (
    <Popover.Root>
      {/* A span, not a <button>, so the phrase can wrap across lines like the text around it. */}
      <Popover.Trigger
        className="peek"
        closeDelay={120}
        delay={150}
        nativeButton={false}
        openOnHover={canHover}
        render={<span />}
      >
        {children}
      </Popover.Trigger>
      <Popover.Portal container={container ?? undefined}>
        <Popover.Positioner className="peek-positioner" collisionPadding={16} side="top" sideOffset={12}>
          <Popover.Popup className="peek-card">
            <span className="peek-frame">
              <img
                alt={`Screenshot of ${title}`}
                decoding="async"
                height={image.height}
                sizes="300px"
                src={image.src}
                srcSet={image.srcSet}
                width={image.width}
              />
            </span>
            <span className="peek-caption">
              <span className="peek-title">{title}</span>
              <span className="peek-event">{caption}</span>
            </span>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
