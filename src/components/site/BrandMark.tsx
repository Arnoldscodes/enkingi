import { useEffect, useRef } from "react";
import { isFestive } from "@/lib/festive";

const LOGO_SRC = "/enkingi-logo.png";
const FESTIVE_LOGO_SRC = "/enkingi-logo-festive.png";

const logoSrc = (festive?: boolean) => (festive && isFestive() ? FESTIVE_LOGO_SRC : LOGO_SRC);

/**
 * The eNkingi brand mark, shown as a rounded tile so the artwork keeps its
 * own white ground and stays readable on both light and dark surfaces.
 * With `festive`, the holiday logo is used while the season lasts.
 */
export function BrandMark({ className = "", festive }: { className?: string; festive?: boolean }) {
  const ref = useRef<HTMLImageElement>(null);

  // A saved offline page may still carry the logo from the other side of the switch date.
  useEffect(() => {
    const src = logoSrc(festive);
    if (ref.current && ref.current.getAttribute("src") !== src) ref.current.src = src;
  }, [festive]);

  return (
    <img
      ref={ref}
      src={logoSrc(festive)}
      alt="eNkingi logo"
      suppressHydrationWarning
      className={`shrink-0 rounded-xl bg-white ring-1 ring-primary/15 ${className}`}
    />
  );
}
