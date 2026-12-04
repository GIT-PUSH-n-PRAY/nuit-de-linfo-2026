// The tour's one <audio> element, kept apart from the commentary data so that the museum can prime
// it in the very click that starts the tour (see primeVoice) without loading anything else.
import type { Lang } from "./store";

export const clipUrl = (stop: string, lang: Lang) => `/audio/guide/${lang}/${stop}.mp3`;

let element: HTMLAudioElement | null = null;

/** The one audio element of the tour (created on first use, in the browser only). */
export function voiceElement(): HTMLAudioElement | null {
  if (element) return element;
  if (typeof Audio === "undefined") return null;
  element = new Audio();
  element.preload = "auto";
  return element;
}

/**
 * Called from the visitor's click or key press that starts the tour: a browser (Safari above all)
 * lets a page play sound later only if it started playing during such a gesture.
 */
export function primeVoice(first: string, lang: Lang) {
  const el = voiceElement();
  if (!el) return;
  try {
    el.muted = true;
    el.src = clipUrl(first, lang);
    const p = el.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        el.pause();
        el.currentTime = 0;
        el.muted = false;
      }).catch(() => {
        el.muted = false;
      });
    } else el.muted = false;
  } catch {
    el.muted = false;
  }
}
