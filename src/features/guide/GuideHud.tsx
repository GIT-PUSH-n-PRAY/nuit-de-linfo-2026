// The guided tour's interface, over the museum: "Nova arrive…" while Nova loads, then a bar at the
// bottom (where we are, pause, next, voice and subtitle languages, exit) and the subtitles above
// it. It also plays Nova's voice: the clip of a stop starts once Nova and the visitor are there.
import { useCallback, useEffect, useRef, useState } from "react";
import { isGuiding, useGuideSelect, type Guide, type Lang, type Subtitles } from "./store";
import { stopLabel, type Stop } from "./tour";
import { clipOf, clipUrl, lineAt, scaleTime, voiceElement } from "./voice";

/** a breath after each commentary, before Nova walks on */
const AFTER = 0.8;

/** Plays the commentary of the stop while the phase is "talk"; reports its end. Returns the clip clock. */
function useVoice(guide: Guide, stops: Stop[]) {
  const status = useGuideSelect(guide, (s) => s.status);
  const stop = useGuideSelect(guide, (s) => s.stop);
  const phase = useGuideSelect(guide, (s) => s.phase);
  const voice = useGuideSelect(guide, (s) => s.voice);
  const id = stops[stop]?.id;
  const talking = status === "running" && phase === "talk";
  const paused = status === "paused" && phase === "talk";
  // when the audio cannot play (blocked, missing), a clock stands in for it
  const clock = useRef({ fallback: false, startedAt: 0, pausedAt: 0 });

  // a new stop or another voice (declared first: runs before the player below): the clip starts again from the top next time
  useEffect(() => {
    clock.current = { fallback: false, startedAt: 0, pausedAt: 0 };
    const el = voiceElement();
    if (el && el.currentTime) el.currentTime = 0;
  }, [id, voice]);
  useEffect(() => {
    const el = voiceElement();
    if (!id) return;
    const clip = clipOf(id, voice);
    let done = false;
    let timer = 0;
    const finish = () => {
      if (done) return;
      done = true;
      timer = window.setTimeout(() => guide.spoken(), AFTER * 1000);
    };
    const runClock = (from: number) => {
      clock.current = { fallback: true, startedAt: performance.now() - from * 1000, pausedAt: 0 };
      timer = window.setTimeout(finish, Math.max(0, clip.d - from) * 1000);
    };
    if (!talking) {
      if (el && !el.paused) el.pause();
      if (paused && clock.current.fallback) clock.current.pausedAt = performance.now();
      return;
    }
    // resuming a paused clock
    if (clock.current.fallback && clock.current.pausedAt) {
      const elapsed = (clock.current.pausedAt - clock.current.startedAt) / 1000;
      runClock(elapsed);
      return () => window.clearTimeout(timer);
    }
    if (!el) {
      runClock(0);
      return () => window.clearTimeout(timer);
    }
    const url = clipUrl(id, voice);
    const same = el.src.endsWith(url);
    if (!same) {
      el.src = url;
      el.currentTime = 0;
    }
    el.muted = false;
    clock.current.fallback = false;
    const onEnded = () => finish();
    const onError = () => {
      if (!done && !clock.current.fallback) runClock(el.currentTime || 0);
    };
    el.addEventListener("ended", onEnded);
    el.addEventListener("error", onError);
    try {
      const p = el.play();
      if (p && typeof p.catch === "function") p.catch(onError);
    } catch {
      onError();
    }
    return () => {
      window.clearTimeout(timer);
      el.removeEventListener("ended", onEnded);
      el.removeEventListener("error", onError);
    };
  }, [guide, id, voice, talking, paused]);

  useEffect(() => {
    if (status !== "off" && status !== "leaving") return;
    const el = voiceElement();
    if (el && !el.paused) el.pause();
  }, [status]);
  useEffect(
    () => () => {
      voiceElement()?.pause();
    },
    [],
  );

  /** seconds into the voice's clip */
  return useCallback(() => {
    const c = clock.current;
    if (c.fallback) return ((c.pausedAt || performance.now()) - c.startedAt) / 1000;
    return voiceElement()?.currentTime ?? 0;
  }, []);
}

function SubtitleLine({ guide, stops, now }: { guide: Guide; stops: Stop[]; now: () => number }) {
  const subtitles = useGuideSelect(guide, (s) => s.subtitles);
  const voice = useGuideSelect(guide, (s) => s.voice);
  const id = useGuideSelect(guide, (s) => (s.phase === "talk" && (s.status === "running" || s.status === "paused") ? stops[s.stop]?.id : undefined));
  const [line, setLine] = useState<string | null>(null);
  useEffect(() => {
    if (!id || subtitles === "off") return;
    const spoken = clipOf(id, voice);
    const shown = clipOf(id, subtitles);
    const tick = () => setLine(lineAt(shown, scaleTime(now(), spoken, shown)));
    tick();
    const t = window.setInterval(tick, 120);
    return () => {
      window.clearInterval(t);
      setLine(null);
    };
  }, [id, subtitles, voice, now]);
  if (!id || subtitles === "off" || !line) return null;
  return (
    <p lang={subtitles} data-testid="guide-subtitles" className="mx-auto w-fit max-w-[min(46rem,calc(100vw-1.5rem))] rounded-xl bg-black/75 px-4 py-2 text-center text-base font-medium leading-snug text-white sm:text-lg">
      {line}
    </p>
  );
}

function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <span role="group" aria-label={label} className="flex items-center gap-1">
      <span aria-hidden="true" className="font-mono text-xs text-muted">
        {label}
      </span>
      {options.map(([v, text]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className="h-9 min-w-9 rounded-full border border-line px-2.5 font-mono text-xs font-semibold aria-pressed:border-ink aria-pressed:bg-ink/15">
          {text}
        </button>
      ))}
    </span>
  );
}

export function GuideHud({ guide, stops }: { guide: Guide; stops: Stop[] }) {
  const status = useGuideSelect(guide, (s) => s.status);
  const stop = useGuideSelect(guide, (s) => s.stop);
  const voice = useGuideSelect(guide, (s) => s.voice);
  const subtitles = useGuideSelect(guide, (s) => s.subtitles);
  const now = useVoice(guide, stops);

  if (status === "off") return null;
  if (status === "loading") {
    return (
      <div data-hud className="pointer-events-none absolute inset-0 grid place-items-center">
        <p role="status" className="glass rounded-2xl px-5 py-3 text-center">
          <span className="block font-display text-xl font-semibold">Nova, votre guide, arrive…</span>
          <span lang="en" className="block font-mono text-xs text-muted">
            Your guide is on the way · Échap pour annuler
          </span>
        </p>
      </div>
    );
  }
  if (!isGuiding(guide.get())) return null;
  const s = stops[stop];
  const paused = status === "paused";
  return (
    <>
      {/* the subtitles, at the bottom like a film's; the bar, where the room's card usually is */}
      <div data-hud className="pointer-events-none absolute inset-x-3 bottom-4 z-20 sm:bottom-8">
        <SubtitleLine guide={guide} stops={stops} now={now} />
      </div>
      <section data-hud aria-label="Visite guidée" className="glass pointer-events-auto absolute left-3 top-20 z-20 flex w-[min(27rem,calc(100vw-1.5rem))] flex-col gap-2 rounded-2xl px-4 py-3 sm:left-6 sm:top-24">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="hud-label">
              Visite guidée · étape {stop + 1} / {stops.length}
              {paused && " · en pause"}
            </p>
            <p className="truncate font-semibold">{stopLabel(s)}</p>
            <p className="sr-only" aria-live="polite">{`Étape ${stop + 1} sur ${stops.length} : ${stopLabel(s)}${paused ? ", en pause" : ""}`}</p>
          </div>
          <button type="button" className="btn-primary h-9 shrink-0 px-3 text-sm" onClick={() => guide.exit()}>
            Quitter <kbd className="ml-1 hidden font-mono text-xs sm:inline">Échap</kbd>
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
          <button type="button" className="btn-ghost h-9 px-3 text-sm" onClick={() => (paused ? guide.resume() : guide.pause())}>
            {paused ? "Reprendre" : "Pause"}
          </button>
          <button type="button" className="btn-ghost h-9 px-3 text-sm" onClick={() => guide.next()}>
            Suivant
          </button>
          <Choice<Lang> label="Voix" value={voice} options={[["fr", "FR"], ["en", "EN"]]} onChange={guide.setVoice} />
          <Choice<Subtitles> label="Sous-titres" value={subtitles} options={[["off", "Non"], ["fr", "FR"], ["en", "EN"]]} onChange={guide.setSubtitles} />
        </div>
      </section>
    </>
  );
}
