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
 *  not rendered at any other time. */
export function BrandLink({ children, href, mark }: { children: ReactNode; href: string; mark: BrandName }) {
  return (
    <a className="brand" data-brand={mark} href={href} rel="noopener noreferrer" target="_blank">
      <span aria-hidden="true" className="brand-fx">
        <i />
        <i />
        <i />
      </span>
      <BrandMark name={mark} />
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
