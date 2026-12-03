import { useEffect, useState, type ReactNode } from "react";

interface Props {
  src: string;
  captions: string;
  poster?: string;
  label: string;
  className?: string;
  /** Shown while checking, and instead of the video if the file does not exist yet. */
  fallback?: ReactNode;
}

/**
 * Video with controls and French subtitles. Never autoplays.
 * Checks the file exists first (a missing file comes back as the HTML page), so a
 * not-yet-generated video shows the fallback instead of an empty player.
 */
export function VideoPlayer({ src, captions, poster, label, className = "", fallback = null }: Props) {
  const [state, setState] = useState<"checking" | "ok" | "missing">("checking");

  useEffect(() => {
    let alive = true;
    fetch(src, { method: "HEAD" })
      .then((r) => {
        const type = r.headers.get("content-type") ?? "";
        if (alive) setState(r.ok && type.startsWith("video/") ? "ok" : "missing");
      })
      .catch(() => alive && setState("missing"));
    return () => {
      alive = false;
    };
  }, [src]);

  if (state !== "ok") return <>{fallback}</>;

  return (
    <video
      controls
      preload="none"
      playsInline
      poster={poster}
      aria-label={label}
      onError={() => setState("missing")}
      className={`w-full bg-black ${className}`}
    >
      <source src={src} type="video/mp4" />
      <track kind="captions" src={captions} srcLang="fr" label="Français" default />
    </video>
  );
}
