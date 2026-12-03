import { exhibits } from "../../lib/exhibits";
import type { Exhibit } from "../../lib/types";
import type {
  AnomalyKind,
  AuditReport,
  CustomPerturbation,
  ScoredCandidate,
} from "./types";

export const RULE_FORMULA =
  "Score(A, B) = +2 (si même salle) + 3 × (nombre de tags partagés) − |année_A − année_B| / 40";

export const SCENARIO_META: Record<
  AnomalyKind,
  { shortLabel: string; title: string }
> = {
  duplicate: {
    shortLabel: "Doublon de données",
    title: "Doublon d'indexation dans les tags transmis (×3)",
  },
  missing: {
    shortLabel: "Donnée manquante",
    title: "Métadonnées absentes (salle et tags vides)",
  },
  inconsistent: {
    shortLabel: "Donnée incohérente",
    title: "Année hors bornes du musée (2194 au lieu de 2006–2046)",
  },
  ai_custom: {
    shortLabel: "Cas piège Agent IA",
    title: "Anomalie réaliste générée et vérifiée par l'Agent BGH",
  },
};

function normalizeTag(tag: string): string {
  return tag.trim().toLowerCase();
}

function deduplicateTags(tags: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of tags) {
    const norm = normalizeTag(t);
    if (norm && !seen.has(norm)) {
      seen.add(norm);
      out.push(t.trim());
    }
  }
  return out;
}

interface RawCandidateInput {
  exhibit: Exhibit;
  rawYear: number;
  rawRoom: string | null;
  rawTags: string[];
  hasAnomaly: boolean;
  anomalyNote?: string;
}

function scoreCandidates(
  reference: Exhibit,
  inputs: RawCandidateInput[],
  mode: "raw" | "clean",
): ScoredCandidate[] {
  const refTags = new Set(deduplicateTags(reference.tags).map(normalizeTag));

  const scored = inputs.map((item) => {
    const cleanTags = deduplicateTags(item.exhibit.tags);
    const matchedRawTags = item.rawTags.filter((t) => refTags.has(normalizeTag(t)));
    const matchedCleanTags = cleanTags.filter((t) => refTags.has(normalizeTag(t)));

    const effectiveRoom = mode === "raw" ? item.rawRoom : item.exhibit.room;
    const effectiveYear = mode === "raw" ? item.rawYear : item.exhibit.year;
    const matched = mode === "raw" ? matchedRawTags : matchedCleanTags;

    const roomBonus = effectiveRoom === reference.room ? 2 : 0;
    const tagBonus = matched.length * 3;
    const yearPenalty = Math.abs(reference.year - effectiveYear) / 40;
    const score = Number((roomBonus + tagBonus - yearPenalty).toFixed(4));

    return {
      id: item.exhibit.id,
      title: item.exhibit.title,
      year: item.exhibit.year,
      rawYear: item.rawYear,
      room: item.exhibit.room,
      rawRoom: item.rawRoom,
      rawTags: item.rawTags,
      cleanTags,
      matchedRawTags,
      matchedCleanTags,
      roomBonus,
      tagBonus,
      yearPenalty: Number(yearPenalty.toFixed(4)),
      score,
      rank: 0,
      hasAnomaly: item.hasAnomaly,
      anomalyNote: item.anomalyNote,
    };
  });

  return scored
    .sort((a, b) => b.score - a.score || a.year - b.year || a.id.localeCompare(b.id))
    .map((candidate, idx) => ({ ...candidate, rank: idx + 1 }));
}

function formatPts(n: number): string {
  return `${n.toFixed(2).replace(".", ",")} pts`;
}

function pickCandidateOrThrow(
  list: ScoredCandidate[],
  index: number,
): ScoredCandidate {
  const found = list[index] ?? list[0];
  if (!found) {
    throw new Error("Insufficient exhibits in catalog to build audit report.");
  }
  return found;
}

export function buildAuditReport(
  exhibit: Exhibit,
  scenarioId: AnomalyKind = "duplicate",
  customPerturbation?: CustomPerturbation,
): AuditReport {
  const peers = exhibits.filter((e) => e.id !== exhibit.id);
  const baselineInputs: RawCandidateInput[] = peers.map((p) => ({
    exhibit: p,
    rawYear: p.year,
    rawRoom: p.room,
    rawTags: [...p.tags],
    hasAnomaly: false,
  }));

  const cleanSorted = scoreCandidates(exhibit, baselineInputs, "clean");

  let affected: ScoredCandidate;
  let fieldLabel: string;
  let rawValueLabel: string;
  let cleanValueLabel: string;
  let anomalySummary: string;
  let customTitle = SCENARIO_META[scenarioId].title;

  const perturbedInputs: RawCandidateInput[] = peers.map((p) => ({
    exhibit: p,
    rawYear: p.year,
    rawRoom: p.room,
    rawTags: [...p.tags],
    hasAnomaly: false,
  }));

  if (scenarioId === "duplicate") {
    affected =
      [cleanSorted[2], cleanSorted[1], cleanSorted[0]].find(
        (c): c is ScoredCandidate => Boolean(c && c.matchedCleanTags.length > 0),
      ) ?? pickCandidateOrThrow(cleanSorted, 2);
    const entry = perturbedInputs.find((i) => i.exhibit.id === affected.id);
    const targetPeer = entry?.exhibit ?? exhibit;
    const sharedTag =
      targetPeer.tags.find((t) => exhibit.tags.includes(t)) ??
      exhibit.tags[0] ??
      "archive";
    const existingCount = targetPeer.tags.filter(
      (t) => normalizeTag(t) === normalizeTag(sharedTag),
    ).length;
    const extraCopies =
      existingCount >= 1
        ? [sharedTag, sharedTag]
        : [sharedTag, sharedTag, sharedTag];
    const duplicatedTags = [...targetPeer.tags, ...extraCopies];

    if (entry) {
      entry.rawTags = duplicatedTags;
      entry.hasAnomaly = true;
      entry.anomalyNote = `Tag « ${sharedTag} » indexé ${existingCount + extraCopies.length} fois dans le paquet brut (sans dédoublonnage).`;
    }

    fieldLabel = "tags[]";
    rawValueLabel = `[${duplicatedTags.map((t) => `"${t}"`).join(", ")}]`;
    cleanValueLabel = `[${deduplicateTags(targetPeer.tags).map((t) => `"${t}"`).join(", ")}]`;
    anomalySummary = `Dans le flux brut 2046 → 2026, le mot-clé « ${sharedTag} » de l'œuvre « ${targetPeer.title} » apparaît en triple. Comme l'algorithme multiplie chaque occurrence par +3 pts sans dédoublonner, son score est artificiellement gonflé.`;
  } else if (scenarioId === "missing") {
    affected = pickCandidateOrThrow(cleanSorted, 0);
    const entry = perturbedInputs.find((i) => i.exhibit.id === affected.id);
    const targetPeer = entry?.exhibit ?? exhibit;
    if (entry) {
      entry.rawRoom = null;
      entry.rawTags = [];
      entry.hasAnomaly = true;
      entry.anomalyNote =
        "Champs `room` (null) et `tags` ([]) manquants lors de la transmission.";
    }

    fieldLabel = "room & tags[]";
    rawValueLabel = "room: null, tags: []";
    cleanValueLabel = `room: "${targetPeer.room}", tags: [${targetPeer.tags.map((t) => `"${t}"`).join(", ")}]`;
    anomalySummary = `La fiche source de « ${targetPeer.title} » a perdu sa salle (« ${targetPeer.room} ») et ses ${targetPeer.tags.length} mots-clés dans la transmission brute, annulant tous ses bonus d'affinité.`;
  } else if (scenarioId === "inconsistent") {
    affected = pickCandidateOrThrow(cleanSorted, 1);
    const entry = perturbedInputs.find((i) => i.exhibit.id === affected.id);
    const targetPeer = entry?.exhibit ?? exhibit;
    const corruptedYear = 2194;
    if (entry) {
      entry.rawYear = corruptedYear;
      entry.hasAnomaly = true;
      entry.anomalyNote = `Année brute ${corruptedYear} hors bornes autorisées du musée (2006–2046).`;
    }

    fieldLabel = "year";
    rawValueLabel = `${corruptedYear} (hors intervalle 2006–2046)`;
    cleanValueLabel = `${targetPeer.year} (cohérent avec la salle et l'archive)`;
    anomalySummary = `L'année de « ${targetPeer.title} » vaut ${corruptedYear} dans le flux brut (impossible : le musée couvre 2006–2046). Cette date aberrante inflige une pénalité temporelle de −${(Math.abs(exhibit.year - corruptedYear) / 40).toFixed(2).replace(".", ",")} pts.`;
  } else {
    const candidateFromCustom = customPerturbation
      ? cleanSorted.find((c) => c.id === customPerturbation.affectedExhibitId)
      : undefined;
    affected = candidateFromCustom ?? pickCandidateOrThrow(cleanSorted, 0);
    const entry = perturbedInputs.find((i) => i.exhibit.id === affected.id);
    const targetPeer = entry?.exhibit ?? exhibit;

    const nextYear = customPerturbation?.rawYear ?? 1984;
    const nextRoom =
      customPerturbation?.rawRoom !== undefined
        ? customPerturbation.rawRoom
        : targetPeer.room;
    const nextTags = customPerturbation?.rawTags ?? [];

    if (entry) {
      entry.rawYear = nextYear;
      entry.rawRoom = nextRoom;
      entry.rawTags = nextTags;
      entry.hasAnomaly = true;
      entry.anomalyNote =
        customPerturbation?.anomalySummary ??
        "Perturbation sur-mesure générée par l'Agent Inspecteur BGH.";
    }

    customTitle = customPerturbation?.title ?? SCENARIO_META.ai_custom.title;
    fieldLabel = customPerturbation?.fieldLabel ?? "room, year & tags[]";
    rawValueLabel = `year: ${nextYear}, room: ${nextRoom ? `"${nextRoom}"` : "null"}, tags: [${nextTags.map((t) => `"${t}"`).join(", ")}]`;
    cleanValueLabel = `year: ${targetPeer.year}, room: "${targetPeer.room}", tags: [${targetPeer.tags.map((t) => `"${t}"`).join(", ")}]`;
    anomalySummary =
      customPerturbation?.anomalySummary ??
      `Cas de stress-test IA sur « ${targetPeer.title} » : altération combinée des métadonnées transmises.`;
  }

  const initialAll = scoreCandidates(exhibit, perturbedInputs, "raw");
  const correctedAll = scoreCandidates(exhibit, perturbedInputs, "clean");
  const initialRanking = initialAll.slice(0, 3);
  const correctedRanking = correctedAll.slice(0, 3);

  const rawAffected = initialAll.find((c) => c.id === affected.id) ?? affected;
  const cleanAffected = correctedAll.find((c) => c.id === affected.id) ?? affected;

  const impactExplanation = `Avant contrôle, « ${affected.title} » obtient ${formatPts(rawAffected.score)} (rang #${rawAffected.rank}). Après correction de ${fieldLabel}, son score réel est de ${formatPts(cleanAffected.score)} (rang #${cleanAffected.rank}).`;

  return {
    exhibitId: exhibit.id,
    exhibitTitle: exhibit.title,
    scenarioId,
    scenarioTitle: customTitle,
    scenarioShortLabel: SCENARIO_META[scenarioId].shortLabel,
    anomalySummary,
    ruleFormula: RULE_FORMULA,
    affectedExhibitId: affected.id,
    affectedExhibitTitle: affected.title,
    fieldLabel,
    rawValueLabel,
    cleanValueLabel,
    impactExplanation,
    initialRanking,
    correctedRanking,
    initialAll,
    correctedAll,
  };
}
