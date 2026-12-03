import { useId, useState } from "react";
import { MEMORY_MAX, useMemories } from "../hooks/useMemories";

const dateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" });

export function TempExpo() {
  const { memories, add, remove } = useMemories();
  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const [announce, setAnnounce] = useState("");
  const textId = useId();
  const nameId = useId();
  const counterId = useId();
  const left = MEMORY_MAX - text.length;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) {
      setAnnounce("Écrivez votre souvenir avant de le déposer.");
      return;
    }
    add(text, name);
    setText("");
    setAnnounce("Votre souvenir est exposé.");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-10 pt-24">
      <h1 className="text-4xl font-extrabold sm:text-5xl">Exposition temporaire : vos souvenirs du futur</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">
        Vous aussi, vous avez peut-être aperçu 2046. Quelle réussite aimeriez-vous voir dans ce musée ?
        Votre souvenir reste sur cet appareil : il n'est envoyé nulle part.
      </p>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_1.4fr]">
        <form onSubmit={submit} className="panel rounded-2xl self-start p-6" noValidate>
          <h2 className="text-2xl font-bold">Déposer un souvenir</h2>
          <label htmlFor={textId} className="mt-4 block font-semibold">Votre souvenir</label>
          <textarea
            id={textId}
            value={text}
            maxLength={MEMORY_MAX}
            rows={5}
            required
            aria-describedby={counterId}
            onChange={(e) => setText(e.target.value)}
            placeholder="En 2041, plus personne n'a besoin de…"
            className="mt-1 w-full rounded-lg border-2 border-line bg-ink/5 px-3 py-2 text-lg"
          />
          <p id={counterId} className={`mt-1 text-sm ${left < 20 ? "font-semibold text-gold" : "text-muted"}`}>
            {left} caractère{left > 1 ? "s" : ""} restant{left > 1 ? "s" : ""}
          </p>
          <label htmlFor={nameId} className="mt-4 block font-semibold">
            Votre prénom <span className="font-normal text-muted">(facultatif)</span>
          </label>
          <input
            id={nameId}
            value={name}
            maxLength={40}
            autoComplete="given-name"
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-lg border-2 border-line bg-ink/5 px-3 py-2 text-lg"
          />
          <button type="submit" className="btn-primary mt-6">Déposer mon souvenir</button>
          <p className="mt-3 font-semibold" role="status" aria-live="polite">{announce}</p>
        </form>

        <section aria-labelledby="souvenirs-exposes">
          <h2 id="souvenirs-exposes" className="text-2xl font-bold">
            Souvenirs exposés ({memories.length})
          </h2>
          {memories.length === 0 ? (
            <p className="mt-4 text-lg text-muted">
              Aucun souvenir pour l'instant. Le premier que vous déposez sera exposé ici.
            </p>
          ) : (
            <ul className="mt-4 grid gap-4 sm:grid-cols-2">
              {memories.map((m) => (
                <li key={m.id} className="panel rounded-2xl flex flex-col gap-3 p-5" style={{ borderLeftColor: "var(--color-gold)" }}>
                  <blockquote className="font-display text-xl leading-snug">« {m.text} »</blockquote>
                  <p className="mt-auto text-sm text-muted">
                    {m.name ?? "Anonyme"}, le {dateFormat.format(new Date(m.createdAt))}
                  </p>
                  <button type="button" onClick={() => remove(m.id)} className="self-start text-sm font-semibold underline">
                    Retirer ce souvenir
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
