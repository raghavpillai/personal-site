import { useEffect, useRef } from "react";

// The Golden Gate Bridge in one-bit dots, behind the footer in the page's bottom right
// corner. It is as tall as the footer (so its top is the footer's rule) and as wide as
// its own proportions make it; on a narrow screen its left side runs off the page.
//
// The dithering happens here, not in a file, because a dithered picture cannot be
// scaled: that smears its dots. The footer's height depends on the layout, so the photo
// (prepared by scripts/make-footer-bridge.py) is drawn at exactly that height in device
// pixels and dithered there, one dot per device pixel.

const PHOTO = "/assets/footer-bridge.webp";

/** Floyd-Steinberg: each pixel becomes a dot or nothing, and what that rounding lost is
 *  handed on to the neighbours not yet visited. Dots are black; the stylesheet turns them
 *  white on the dark page. */
function dither(canvas: HTMLCanvasElement, photo: HTMLImageElement, cssHeight: number) {
  const density = window.devicePixelRatio || 1;
  const height = Math.max(1, Math.round(cssHeight * density));
  const width = Math.round((height * photo.naturalWidth) / photo.naturalHeight);
  if (canvas.width === width && canvas.height === height) return;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return;
  canvas.width = width;
  canvas.height = height;
  // Sized from the device pixels back, so that each one holds exactly one dot.
  canvas.style.width = `${width / density}px`;
  canvas.style.height = `${height / density}px`;
  context.imageSmoothingQuality = "high";
  context.drawImage(photo, 0, 0, width, height);
  const image = context.getImageData(0, 0, width, height);
  const pixels = image.data;
  const grey = new Float32Array(width * height);
  for (let i = 0; i < grey.length; i++) grey[i] = pixels[i * 4];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const dot = grey[i] < 128;
      const error = (grey[i] - (dot ? 0 : 255)) / 16;
      if (x + 1 < width) grey[i + 1] += error * 7;
      if (y + 1 < height) {
        if (x > 0) grey[i + width - 1] += error * 3;
        grey[i + width] += error * 5;
        if (x + 1 < width) grey[i + width + 1] += error;
      }
      pixels[i * 4] = pixels[i * 4 + 1] = pixels[i * 4 + 2] = 0;
      pixels[i * 4 + 3] = dot ? 255 : 0;
    }
  }
  context.putImageData(image, 0, 0);
}

export function FooterBridge() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const band = canvas?.parentElement;
    if (!canvas || !band) return;
    const photo = new Image();
    const draw = () => {
      if (photo.complete && photo.naturalWidth) dither(canvas, photo, band.getBoundingClientRect().height);
    };
    photo.addEventListener("load", draw);
    photo.src = PHOTO;
    // The footer's height changes with the layout, and the pixel density with zoom.
    const observer = new ResizeObserver(draw);
    observer.observe(band);
    window.addEventListener("resize", draw);
    return () => {
      photo.removeEventListener("load", draw);
      observer.disconnect();
      window.removeEventListener("resize", draw);
    };
  }, []);

  return <canvas aria-hidden="true" className="vista" ref={ref} />;
}
