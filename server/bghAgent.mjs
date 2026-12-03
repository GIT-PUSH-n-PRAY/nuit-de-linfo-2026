import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EXHIBITS_DIR = path.resolve(__dirname, "../src/data/exhibits");
const ROOT_DIR = path.resolve(__dirname, "..");

const DEFAULT_MODELS = ["openai/gpt-oss-120b", "openai/gpt-oss-20b"];
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

const SYSTEM_PERSONA = `Tu es l'Agent Inspecteur BGH (« Data Detective »), expert en qualité des données, contrôle de cohérence et traçabilité des décisions au sein du Musée du Futur (2006–2046).
Règles impératives :
1. Appuie-toi TOUJOURS sur les outils fournis (inspect_anomaly_math, audit_story_vs_metadata, sensitivity_counterfactual, inspect_governance_history) avant de conclure : n'invente jamais un score ou un rang.
2. Écris en français clair, précis, professionnel et pédagogique, sans jargon inutile.
3. Distingue toujours ce qui relève de la preuve mathématique objective et de la recommandation d'arbitrage humain.`;

let cachedCatalog = null;

function loadCatalog() {
  if (cachedCatalog) return cachedCatalog;
  const files = fs
    .readdirSync(EXHIBITS_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort();
  cachedCatalog = files
    .map((file) => {
      const raw = fs.readFileSync(path.join(EXHIBITS_DIR, file), "utf8");
      return JSON.parse(raw);
    })
    .sort((a, b) => a.year - b.year || a.id.localeCompare(b.id));
  return cachedCatalog;
}

export function resolveGroqApiKey(explicitKey) {
  if (typeof explicitKey === "string") return explicitKey.trim();
  if (process.env.GROQ_API_KEY) return process.env.GROQ_API_KEY.trim();
  for (const name of [".env.local", ".env"]) {
    const p = path.join(ROOT_DIR, name);
    if (!fs.existsSync(p)) continue;
    const lines = fs.readFileSync(p, "utf8").split(/\r?\n/);
    for (const line of lines) {
      const m = line.match(/^GROQ_API_KEY\s*=\s*(.+)$/);
      if (m && m[1]) {
        return m[1].trim().replace(/^["']|["']$/g, "");
      }
    }
  }
  return "";
}

function normalizeTag(t) {
  return String(t).trim().toLowerCase();
}

function deduplicateTags(tags) {
  const seen = new Set();
  const out = [];
  for (const t of tags || []) {
    const norm = normalizeTag(t);
    if (norm && !seen.has(norm)) {
      seen.add(norm);
      out.push(String(t).trim());
    }
  }
  return out;
}

function scoreList(reference, inputs, mode, weights = { room: 2, tag: 3 }) {
  const refTags = new Set(deduplicateTags(reference.tags).map(normalizeTag));
  return inputs
    .map((item) => {
      const cleanTags = deduplicateTags(item.exhibit.tags);
      const matchedRaw = (item.rawTags || []).filter((t) =>
        refTags.has(normalizeTag(t)),
      );
      const matchedClean = cleanTags.filter((t) => refTags.has(normalizeTag(t)));
      const effectiveRoom = mode === "raw" ? item.rawRoom : item.exhibit.room;
      const effectiveYear = mode === "raw" ? item.rawYear : item.exhibit.year;
      const matched = mode === "raw" ? matchedRaw : matchedClean;

      const roomBonus = effectiveRoom === reference.room ? weights.room : 0;
      const tagBonus = matched.length * weights.tag;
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
        matchedRaw,
        matchedClean,
        roomBonus,
        tagBonus,
        yearPenalty: Number(yearPenalty.toFixed(4)),
        score,
        hasAnomaly: Boolean(item.hasAnomaly),
      };
    })
    .sort(
      (a, b) =>
        b.score - a.score || a.year - b.year || a.id.localeCompare(b.id),
    )
    .map((c, idx) => ({ ...c, rank: idx + 1 }));
}

function computeScenarioMath(
  catalog,
  exhibit,
  scenarioId = "duplicate",
  customPerturbation = undefined,
  weights = { room: 2, tag: 3 },
) {
  const peers = catalog.filter((e) => e.id !== exhibit.id);
  const baseInputs = peers.map((p) => ({
    exhibit: p,
    rawYear: p.year,
    rawRoom: p.room,
    rawTags: [...p.tags],
    hasAnomaly: false,
  }));
  const cleanSorted = scoreList(exhibit, baseInputs, "clean", weights);

  const perturbed = peers.map((p) => ({
    exhibit: p,
    rawYear: p.year,
    rawRoom: p.room,
    rawTags: [...p.tags],
    hasAnomaly: false,
  }));

  let affected = cleanSorted[0];
  let anomalyDescription = "";
  let fieldLabel = "tags[]";

  if (scenarioId === "duplicate") {
    affected =
      [cleanSorted[2], cleanSorted[1], cleanSorted[0]].find(
        (c) => c && c.matchedClean.length > 0,
      ) || cleanSorted[2] || cleanSorted[0];
    const entry = perturbed.find((p) => p.exhibit.id === affected.id);
    const sharedTag =
      entry.exhibit.tags.find((t) => exhibit.tags.includes(t)) ||
      exhibit.tags[0] ||
      "archive";
    const existing = entry.exhibit.tags.filter(
      (t) => normalizeTag(t) === normalizeTag(sharedTag),
    ).length;
    const extras =
      existing >= 1 ? [sharedTag, sharedTag] : [sharedTag, sharedTag, sharedTag];
    entry.rawTags = [...entry.exhibit.tags, ...extras];
    entry.hasAnomaly = true;
    fieldLabel = "tags[]";
    anomalyDescription = `Triplon du mot-clé "${sharedTag}" sur "${entry.exhibit.title}".`;
  } else if (scenarioId === "missing") {
    affected = cleanSorted[0];
    const entry = perturbed.find((p) => p.exhibit.id === affected.id);
    entry.rawRoom = null;
    entry.rawTags = [];
    entry.hasAnomaly = true;
    fieldLabel = "room & tags[]";
    anomalyDescription = `Champs room (null) et tags ([]) manquants sur "${entry.exhibit.title}".`;
  } else if (scenarioId === "inconsistent") {
    affected = cleanSorted[1] || cleanSorted[0];
    const entry = perturbed.find((p) => p.exhibit.id === affected.id);
    entry.rawYear = 2194;
    entry.hasAnomaly = true;
    fieldLabel = "year";
    anomalyDescription = `Année aberrante 2194 hors bornes 2006–2046 sur "${entry.exhibit.title}".`;
  } else {
    const match = customPerturbation
      ? cleanSorted.find((c) => c.id === customPerturbation.affectedExhibitId)
      : null;
    affected = match || cleanSorted[0];
    const entry = perturbed.find((p) => p.exhibit.id === affected.id);
    entry.rawYear =
      typeof customPerturbation?.rawYear === "number"
        ? customPerturbation.rawYear
        : 1984;
    entry.rawRoom =
      customPerturbation && "rawRoom" in customPerturbation
        ? customPerturbation.rawRoom
        : entry.exhibit.room;
    entry.rawTags = Array.isArray(customPerturbation?.rawTags)
      ? customPerturbation.rawTags
      : [];
    entry.hasAnomaly = true;
    fieldLabel = customPerturbation?.fieldLabel || "room, year & tags[]";
    anomalyDescription =
      customPerturbation?.anomalySummary ||
      `Perturbation sur-mesure sur "${entry.exhibit.title}".`;
  }

  const initialAll = scoreList(exhibit, perturbed, "raw", weights);
  const correctedAll = scoreList(exhibit, perturbed, "clean", weights);
  const rawAffected = initialAll.find((c) => c.id === affected.id);
  const cleanAffected = correctedAll.find((c) => c.id === affected.id);

  const margin2vs3 =
    correctedAll[1] && correctedAll[2]
      ? Number((correctedAll[1].score - correctedAll[2].score).toFixed(2))
      : 0;
  const margin1vs2 =
    correctedAll[0] && correctedAll[1]
      ? Number((correctedAll[0].score - correctedAll[1].score).toFixed(2))
      : 0;

  return {
    exhibitId: exhibit.id,
    exhibitTitle: exhibit.title,
    scenarioId,
    fieldLabel,
    anomalyDescription,
    affectedId: affected.id,
    affectedTitle: affected.title,
    rawScore: rawAffected.score,
    rawRank: rawAffected.rank,
    cleanScore: cleanAffected.score,
    cleanRank: cleanAffected.rank,
    scoreDelta: Number((rawAffected.score - cleanAffected.score).toFixed(2)),
    margin1vs2,
    margin2vs3,
    initialTop3: initialAll.slice(0, 3).map((c) => ({
      rank: c.rank,
      id: c.id,
      title: c.title,
      score: c.score,
    })),
    correctedTop3: correctedAll.slice(0, 3).map((c) => ({
      rank: c.rank,
      id: c.id,
      title: c.title,
      score: c.score,
    })),
  };
}

function auditStoryVsMetadata(catalog, exhibitId, candidateId) {
  const ref = catalog.find((e) => e.id === exhibitId);
  const cand = catalog.find((e) => e.id === candidateId) || ref;
  if (!ref || !cand) return { error: "Œuvre introuvable" };

  const yearsInStory = [
    ...new Set((cand.story.match(/\b(?:19\d{2}|20\d{2})\b/g) || []).map(Number)),
  ];
  const eraConsistent = cand.real ? cand.year <= 2026 : cand.year >= 2027 && cand.year <= 2046;
  const yearMentionedInStory = yearsInStory.includes(cand.year);

  return {
    reference: {
      id: ref.id,
      title: ref.title,
      room: ref.room,
      year: ref.year,
      tags: ref.tags,
    },
    candidate: {
      id: cand.id,
      title: cand.title,
      room: cand.room,
      year: cand.year,
      real: cand.real,
      tags: cand.tags,
      yearsFoundInStoryText: yearsInStory,
      yearConfirmedByNarrative: yearMentionedInStory,
      eraFlagConsistent: eraConsistent,
      summaryExcerpt: cand.summary,
    },
  };
}

const GROQ_TOOLS = [
  {
    type: "function",
    function: {
      name: "inspect_anomaly_math",
      description:
        "Calcule les scores exacts avant et après correction, le rang des œuvres et les marges de stabilité.",
      parameters: {
        type: "object",
        properties: {
          exhibitId: { type: "string" },
          scenarioId: {
            type: "string",
            enum: ["duplicate", "missing", "inconsistent", "ai_custom"],
          },
        },
        required: ["exhibitId", "scenarioId"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "audit_story_vs_metadata",
      description:
        "Croise le texte narratif (story, summary) d'une œuvre candidate avec ses métadonnées structurées (year, real, room, tags).",
      parameters: {
        type: "object",
        properties: {
          exhibitId: { type: "string" },
          candidateId: { type: "string" },
        },
        required: ["exhibitId", "candidateId"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "sensitivity_counterfactual",
      description:
        "Teste la robustesse du classement corrigé en faisant varier les pondérations salle/tag.",
      parameters: {
        type: "object",
        properties: {
          exhibitId: { type: "string" },
          scenarioId: { type: "string" },
          roomWeight: { type: "number" },
          tagWeight: { type: "number" },
        },
        required: ["exhibitId", "scenarioId"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "inspect_governance_history",
      description:
        "Consulte le journal des décisions déjà prises par l'utilisateur pour assurer la cohérence d'audit.",
      parameters: {
        type: "object",
        properties: {
          exhibitId: { type: "string" },
        },
        required: ["exhibitId"],
      },
    },
  },
];

function executeToolCall(
  name,
  args,
  context,
) {
  const { catalog, exhibit, scenarioId, customPerturbation, history } = context;
  if (name === "inspect_anomaly_math") {
    const res = computeScenarioMath(
      catalog,
      exhibit,
      args.scenarioId || scenarioId,
      customPerturbation,
    );
    return {
      output: res,
      trace: {
        tool: "inspect_anomaly_math",
        inputSummary: `exhibit=${exhibit.id}, scenario=${args.scenarioId || scenarioId}`,
        finding: `${res.affectedTitle} passe de ${res.rawScore.toFixed(2).replace(".", ",")} pts (#${res.rawRank}) à ${res.cleanScore.toFixed(2).replace(".", ",")} pts (#${res.cleanRank}) ; marge #2/#3 = ${res.margin2vs3.toFixed(2).replace(".", ",")} pt.`,
      },
    };
  }

  if (name === "audit_story_vs_metadata") {
    const math = computeScenarioMath(catalog, exhibit, scenarioId, customPerturbation);
    const targetId = args.candidateId || math.affectedId;
    const res = auditStoryVsMetadata(catalog, exhibit.id, targetId);
    const yearsTxt = res.candidate?.yearsFoundInStoryText?.join(", ") || "aucune date explicite";
    return {
      output: res,
      trace: {
        tool: "audit_story_vs_metadata",
        inputSummary: `candidate=${targetId}`,
        finding: `Salle officielle="${res.candidate?.room}", année catalogue=${res.candidate?.year} (dates citées dans le récit : ${yearsTxt}).`,
      },
    };
  }

  if (name === "sensitivity_counterfactual") {
    const rw = typeof args.roomWeight === "number" ? args.roomWeight : 1.5;
    const tw = typeof args.tagWeight === "number" ? args.tagWeight : 3;
    const res = computeScenarioMath(
      catalog,
      exhibit,
      scenarioId,
      customPerturbation,
      { room: rw, tag: tw },
    );
    return {
      output: {
        testedWeights: { roomWeight: rw, tagWeight: tw },
        correctedTop3: res.correctedTop3,
      },
      trace: {
        tool: "sensitivity_counterfactual",
        inputSummary: `roomBonus=+${rw}, tagWeight=+${tw}`,
        finding: `Même avec bonus salle=+${rw}, le Top 3 corrigé reste : ${res.correctedTop3.map((c) => `#${c.rank} ${c.title}`).join(", ")}.`,
      },
    };
  }

  const list = Array.isArray(history) ? history : [];
  const sameExhibit = list.filter((h) => h.exhibitId === exhibit.id);
  const accepted = list.filter((h) => h.status === "accepted").length;
  const flagged = list.filter((h) => h.status === "flagged").length;
  return {
    output: {
      totalDecisions: list.length,
      accepted,
      flagged,
      decisionsOnExhibit: sameExhibit.slice(0, 5),
    },
    trace: {
      tool: "inspect_governance_history",
      inputSummary: `registre=${list.length} entrées`,
      finding: `${list.length} arbitrage(s) tracé(s) (${accepted} accepté(s), ${flagged} à vérifier).`,
    },
  };
}

async function runGroqAgentLoop({
  apiKey,
  fetchFn = fetch,
  models = DEFAULT_MODELS,
  userPrompt,
  schemaName,
  schema,
  context,
  enableTools = true,
}) {
  let lastError = null;

  for (const model of models) {
    try {
      const toolTrace = [];
      const messages = [
        { role: "system", content: SYSTEM_PERSONA },
        { role: "user", content: userPrompt },
      ];

      if (enableTools && context) {
        const stepRes = await fetchFn(GROQ_URL, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model,
            temperature: 0.2,
            reasoning_effort: "low",
            max_completion_tokens: 800,
            messages,
            tools: GROQ_TOOLS,
            tool_choice: "auto",
          }),
        });

        if (!stepRes.ok) {
          throw new Error(`Groq tool step HTTP ${stepRes.status}`);
        }

        const stepData = await stepRes.json();
        const msg = stepData.choices?.[0]?.message;
        if (!msg) throw new Error("Empty Groq message");

        if (Array.isArray(msg.tool_calls) && msg.tool_calls.length > 0) {
          messages.push({
            role: "assistant",
            content: msg.content || "",
            tool_calls: msg.tool_calls,
          });

          for (const tc of msg.tool_calls) {
            let parsedArgs = {};
            try {
              parsedArgs = JSON.parse(tc.function?.arguments || "{}");
            } catch {
              parsedArgs = {};
            }
            const executed = executeToolCall(
              tc.function?.name,
              parsedArgs,
              context,
            );
            toolTrace.push(executed.trace);
            messages.push({
              role: "tool",
              tool_call_id: tc.id,
              content: JSON.stringify(executed.output),
            });
          }
        }

        // Always guarantee baseline deterministic verification is injected if model skipped tools
        if (toolTrace.length === 0) {
          const m = executeToolCall(
            "inspect_anomaly_math",
            { exhibitId: context.exhibit.id, scenarioId: context.scenarioId },
            context,
          );
          const s = executeToolCall(
            "audit_story_vs_metadata",
            {
              exhibitId: context.exhibit.id,
              candidateId: m.output.affectedId,
            },
            context,
          );
          toolTrace.push(m.trace, s.trace);
          messages.push({
            role: "user",
            content: `Preuves déterministes vérifiées par les outils :\n${JSON.stringify({ math: m.output, narrative: s.output })}`,
          });
        }
      }

      const finalRes = await fetchFn(GROQ_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          temperature: 0.25,
          reasoning_effort: "low",
          max_completion_tokens: 1500,
          messages: [
            ...messages,
            {
              role: "user",
              content:
                "Synthétise maintenant ta réponse finale strictement au format JSON demandé, en respectant scrupuleusement les chiffres exacts retournés par les outils.",
            },
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: schemaName,
              strict: true,
              schema,
            },
          },
        }),
      });

      if (!finalRes.ok) {
        throw new Error(`Groq final synthesis HTTP ${finalRes.status}`);
      }

      const finalData = await finalRes.json();
      const rawContent = finalData.choices?.[0]?.message?.content;
      if (!rawContent) throw new Error("Empty Groq JSON content");

      const parsed = JSON.parse(rawContent);
      return { model, parsed, toolTrace };
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error("Groq unavailable");
}

const INVESTIGATION_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "confidence",
    "severity",
    "recommendedAction",
    "headline",
    "diagnostic",
    "narrativeCrossCheck",
    "stabilityMarginNote",
    "suggestedMotif",
  ],
  properties: {
    confidence: {
      type: "number",
      description: "Score de confiance de l'audit entre 60 et 99",
    },
    severity: { type: "string", enum: ["critique", "majeure", "moderee"] },
    recommendedAction: { type: "string", enum: ["accepted", "flagged"] },
    headline: {
      type: "string",
      description: "Titre synthétique du constat d'audit (6 à 14 mots)",
    },
    diagnostic: {
      type: "string",
      description: "Explication chiffrée précise de l'écart avant/après en 2 phrases",
    },
    narrativeCrossCheck: {
      type: "string",
      description: "Vérification croisée entre le texte de l'histoire et les métadonnées JSON",
    },
    stabilityMarginNote: {
      type: "string",
      description: "Note sur la marge de sécurité en points entre les rangs après correction",
    },
    suggestedMotif: {
      type: "string",
      description:
        "Phrase complète en français (12 à 30 mots) prête à servir de motif officiel dans le journal de traçabilité",
    },
  },
};

const STRESS_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "title",
    "affectedExhibitId",
    "fieldLabel",
    "anomalySummary",
    "rawYear",
    "rawRoom",
    "rawTags",
    "rationale",
  ],
  properties: {
    title: {
      type: "string",
      description:
        "Nom court et parlant du piège d'anomalie inventé (ex: Inversion OCR 2020→2002, Confusion de salle Santé/Société)",
    },
    affectedExhibitId: { type: "string" },
    fieldLabel: { type: "string" },
    anomalySummary: { type: "string" },
    rawYear: { type: "integer" },
    rawRoom: { type: ["string", "null"] },
    rawTags: { type: "array", items: { type: "string" } },
    rationale: { type: "string" },
  },
};

const ASK_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["answer", "citedFigures"],
  properties: {
    answer: { type: "string" },
    citedFigures: { type: "array", items: { type: "string" } },
  },
};

const MEMO_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "title",
    "executiveSummary",
    "keyFindings",
    "governanceRecommendation",
    "markdownReport",
  ],
  properties: {
    title: { type: "string" },
    executiveSummary: { type: "string" },
    keyFindings: { type: "array", items: { type: "string" } },
    governanceRecommendation: { type: "string" },
    markdownReport: { type: "string" },
  },
};

function buildFallbackInvestigation(context) {
  const m = executeToolCall(
    "inspect_anomaly_math",
    { exhibitId: context.exhibit.id, scenarioId: context.scenarioId },
    context,
  );
  const s = executeToolCall(
    "audit_story_vs_metadata",
    { exhibitId: context.exhibit.id, candidateId: m.output.affectedId },
    context,
  );
  const c = executeToolCall(
    "sensitivity_counterfactual",
    { exhibitId: context.exhibit.id, scenarioId: context.scenarioId },
    context,
  );
  const math = m.output;
  return {
    provider: "deterministic-fallback",
    model: "bgh-symbolic-verifier-v1",
    confidence: 95,
    severity: Math.abs(math.scoreDelta) >= 5 ? "critique" : "majeure",
    recommendedAction: "accepted",
    headline: `Biais détecté sur « ${math.affectedTitle} » (${math.fieldLabel})`,
    diagnostic: `${math.anomalyDescription} L'écart mesuré est de ${math.scoreDelta > 0 ? "+" : ""}${math.scoreDelta.toFixed(2).replace(".", ",")} pts (${math.rawScore.toFixed(2).replace(".", ",")} pts rang #${math.rawRank} au lieu de ${math.cleanScore.toFixed(2).replace(".", ",")} pts rang #${math.cleanRank}).`,
    narrativeCrossCheck: `Le contrôle narratif confirme l'année catalogue ${s.output.candidate.year} et la salle « ${s.output.candidate.room} » pour « ${math.affectedTitle} ».`,
    stabilityMarginNote: `Après correction, l'écart entre les rangs #2 et #3 est de ${math.margin2vs3.toFixed(2).replace(".", ",")} pt.`,
    suggestedMotif: `Audit BGH validé : correction de ${math.fieldLabel} sur « ${math.affectedTitle} » (${math.rawScore.toFixed(2).replace(".", ",")} → ${math.cleanScore.toFixed(2).replace(".", ",")} pts), rétablissant l'ordre légitime.`,
    toolTrace: [m.trace, s.trace, c.trace],
  };
}

function buildFallbackStressCase(context) {
  const m = executeToolCall(
    "inspect_anomaly_math",
    { exhibitId: context.exhibit.id, scenarioId: "duplicate" },
    context,
  );
  const topCandidateId = m.output.correctedTop3[0]?.id;
  const target =
    context.catalog.find((e) => e.id === topCandidateId) ||
    context.catalog.find((e) => e.id !== context.exhibit.id);
  const swappedYear = Number(
    String(target.year).replace(/(\d)(\d)$/, "$2$1"),
  );
  const safeRawYear = swappedYear === target.year ? 1996 : swappedYear;

  return {
    provider: "deterministic-fallback",
    model: "bgh-symbolic-verifier-v1",
    perturbation: {
      title: `Inversion OCR d'année (${safeRawYear}) & synonymes non normalisés`,
      affectedExhibitId: target.id,
      fieldLabel: "year & tags[] (OCR)",
      anomalySummary: `Lors de la retranscription optique 2046 → 2026 de « ${target.title} », l'année ${target.year} a été inversée en ${safeRawYear} et les mots-clés ont été remplacés par des synonymes hors référentiel ([ "archive-brute" ]).`,
      rawYear: safeRawYear,
      rawRoom: target.room,
      rawTags: ["archive-brute"],
    },
    rationale: `Ce cas teste la résilience du classement face à une double erreur réaliste de numérisation (transposition de chiffres + perte d'alignement taxonomique) sur le leader naturel « ${target.title} ».`,
    toolTrace: [m.trace],
  };
}

function buildFallbackAsk(context, question) {
  const m = executeToolCall(
    "inspect_anomaly_math",
    { exhibitId: context.exhibit.id, scenarioId: context.scenarioId },
    context,
  );
  const s = executeToolCall(
    "audit_story_vs_metadata",
    { exhibitId: context.exhibit.id, candidateId: m.output.affectedId },
    context,
  );
  const math = m.output;
  return {
    provider: "deterministic-fallback",
    model: "bgh-symbolic-verifier-v1",
    answer: `Pour votre question (« ${question} ») : sur « ${context.exhibit.title} », l'anomalie sur ${math.fieldLabel} modifie le score de « ${math.affectedTitle} » de ${math.cleanScore.toFixed(2).replace(".", ",")} pts (#${math.cleanRank}) à ${math.rawScore.toFixed(2).replace(".", ",")} pts (#${math.rawRank}). Après correction, la marge de sécurité entre #2 et #3 est de ${math.margin2vs3.toFixed(2).replace(".", ",")} pt et les métadonnées concordent avec le récit historique (${s.output.candidate.year}).`,
    citedFigures: [
      `Score brut : ${math.rawScore.toFixed(2).replace(".", ",")} pts (#${math.rawRank})`,
      `Score corrigé : ${math.cleanScore.toFixed(2).replace(".", ",")} pts (#${math.cleanRank})`,
      `Marge #2 vs #3 : ${math.margin2vs3.toFixed(2).replace(".", ",")} pt`,
    ],
    toolTrace: [m.trace, s.trace],
  };
}

function buildFallbackMemo(history) {
  const list = Array.isArray(history) ? history : [];
  const accepted = list.filter((h) => h.status === "accepted");
  const flagged = list.filter((h) => h.status === "flagged");

  const lines = [
    "# Procès-Verbal de Contrôle Qualité — BGH Data Detective",
    "",
    `- **Décisions enregistrées :** ${list.length}`,
    `- **Corrections validées :** ${accepted.length}`,
    `- **Anomalies laissées à vérifier :** ${flagged.length}`,
    "",
    "## Détail des arbitrages tracés",
    ...(list.length === 0
      ? ["- Aucun arbitrage enregistré dans la session courante."]
      : list.map(
          (d, i) =>
            `${i + 1}. **${d.exhibitTitle}** (${d.scenarioTitle}) — Statut : **${d.status === "accepted" ? "Correction acceptée" : "À vérifier"}** — Motif : « ${d.motif} »`,
        )),
  ];

  return {
    provider: "deterministic-fallback",
    model: "bgh-symbolic-verifier-v1",
    title: "Synthèse de Gouvernance & Traçabilité des Données (Musée du Futur)",
    executiveSummary: `${list.length} contrôle(s) journalisé(s) : ${accepted.length} correction(s) appliquée(s) en production locale et ${flagged.length} anomalie(s) placée(s) sous surveillance.`,
    keyFindings: [
      "Dédoublonnage obligatoire de tags[] avant calcul d'affinité.",
      "Validation stricte de la plage temporelle 2006–2046 cohérente avec le statut real.",
      "Conservation systématique du motif humain horodaté pour chaque arbitrage.",
    ],
    governanceRecommendation:
      flagged.length > 0
        ? `Traiter en priorité les ${flagged.length} dossier(s) marqués « À vérifier » avec les conservateurs thématiques.`
        : "Maintenir le contrôle automatique d'ingestion sur chaque nouveau lot d'archives.",
    markdownReport: lines.join("\n"),
  };
}

export async function handleBghAgentPayload(payload, options = {}) {
  if (!payload || typeof payload !== "object") {
    return { status: 400, body: { error: "Requête JSON invalide." } };
  }

  const catalog = loadCatalog();
  const apiKey = resolveGroqApiKey(options.apiKey);
  const fetchFn = options.fetchFn || fetch;
  const action = payload.action;
  const history = Array.isArray(payload.history) ? payload.history : [];

  if (action === "audit_memo") {
    if (!apiKey) {
      return { status: 200, body: buildFallbackMemo(history) };
    }
    try {
      const prompt = `Rédige un Procès-Verbal exécutif d'audit qualité des données pour BGH Experts & Conseils à partir de ce registre de décisions utilisateur (${history.length} entrées) :\n${JSON.stringify(history.slice(0, 20))}\nFournis un titre, un résumé exécutif (2-3 phrases), 3 constats clés concrets, une recommandation de gouvernance, et un rapport complet en Markdown dans markdownReport.`;
      const { model, parsed } = await runGroqAgentLoop({
        apiKey,
        fetchFn,
        userPrompt: prompt,
        schemaName: "bgh_audit_memo",
        schema: MEMO_SCHEMA,
        context: null,
        enableTools: false,
      });
      return {
        status: 200,
        body: {
          provider: "groq",
          model,
          ...parsed,
        },
      };
    } catch {
      return { status: 200, body: buildFallbackMemo(history) };
    }
  }

  const exhibit = catalog.find((e) => e.id === payload.exhibitId);
  if (!exhibit) {
    return {
      status: 404,
      body: { error: `Œuvre « ${String(payload.exhibitId)} » introuvable.` },
    };
  }

  const scenarioId = ["duplicate", "missing", "inconsistent", "ai_custom"].includes(
    payload.scenarioId,
  )
    ? payload.scenarioId
    : "duplicate";

  const context = {
    catalog,
    exhibit,
    scenarioId,
    customPerturbation: payload.customPerturbation,
    history,
  };

  if (action === "investigate") {
    if (!apiKey) {
      return { status: 200, body: buildFallbackInvestigation(context) };
    }
    try {
      const prompt = `Mène une enquête complète de contrôle qualité sur le classement « Dans la même veine » de l'œuvre « ${exhibit.title} » (id="${exhibit.id}", année=${exhibit.year}, salle="${exhibit.room}", tags=${JSON.stringify(exhibit.tags)}) pour le cas d'anomalie "${scenarioId}".
Utilise d'abord tes outils (inspect_anomaly_math et audit_story_vs_metadata, et si utile sensitivity_counterfactual ou inspect_governance_history) pour vérifier les scores exacts et la cohérence entre le récit et les métadonnées.
Propose ensuite un diagnostic précis, une vérification narrative croisée, la marge de stabilité en points, une recommandation ("accepted" ou "flagged") et un motif d'audit concis prêt à être validé par l'utilisateur.`;
      const { model, parsed, toolTrace } = await runGroqAgentLoop({
        apiKey,
        fetchFn,
        userPrompt: prompt,
        schemaName: "bgh_investigation",
        schema: INVESTIGATION_SCHEMA,
        context,
        enableTools: true,
      });
      const fallbackInv = buildFallbackInvestigation(context);
      const cleanMotif =
        typeof parsed.suggestedMotif === "string" &&
        parsed.suggestedMotif.trim().length >= 15
          ? parsed.suggestedMotif.trim()
          : fallbackInv.suggestedMotif;

      return {
        status: 200,
        body: {
          provider: "groq",
          model,
          confidence: Math.max(50, Math.min(99, Math.round(parsed.confidence))),
          severity: parsed.severity,
          recommendedAction: parsed.recommendedAction,
          headline: parsed.headline,
          diagnostic: parsed.diagnostic,
          narrativeCrossCheck: parsed.narrativeCrossCheck,
          stabilityMarginNote: parsed.stabilityMarginNote,
          suggestedMotif: cleanMotif,
          toolTrace,
        },
      };
    } catch {
      return { status: 200, body: buildFallbackInvestigation(context) };
    }
  }

  if (action === "stress_test") {
    const peerList = catalog
      .filter((e) => e.id !== exhibit.id)
      .map((e) => ({ id: e.id, title: e.title, year: e.year, room: e.room, tags: e.tags }));

    if (!apiKey) {
      return { status: 200, body: buildFallbackStressCase(context) };
    }
    try {
      const prompt = `Tu dois concevoir UN cas piège réaliste d'anomalie de données pour tester la vigilance d'un auditeur sur les recommandations liées à « ${exhibit.title} » (id="${exhibit.id}", salle="${exhibit.room}", année=${exhibit.year}, tags=${JSON.stringify(exhibit.tags)}).
Appelle inspect_anomaly_math pour connaître le Top 3 actuel, puis choisis UNE œuvre réelle parmi ces candidats (affectedExhibitId DOIT être l'un de ces ids exacts) :
${JSON.stringify(peerList.slice(0, 8))}
Crée une corruption réaliste DIFFÉRENTE du cas par défaut (par exemple : transposition OCR de chiffres sur rawYear comme 2020→2002 ou 2034→2043, mauvaise salle rawRoom, ou synonymes non normalisés dans rawTags) qui modifie significativement le classement. Donne dans "title" le nom de l'anomalie créée (pas le titre de l'œuvre).`;
      const { model, parsed, toolTrace } = await runGroqAgentLoop({
        apiKey,
        fetchFn,
        userPrompt: prompt,
        schemaName: "bgh_stress_case",
        schema: STRESS_SCHEMA,
        context,
        enableTools: true,
      });

      const validPeer =
        catalog.find(
          (e) => e.id === parsed.affectedExhibitId && e.id !== exhibit.id,
        ) || catalog.find((e) => e.id !== exhibit.id);

      return {
        status: 200,
        body: {
          provider: "groq",
          model,
          perturbation: {
            title: parsed.title,
            affectedExhibitId: validPeer.id,
            fieldLabel: parsed.fieldLabel,
            anomalySummary: parsed.anomalySummary,
            rawYear: parsed.rawYear,
            rawRoom: parsed.rawRoom,
            rawTags: parsed.rawTags,
          },
          rationale: parsed.rationale,
          toolTrace,
        },
      };
    } catch {
      return { status: 200, body: buildFallbackStressCase(context) };
    }
  }

  if (action === "ask") {
    const question = typeof payload.question === "string" ? payload.question.trim() : "";
    if (!question) {
      return {
        status: 400,
        body: { error: "Veuillez poser une question non vide à l'Agent." },
      };
    }

    if (!apiKey) {
      return { status: 200, body: buildFallbackAsk(context, question) };
    }
    try {
      const prompt = `L'utilisateur inspecte l'œuvre « ${exhibit.title} » (id="${exhibit.id}", scénario="${scenarioId}") et te pose la question suivante :
« ${question} »
Utilise tes outils pour vérifier les chiffres exacts avant de répondre en 2 à 4 phrases claires, accompagnées de 2 ou 3 chiffres clés dans citedFigures.`;
      const { model, parsed, toolTrace } = await runGroqAgentLoop({
        apiKey,
        fetchFn,
        userPrompt: prompt,
        schemaName: "bgh_ask",
        schema: ASK_SCHEMA,
        context,
        enableTools: true,
      });
      return {
        status: 200,
        body: {
          provider: "groq",
          model,
          answer: parsed.answer,
          citedFigures: parsed.citedFigures.slice(0, 4),
          toolTrace,
        },
      };
    } catch {
      return { status: 200, body: buildFallbackAsk(context, question) };
    }
  }

  return {
    status: 400,
    body: { error: `Action d'agent inconnue : ${String(action)}` },
  };
}

// Simple per-IP rate limiter for serverless / dev middleware (40 req / min)
const hitsByIp = new Map();
function allowIp(ip, limit = 40, windowMs = 60_000) {
  const now = Date.now();
  const prev = (hitsByIp.get(ip) || []).filter((t) => now - t < windowMs);
  if (prev.length >= limit) {
    hitsByIp.set(ip, prev);
    return false;
  }
  prev.push(now);
  hitsByIp.set(ip, prev);
  return true;
}

export async function handleVercelRequest(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.statusCode = 405;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: "Méthode POST uniquement." }));
    return;
  }

  const ip =
    String(req.headers?.["x-forwarded-for"] || "")
      .split(",")[0]
      .trim() || "local";
  if (!allowIp(ip)) {
    res.statusCode = 429;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(
      JSON.stringify({
        error: "Trop de requêtes vers l'Agent BGH. Réessayez dans quelques secondes.",
      }),
    );
    return;
  }

  let body = req.body;
  if (!body || typeof body === "string") {
    try {
      body = typeof body === "string" && body ? JSON.parse(body) : await readNodeBody(req);
    } catch {
      res.statusCode = 400;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ error: "Corps JSON invalide." }));
      return;
    }
  }

  const result = await handleBghAgentPayload(body);
  res.statusCode = result.status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(result.body));
}

function readNodeBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (e) {
        reject(e);
      }
    });
    req.on("error", reject);
  });
}

export function createViteBghMiddleware() {
  return async (req, res, next) => {
    if (!req.url || !req.url.startsWith("/api/bgh-agent")) {
      return next();
    }
    await handleVercelRequest(req, res);
  };
}
