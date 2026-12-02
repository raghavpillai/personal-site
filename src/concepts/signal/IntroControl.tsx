import { useEffect, useState } from "react";
import { INTRO_SPEED, fastForward, introSpeed } from "./intro";

/** The one control the intro has: a button that fast-forwards it. Pressing it again goes
 *  back to normal speed. The stylesheet shows it only while the intro is playing. */
export function IntroControl() {
  const [fast, setFast] = useState(false);

  useEffect(() => {
    const sync = () => setFast(introSpeed() > 1);
    window.addEventListener(INTRO_SPEED, sync);
    return () => window.removeEventListener(INTRO_SPEED, sync);
  }, []);

  return (
    <div className="intro-controls" data-intro-control="">
      <button aria-pressed={fast} className="intro-control" onClick={() => fastForward()} type="button">
        <svg aria-hidden="true" fill="currentColor" viewBox="0 0 16 16">
          <path d="M1.5 3.6v8.8a.5.5 0 0 0 .8.4l5.4-4.4a.5.5 0 0 0 0-.8L2.3 3.2a.5.5 0 0 0-.8.4Z" />
          <path d="M8.3 3.6v8.8a.5.5 0 0 0 .8.4l5.4-4.4a.5.5 0 0 0 0-.8L9.1 3.2a.5.5 0 0 0-.8.4Z" />
        </svg>
        Fast-forward
      </button>
    </div>
  );
}
