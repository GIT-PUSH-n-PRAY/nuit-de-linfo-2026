"""Sync MNÉMO's deck (data/exhibits.json) with the museum's exhibits (src/data/exhibits/*.json).

The museum is canon: every museum exhibit must be a real card in MNÉMO's deck, with the
museum's title, summary and year, and a `museumId` so the casino can link to /expo/:id and
restore that faded memory. Re-runnable: run it again after the museum adds or edits exhibits.

    python scripts/sync-museum.py
"""
import glob
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DECK = os.path.join(ROOT, "data", "exhibits.json")
MUSEUM = os.path.join(ROOT, "src", "data", "exhibits", "*.json")

# museum id -> (existing deck id or None, theme, place, source). New cards get "<year>-<slug>" ids.
MAP = {
    "accord-de-paris-2015": ("2015-accord-paris", "climat", "Paris, France", None),
    "be-my-eyes-2015": (None, "societe", "Copenhague, Danemark", "https://fr.wikipedia.org/wiki/Be_My_Eyes"),
    "crispr-2012": ("2012-crispr", "sante", None, None),
    "enzyme-plastique-2018": (None, "climat", "Portsmouth, Royaume-Uni", "https://fr.wikipedia.org/wiki/PETase"),
    "grande-muraille-verte-2007": (None, "climat", "Sahel, Afrique", "https://fr.wikipedia.org/wiki/Grande_Muraille_verte_(Afrique)"),
    "ingenuity-2021": ("2021-ingenuity", "espace", None, None),
    "nuit-de-l-info-2007": (None, "numerique", "France", "https://fr.wikipedia.org/wiki/Nuit_de_l%27info"),
    "vaccins-arnm-2020": ("2020-arn-messager", "sante", None, None),
    "webb-2022": ("2021-jwst", "espace", None, None),
    "langue-des-signes-2029": (None, "societe", "Lyon, France", None),
    "droit-a-reparer-2031": ("2038-droit-reparation", "societe", "Union européenne", None),
    "chaussette-2032": (None, "societe", "Paris, France", None),
    "carte-des-abysses-2033": (None, "espace", "Océans du monde", None),
    "organes-imprimes-2034": (None, "sante", "Nantes, France", None),
    "fusion-2038": (None, "energie", "Cadarache, France", None),
    "rosetta-philae-2014": ("2014-philae", "espace", "Comète 67P/Tchourioumov-Guérassimenko", None),
    "solar-impulse-2010": (None, "climat", "Payerne, Suisse", "https://fr.wikipedia.org/wiki/Solar_Impulse"),
    "velo-libre-service-2007": (None, "societe", "Paris, France", "https://fr.wikipedia.org/wiki/V%C3%A9lib%27"),
    "fin-du-paludisme-2040": (None, "sante", "Afrique subsaharienne", None),
    "maison-champignon-2043": (None, "numerique", "Rotterdam, Pays-Bas", None),
}

# Museum rooms are climat | sante | espace | societe | inventions; the deck uses salle-<theme>.
ROOM_OF_THEME = {
    "sante": "sante",
    "climat": "climat",
    "energie": "climat",
    "espace": "espace",
    "societe": "societe",
    "numerique": "inventions",
}


def main() -> int:
    deck = json.load(open(DECK, encoding="utf8"))
    by_id = {e["id"]: e for e in deck}
    museum = [json.load(open(f, encoding="utf8")) for f in sorted(glob.glob(MUSEUM))]
    unknown = [m["id"] for m in museum if m["id"] not in MAP]
    if unknown:
        print("No mapping for museum exhibits:", ", ".join(unknown), "-> add them to MAP", file=sys.stderr)
        return 1

    for m in museum:
        deck_id, theme, place, source = MAP[m["id"]]
        slug = m["id"].rsplit("-", 1)[0]
        # already synced: the card that carries this museumId; else the deck card the MAP names; else a new one
        linked = next((i for i, e in by_id.items() if e.get("museumId") == m["id"]), None)
        key = linked or (deck_id if deck_id in by_id else None)
        card = by_id.pop(key) if key else {}
        card.update(
            {
                "id": f"{m['year']}-{slug}",
                "year": m["year"],
                "theme": card.get("theme", theme),
                "title": m["title"],
                "summary": m["summary"],
                "inventor": m["inventor"][:90],
                "place": place or card.get("place", "Inconnu"),
                "source": card.get("source") or source if m["real"] else None,
                "speculative": not m["real"],
                "room": f"salle-{card.get('theme', theme)}",
                "museumId": m["id"],
                "museumRoom": m["room"],
            }
        )
        by_id[card["id"]] = card

    out = sorted(by_id.values(), key=lambda e: (e["year"], e["id"]))
    for e in out:
        e.setdefault("museumRoom", ROOM_OF_THEME[e["theme"]])
    json.dump(out, open(DECK, "w", encoding="utf8", newline="\n"), ensure_ascii=False, indent=2)
    open(DECK, "a", encoding="utf8").write("\n")
    print(f"{len(out)} cards, {sum(1 for e in out if 'museumId' in e)} linked to museum exhibits")
    return 0


if __name__ == "__main__":
    sys.exit(main())
