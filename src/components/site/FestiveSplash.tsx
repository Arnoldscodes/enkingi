import { isFestive } from "@/lib/festive";

const FOLDER = "/images/festive";

/** iPhone screen sizes: width, height, pixel ratio. iOS only uses an exact match. */
const IPHONES = [
  [375, 667, 2],
  [414, 736, 3],
  [375, 812, 3],
  [390, 844, 3],
  [393, 852, 3],
  [402, 874, 3],
  [414, 896, 2],
  [414, 896, 3],
  [420, 912, 3],
  [428, 926, 3],
  [430, 932, 3],
  [440, 956, 3],
] as const;

/** Pictures iPhones show while the installed app is starting. */
export const festiveStartupLinks = () =>
  isFestive()
    ? IPHONES.map(([w, h, ratio]) => ({
        rel: "apple-touch-startup-image",
        media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${ratio}) and (orientation: portrait)`,
        href: `${FOLDER}/start-${w}x${h}-${ratio}x.png`,
      }))
    : [];

/**
 * Holiday opening screen for the installed app. CSS alone shows it and fades it
 * out (see styles.css), so it can never get stuck if a script fails to load.
 */
export function FestiveSplash() {
  if (!isFestive()) return null;
  return (
    <div className="festive-splash" aria-hidden="true">
      <i />
      <span>eNkingi</span>
    </div>
  );
}
