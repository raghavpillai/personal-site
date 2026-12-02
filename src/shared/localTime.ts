import { useSyncExternalStore } from "react";
import { PERSON } from "../data/profile";

// Raghav's local time, ticking once a minute. The server render (and hydration) yields
// empty strings, so the prerendered HTML never disagrees with the visitor's clock.

const format = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: PERSON.timeZone });
const zone = new Intl.DateTimeFormat("en-US", { timeZoneName: "short", timeZone: PERSON.timeZone });

function read() {
  const now = new Date();
  const time = format.format(now).replace(" AM", " am").replace(" PM", " pm");
  const tz = zone.formatToParts(now).find((part) => part.type === "timeZoneName")?.value ?? "";
  return `${time}|${tz}`;
}

function subscribe(onChange: () => void) {
  let timer = 0;
  const schedule = () => {
    timer = window.setTimeout(() => {
      onChange();
      schedule();
    }, 60_000 - (Date.now() % 60_000) + 50);
  };
  schedule();
  return () => window.clearTimeout(timer);
}

export function useLocalTime() {
  const value = useSyncExternalStore(subscribe, read, () => "");
  const [time = "", tz = ""] = value.split("|");
  return { time, tz };
}
