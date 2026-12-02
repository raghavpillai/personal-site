// Logo files for the companies named on the page (square, any size).
export const BRAND_MARKS = {
  amazon: "/assets/brands/amazon.svg",
  anduril: "/assets/brands/small/anduril.png", // white mark on transparent: needs a dark tile behind it
  github: "/assets/brands/github.svg",
  speck: "/assets/brands/small/speck.jpg",
  utd: "/assets/brands/small/utd.svg",
  yc: "/assets/brands/yc.svg",
  zealot: "/assets/brands/small/zealot.png",
} as const;

export type BrandName = keyof typeof BRAND_MARKS;
