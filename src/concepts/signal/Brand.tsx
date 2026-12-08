import type { ReactNode } from "react";
import { BRAND_MARKS, type BrandName } from "../../shared/brands";

export function BrandMark({ name }: { name: BrandName }) {
  return (
    <span className="brand-mark" data-brand={name}>
      <img alt="" decoding="async" height={24} src={BRAND_MARKS[name]} width={24} />
    </span>
  );
}

/** A company name in running text: its logo tile, then the name as a link. The link
 *  carries the brand's name too, so the stylesheet can dress it as that company. The
 *  empty .brand-fx holds spare layers for a chip's entrance (shards, an arrow); it is
 *  not rendered at any other time. `tile` swaps the logo tile for something else (Anduril
 *  gets a drawing), or drops it with `false` when the name is already the logo (Amazon). */
export function BrandLink({
  children,
  href,
  mark,
  tile,
}: {
  children: ReactNode;
  href: string;
  mark: BrandName;
  tile?: ReactNode | false;
}) {
  return (
    <a className="brand" data-brand={mark} href={href} rel="noopener noreferrer" target="_blank">
      <span aria-hidden="true" className="brand-fx">
        <i />
        <i />
        <i />
      </span>
      {tile === undefined ? <BrandMark name={mark} /> : tile}
      <span className="brand-name" translate="no">
        {children}
      </span>
    </a>
  );
}

// Each chip has an entrance (styles.css, "Chips arriving"); the story waits this long for it.
BrandLink.streamBeat = 170;

export function TextLink({ children, href }: { children: ReactNode; href: string }) {
  return (
    <a className="link" href={href} rel="noopener noreferrer" target="_blank">
      {children}
    </a>
  );
}

/** Speck's logo tile, with the loose pieces its entrance and hover use: two rings, a comet
 *  and a "done" badge (styles.css, "Speck"). They are not rendered at any other time. */
export function SpeckMark() {
  return (
    <>
      <BrandMark name="speck" />
      <span aria-hidden="true" className="speck-fx">
        <i />
        <i />
        <i />
        <svg viewBox="0 0 12 12">
          <circle cx="6" cy="6" r="6" />
          <path d="M3.3 6.3l1.9 1.9 3.6-4.1" />
        </svg>
      </span>
    </>
  );
}

/** Y Combinator's tile: the Y in its square, drawn here (not an image) because it has a
 *  second self. The Y combinator is a function written with lambdas, and a lambda turned
 *  upside down is very nearly a Y, so the chip arrives as a lambda that flips over
 *  (styles.css, "Y Combinator"). After it come the loose pieces of the entrance and the
 *  hover: an upvote arrow and a "+1". They are not rendered at any other time. */
export function YcMark() {
  return (
    <>
      <span className="brand-mark yc-tile">
        <svg aria-hidden="true" viewBox="0 0 320 320">
          <rect height="320" width="320" />
          <path className="yc-y" d="M173 175.9V247h-27v-71.1L77.1 73H110l49.6 76L209 73h32.9z" />
          <path className="yc-lambda" d="M104 76l122 170M162 152l-66 94" />
        </svg>
      </span>
      <span aria-hidden="true" className="yc-fx">
        <i />
        <svg viewBox="0 0 22 12">
          <path d="M1.5 6h7M5 2.5v7M13.5 4.3l3-2.3v8.5M13.5 10.5h6" />
        </svg>
      </span>
    </>
  );
}
