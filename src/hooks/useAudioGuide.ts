import { useCallback, useEffect, useRef, useState } from "react";

export type SpeechStatus = "idle" | "playing" | "paused";

const supported = typeof window !== "undefined" && "speechSynthesis" in window;

function frenchVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang === "fr-FR" && /natural|neural|online/i.test(v.name)) ??
    voices.find((v) => v.lang === "fr-FR") ??
    voices.find((v) => v.lang.startsWith("fr"))
  );
}

/**
 * Web Speech fallback for the audio guide. Never autoplays; speech stops when the
 * component using it unmounts (i.e. on route change).
 */
export function useSpeech(text: string) {
  const [status, setStatus] = useState<SpeechStatus>("idle");
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);

  const stop = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    utterance.current = null;
    setStatus("idle");
  }, []);

  const play = useCallback(() => {
    if (!supported) return;
    const synth = window.speechSynthesis;
    if (status === "paused") {
      synth.resume();
      setStatus("playing");
      return;
    }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "fr-FR";
    u.rate = 0.95;
    const voice = frenchVoice();
    if (voice) u.voice = voice;
    u.onend = () => setStatus("idle");
    u.onerror = () => setStatus("idle");
    utterance.current = u;
    synth.speak(u);
    setStatus("playing");
  }, [status, text]);

  const pause = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.pause();
    setStatus("paused");
  }, []);

  // stop when the text changes (next exhibit in a tour) or on unmount (route change)
  useEffect(() => stop, [text, stop]);

  return { supported, status, play, pause, stop };
}
