import {
  ActivityLevel,
  DogBioProfile,
  LifeStage,
  PatitasLog,
  RealDogSlug,
} from "@/lib/types";

export type PredictionStatus = "ok" | "pronto" | "urgente";

export interface EventPrediction {
  eventType: "pipi" | "popo" | "comida";
  status: PredictionStatus;
  /** Estimated timestamp in ms for the next event */
  nextAtMs: number;
  /** Positive = minutes remaining; negative = minutes overdue */
  minutesUntil: number;
  /** Probability (0..100) that the dog needs this right now or very soon */
  probabilityNow: number;
  /** Confidence score (0..95) based on sample count, observed days, and regularity */
  confidence: number;
  sampleCount: number;
  avgIntervalHours: number;
  peakHours: number[];
  lastAtIso: string | null;
  reason: string;
  gastrocolicActive?: boolean;
  healthAlert?: string | null;
}

export interface ExpertInsight {
  tone: "info" | "warn" | "alert";
  title: string;
  detail: string;
}

export interface DogPredictionReport {
  dog: RealDogSlug;
  lifeStage: LifeStage;
  lifeStageLabel: string;
  ageSummary: string;
  overallConfidence: number;
  confidenceStage: "Calibrando" | "Aprendiendo patrones" | "Experto";
  observedDays: number;
  totalSamples: number;
  pipi: EventPrediction;
  popo: EventPrediction;
  comida: EventPrediction;
  insights: ExpertInsight[];
  breedTips: string[];
}

const MX_TZ = "America/Mexico_City";

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function getMxHourFloat(ms: number): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: MX_TZ,
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(new Date(ms));
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 12) % 24;
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return h + m / 60;
}

function getMxDateKey(ms: number): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: MX_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(ms));
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

export function formatHourFloat(hourFloat: number): string {
  const normalized = ((hourFloat % 24) + 24) % 24;
  const h24 = Math.floor(normalized);
  const mins = Math.round((normalized - h24) * 60) % 60;
  const period = h24 >= 12 ? "p.m." : "a.m.";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(mins).padStart(2, "0")} ${period}`;
}

export function formatAgeLabel(ageMonths: number): string {
  const m = Math.max(1, Math.round(ageMonths));
  if (m < 12) return `${m} ${m === 1 ? "mes" : "meses"}`;
  const years = Math.floor(m / 12);
  const rem = m % 12;
  if (rem === 0) return `${years} ${years === 1 ? "año" : "años"}`;
  return `${years}a ${rem}m`;
}

export function getLifeStage(ageMonths: number): { stage: LifeStage; label: string } {
  if (ageMonths < 12) return { stage: "cachorro", label: "Cachorro" };
  if (ageMonths < 24) return { stage: "joven", label: "Joven" };
  if (ageMonths < 84) return { stage: "adulto", label: "Adulto" };
  return { stage: "senior", label: "Senior" };
}

interface PhysiologyPriors {
  pipiHours: number;
  popoHours: number;
  gastrocolicDelayMin: number;
  gastrocolicWindowMaxMin: number;
  recommendedMeals: number;
  ageAdvice: string;
}

/**
 * Canine veterinary physiology baseline incorporating:
 * - Age (months) & life stage (puppy bladder rule: ~age_months + 1h, senior reduced holding capacity)
 * - Breed specifics (Chihuahua small bladder & hypoglycemia risk vs Pug brachycephalic weight/metabolism)
 * - Body weight & activity level
 */
function getPhysiologyPriors(
  dog: RealDogSlug,
  profile: DogBioProfile
): PhysiologyPriors {
  const age = Math.max(2, profile.age_months || 24);
  const weight = Math.max(1, profile.weight_kg || (dog === "abi" ? 2.8 : 8.0));
  const activity: ActivityLevel = profile.activity_level || "media";

  const isChihuahua = dog === "abi";
  let pipiBase = isChihuahua ? 4.2 : 5.2;
  let popoBase = isChihuahua ? 11.0 : 11.5;
  let gastroDelay = isChihuahua ? 25 : 30;
  let gastroWindow = 65;
  let recommendedMeals = isChihuahua ? 3 : 2;
  let ageAdvice = "";

  // 1. Age factor (primary physiological modifier)
  if (age < 12) {
    // Veterinary puppy rule: bladder control ≈ age_months + 1h (capped for small breeds)
    const puppyBladder = clamp(age + 0.8, 1.8, isChihuahua ? 4.0 : 4.8);
    pipiBase = puppyBladder;
    popoBase = clamp(4.5 + age * 0.45, 5.0, 9.5);
    gastroDelay = 20;
    gastroWindow = 45;
    recommendedMeals = age < 6 ? 4 : 3;
    ageAdvice = `Etapa cachorro (${formatAgeLabel(age)}): vejiga en desarrollo (~${puppyBladder.toFixed(1)} h máx.) y reflejo gastrocólico rápido tras comer.`;
  } else if (age < 24) {
    pipiBase *= 0.9;
    popoBase *= 0.92;
    gastroDelay = 25;
    ageAdvice = `Etapa joven (${formatAgeLabel(age)}): metabolismo activo, tolera salidas cada ~${pipiBase.toFixed(1)} h despierto.`;
  } else if (age >= 84) {
    // Senior dogs (7+ years): shorter bladder holding capacity, slightly slower GI transit
    pipiBase *= 0.78;
    popoBase *= 1.1;
    gastroDelay = 35;
    gastroWindow = 80;
    ageAdvice = `Etapa senior (${formatAgeLabel(age)}): menor retención urinaria; conviene anticipar salidas y vigilar hidratación.`;
  } else {
    ageAdvice = `Etapa adulto (${formatAgeLabel(age)}): control estable; ${
      isChihuahua
        ? "mantener tomas pequeñas para evitar hipoglucemia"
        : "cuidar porción exacta y paseos en horario fresco"
    }.`;
  }

  // 2. Weight modifier (tiny dogs < 3.5 kg have proportionally smaller bladders)
  if (weight < 3.5) {
    pipiBase *= 0.92;
  } else if (weight > 9.5) {
    pipiBase *= 1.06;
  }

  // 3. Activity modifier (more active = more water intake & faster gut motility)
  if (activity === "alta") {
    pipiBase *= 0.88;
    popoBase *= 0.9;
  } else if (activity === "baja") {
    pipiBase *= 1.08;
    popoBase *= 1.08;
  }

  return {
    pipiHours: Number(clamp(pipiBase, 1.5, 8.0).toFixed(2)),
    popoHours: Number(clamp(popoBase, 4.5, 18.0).toFixed(2)),
    gastrocolicDelayMin: gastroDelay,
    gastrocolicWindowMaxMin: gastroWindow,
    recommendedMeals,
    ageAdvice,
  };
}

/** Exponentially recency-weighted median of numeric intervals */
function weightedMedian(values: { value: number; weight: number }[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a.value - b.value);
  const totalW = sorted.reduce((acc, x) => acc + x.weight, 0);
  let cum = 0;
  for (const item of sorted) {
    cum += item.weight;
    if (cum >= totalW / 2) return item.value;
  }
  return sorted[sorted.length - 1].value;
}

function computeIntervalStats(
  timestampsMs: number[],
  minHours: number,
  maxHours: number,
  nowMs: number
): { medianHours: number | null; count: number; cv: number | null } {
  if (timestampsMs.length < 2) {
    return { medianHours: null, count: 0, cv: null };
  }
  const sorted = [...timestampsMs].sort((a, b) => a - b);
  const intervals: { value: number; weight: number }[] = [];

  for (let i = 1; i < sorted.length; i++) {
    const diffH = (sorted[i] - sorted[i - 1]) / 3600000;
    if (diffH >= minHours && diffH <= maxHours) {
      // Recency decay: half-life ~10 days
      const ageDays = Math.max(0, (nowMs - sorted[i]) / 86400000);
      const weight = Math.exp(-ageDays / 10);
      intervals.push({ value: diffH, weight });
    }
  }

  if (intervals.length === 0) {
    return { medianHours: null, count: 0, cv: null };
  }

  const medianH = weightedMedian(intervals);
  const mean = intervals.reduce((a, x) => a + x.value, 0) / intervals.length;
  const variance =
    intervals.reduce((a, x) => a + Math.pow(x.value - mean, 2), 0) / intervals.length;
  const std = Math.sqrt(variance);
  const cv = mean > 0 ? std / mean : null;

  return { medianHours: medianH, count: intervals.length, cv };
}

function detectPeakHours(timestampsMs: number[], topN = 3): number[] {
  if (timestampsMs.length === 0) return [];
  const buckets = new Map<number, number>();
  for (const ms of timestampsMs) {
    const h = Math.floor(getMxHourFloat(ms));
    buckets.set(h, (buckets.get(h) || 0) + 1);
  }
  return Array.from(buckets.entries())
    .sort((a, b) => b[1] - a[1] || a[0] - b[0])
    .slice(0, topN)
    .map(([h]) => h);
}

/**
 * Transparent confidence score (0..95):
 * - 50% sample volume (saturates ~18 events)
 * - 25% distinct days observed (saturates at 7+ days)
 * - 25% pattern stability (lower CV = higher confidence)
 */
function computeConfidence(
  sampleCount: number,
  observedDays: number,
  cv: number | null
): number {
  if (sampleCount === 0) return 15; // Physiological baseline only
  const sampleScore = 50 * (1 - Math.exp(-sampleCount / 7.5));
  const daysScore = 25 * Math.min(1, observedDays / 7);
  let stabilityScore = 10;
  if (cv !== null && sampleCount >= 3) {
    stabilityScore = 25 * clamp(1 - cv * 0.75, 0.2, 1);
  }
  return Math.round(clamp(sampleScore + daysScore + stabilityScore, 15, 95));
}

export function computeDogPrediction(
  dog: RealDogSlug,
  profile: DogBioProfile,
  allLogs: PatitasLog[],
  nowMs: number
): DogPredictionReport {
  const dogLogs = allLogs
    .filter((l) => l.dog_slug === dog)
    .sort((a, b) => new Date(a.occurred_at).getTime() - new Date(b.occurred_at).getTime());

  const priors = getPhysiologyPriors(dog, profile);
  const { stage: lifeStage, label: lifeStageLabel } = getLifeStage(profile.age_months || 24);
  const observedDays = new Set(
    dogLogs.map((l) => getMxDateKey(new Date(l.occurred_at).getTime()))
  ).size;

  const pipiLogs = dogLogs.filter((l) => l.event_type === "pipi");
  const popoLogs = dogLogs.filter((l) => l.event_type === "popo");
  const comidaLogs = dogLogs.filter((l) => l.event_type === "comida");

  const pipiTs = pipiLogs.map((l) => new Date(l.occurred_at).getTime());
  const popoTs = popoLogs.map((l) => new Date(l.occurred_at).getTime());
  const comidaTs = comidaLogs.map((l) => new Date(l.occurred_at).getTime());

  const currentMxHour = getMxHourFloat(nowMs);
  const isNight = currentMxHour >= 22.5 || currentMxHour < 6.5;

  // --- 1. PIPÍ PREDICTION ---
  const pipiStats = computeIntervalStats(pipiTs, 0.35, 13.0, nowMs);
  const pipiPersonalWeight = Math.min(0.85, pipiStats.count / 10);
  let pipiExpectedH =
    pipiStats.medianHours !== null
      ? priors.pipiHours * (1 - pipiPersonalWeight) + pipiStats.medianHours * pipiPersonalWeight
      : priors.pipiHours;

  if (isNight) {
    pipiExpectedH *= 1.35; // Overnight sleep holding factor
  }

  const lastPipiMs = pipiTs.length > 0 ? pipiTs[pipiTs.length - 1] : null;
  const pipiNextAtMs = lastPipiMs ? lastPipiMs + pipiExpectedH * 3600000 : nowMs + 60 * 60000;
  const pipiMinutesUntil = Math.round((pipiNextAtMs - nowMs) / 60000);
  const pipiRatio = lastPipiMs ? (nowMs - lastPipiMs) / (pipiExpectedH * 3600000) : 0.45;
  const pipiProb = Math.round(clamp(100 / (1 + Math.exp(-5.2 * (pipiRatio - 0.85))), 5, 98));
  const pipiStatus: PredictionStatus =
    pipiMinutesUntil <= 0 || pipiProb >= 80
      ? "urgente"
      : pipiMinutesUntil <= 45 || pipiProb >= 55
      ? "pronto"
      : "ok";
  const pipiConf = computeConfidence(pipiTs.length, observedDays, pipiStats.cv);

  const pipiReason =
    pipiStats.count >= 2
      ? `Intervalo aprendido: ~${pipiExpectedH.toFixed(1)} h (${pipiTs.length} registros + factor edad)`
      : `Estimado base por raza y edad (${formatAgeLabel(profile.age_months)}): ~${pipiExpectedH.toFixed(1)} h`;

  // --- 2. POPÓ PREDICTION (with Gastrocolic Reflex + Consistency) ---
  const popoStats = computeIntervalStats(popoTs, 2.0, 34.0, nowMs);
  const popoPersonalWeight = Math.min(0.82, popoStats.count / 8);
  let popoExpectedH =
    popoStats.medianHours !== null
      ? priors.popoHours * (1 - popoPersonalWeight) + popoStats.medianHours * popoPersonalWeight
      : priors.popoHours;

  const lastPopoLog = popoLogs.length > 0 ? popoLogs[popoLogs.length - 1] : null;
  const lastPopoMs = lastPopoLog ? new Date(lastPopoLog.occurred_at).getTime() : null;
  const lastComidaMs = comidaTs.length > 0 ? comidaTs[comidaTs.length - 1] : null;

  let popoHealthAlert: string | null = null;
  if (lastPopoLog && (lastPopoLog.consistency === "blando" || lastPopoLog.consistency === "liquido")) {
    popoExpectedH *= 0.8;
    popoHealthAlert =
      lastPopoLog.consistency === "liquido"
        ? "Último popó líquido: vigilar hidratación y evitar premios."
        : "Último popó blando: observar la siguiente evacuación.";
  }

  let popoNextAtMs = lastPopoMs ? lastPopoMs + popoExpectedH * 3600000 : nowMs + 3 * 3600000;
  let gastrocolicActive = false;
  let popoReason =
    popoStats.count >= 2
      ? `Ciclo digestivo aprendido: ~${popoExpectedH.toFixed(1)} h (${popoTs.length} registros)`
      : `Estimado digestivo por raza y edad: ~${popoExpectedH.toFixed(1)} h`;

  // Check gastrocolic reflex: ate 10..gastroWindow mins ago, no poop since eating, and > 3h since last poop
  if (lastComidaMs) {
    const minsSinceMeal = (nowMs - lastComidaMs) / 60000;
    const poopedAfterMeal = lastPopoMs !== null && lastPopoMs > lastComidaMs;
    const hoursSincePopo = lastPopoMs ? (nowMs - lastPopoMs) / 3600000 : 12;

    if (
      !poopedAfterMeal &&
      minsSinceMeal >= 5 &&
      minsSinceMeal <= priors.gastrocolicWindowMaxMin &&
      hoursSincePopo >= 3.0
    ) {
      gastrocolicActive = true;
      const reflexTargetMs = lastComidaMs + priors.gastrocolicDelayMin * 60000;
      popoNextAtMs = Math.min(popoNextAtMs, Math.max(nowMs + 5 * 60000, reflexTargetMs));
      popoReason = `Reflejo gastrocólico activo: comió hace ${Math.round(minsSinceMeal)} min (ventana ideal para popó).`;
    }
  }

  const popoMinutesUntil = Math.round((popoNextAtMs - nowMs) / 60000);
  const popoBaseRatio = lastPopoMs ? (nowMs - lastPopoMs) / (popoExpectedH * 3600000) : 0.4;
  let popoProb = Math.round(clamp(100 / (1 + Math.exp(-4.8 * (popoBaseRatio - 0.85))), 5, 96));
  if (gastrocolicActive) {
    popoProb = Math.max(popoProb, 76);
  }
  const popoStatus: PredictionStatus =
    gastrocolicActive || popoMinutesUntil <= 0 || popoProb >= 80
      ? "urgente"
      : popoMinutesUntil <= 75 || popoProb >= 55
      ? "pronto"
      : "ok";
  const popoConf = computeConfidence(popoTs.length, observedDays, popoStats.cv);

  // --- 3. COMIDA PREDICTION ---
  const baseTargets =
    profile.target_meal_hours && profile.target_meal_hours.length > 0
      ? [...profile.target_meal_hours].sort((a, b) => a - b)
      : dog === "abi"
      ? [7.5, 17.5, 21.0]
      : [7.5, 18.5];

  // Blend each target slot with actual historical meal hours near that slot
  const learnedSlots = baseTargets.map((targetH) => {
    const near: { value: number; weight: number }[] = [];
    for (const ms of comidaTs) {
      const h = getMxHourFloat(ms);
      if (Math.abs(h - targetH) <= 2.5) {
        const ageDays = Math.max(0, (nowMs - ms) / 86400000);
        near.push({ value: h, weight: Math.exp(-ageDays / 10) });
      }
    }
    if (near.length === 0) return targetH;
    const w = Math.min(0.75, near.length / 6);
    return targetH * (1 - w) + weightedMedian(near) * w;
  });

  const todayKey = getMxDateKey(nowMs);
  const todaysMealsH = comidaTs
    .filter((ms) => getMxDateKey(ms) === todayKey)
    .map((ms) => getMxHourFloat(ms));

  // Find next unfulfilled meal slot today, or tomorrow's first slot
  let nextSlotH: number | null = null;
  let isTomorrow = false;
  for (const slotH of learnedSlots) {
    const alreadyFedSlot = todaysMealsH.some((mh) => Math.abs(mh - slotH) <= 2.2);
    if (!alreadyFedSlot && slotH >= currentMxHour - 1.5) {
      nextSlotH = slotH;
      break;
    }
  }
  if (nextSlotH === null) {
    nextSlotH = learnedSlots[0];
    isTomorrow = true;
  }

  const diffHoursToMeal = isTomorrow
    ? 24 - currentMxHour + nextSlotH
    : nextSlotH - currentMxHour;
  const comidaMinutesUntil = Math.round(diffHoursToMeal * 60);
  const comidaNextAtMs = nowMs + comidaMinutesUntil * 60000;
  const comidaProb = Math.round(
    clamp(100 - Math.max(0, comidaMinutesUntil) * 0.55, 10, 98)
  );
  const comidaStatus: PredictionStatus =
    comidaMinutesUntil <= 0
      ? "urgente"
      : comidaMinutesUntil <= 45
      ? "pronto"
      : "ok";
  const comidaStats = computeIntervalStats(comidaTs, 2.0, 20.0, nowMs);
  const comidaConf = computeConfidence(comidaTs.length, observedDays, comidaStats.cv);
  const comidaReason = `${profile.portion_grams} g · Toma esperada ~${formatHourFloat(nextSlotH)} (${profile.meals_per_day} tomas/día)`;

  // --- 4. OVERALL CONFIDENCE & INSIGHTS ---
  const overallConfidence = Math.round(pipiConf * 0.4 + popoConf * 0.35 + comidaConf * 0.25);
  const confidenceStage: DogPredictionReport["confidenceStage"] =
    overallConfidence >= 75
      ? "Experto"
      : overallConfidence >= 40
      ? "Aprendiendo patrones"
      : "Calibrando";

  const insights: ExpertInsight[] = [];

  if (gastrocolicActive) {
    insights.push({
      tone: "alert",
      title: "Ventana activa de popó (post-comida)",
      detail: popoReason,
    });
  }
  if (popoHealthAlert) {
    insights.push({
      tone: "warn",
      title: "Vigilancia digestiva",
      detail: popoHealthAlert,
    });
  }
  if (pipiStatus === "urgente") {
    insights.push({
      tone: "alert",
      title: "Hora probable de pipí",
      detail: `Superó su ventana estimada de ~${pipiExpectedH.toFixed(1)} h.`,
    });
  }
  // High pipi frequency check (last 24h)
  const pipisLast24h = pipiTs.filter((ms) => nowMs - ms <= 24 * 3600000).length;
  if (pipisLast24h >= 7) {
    insights.push({
      tone: "warn",
      title: `Frecuencia alta de pipí (${pipisLast24h} en 24 h)`,
      detail: "Observa si está tomando más agua de lo normal o si hace poquito varias veces.",
    });
  }

  insights.push({
    tone: "info",
    title: `Factor edad: ${lifeStageLabel} (${formatAgeLabel(profile.age_months)})`,
    detail: priors.ageAdvice,
  });

  const breedTips =
    dog === "abi"
      ? [
          "Usa pechera (nunca collar) para proteger su tráquea.",
          `Porción sugerida: ${profile.portion_grams} g × ${profile.meals_per_day} tomas para evitar bajas de azúcar.`,
          "Abrígala en noches frías y mantén cuidado dental 3× semana.",
        ]
      : [
          `Porción estricta de ${profile.portion_grams} g × ${profile.meals_per_day} tomas; vigila que no se coma lo de Abi.`,
          "Paseos cortos en horarios frescos (raza braquicéfala), siempre con pechera.",
          "Limpia y seca bien pliegues faciales y lagrimales cada 1–2 días.",
        ];

  return {
    dog,
    lifeStage,
    lifeStageLabel,
    ageSummary: formatAgeLabel(profile.age_months),
    overallConfidence,
    confidenceStage,
    observedDays,
    totalSamples: dogLogs.length,
    pipi: {
      eventType: "pipi",
      status: pipiStatus,
      nextAtMs: pipiNextAtMs,
      minutesUntil: pipiMinutesUntil,
      probabilityNow: pipiProb,
      confidence: pipiConf,
      sampleCount: pipiTs.length,
      avgIntervalHours: Number(pipiExpectedH.toFixed(1)),
      peakHours: detectPeakHours(pipiTs),
      lastAtIso: pipiLogs.length > 0 ? pipiLogs[pipiLogs.length - 1].occurred_at : null,
      reason: pipiReason,
    },
    popo: {
      eventType: "popo",
      status: popoStatus,
      nextAtMs: popoNextAtMs,
      minutesUntil: popoMinutesUntil,
      probabilityNow: popoProb,
      confidence: popoConf,
      sampleCount: popoTs.length,
      avgIntervalHours: Number(popoExpectedH.toFixed(1)),
      peakHours: detectPeakHours(popoTs),
      lastAtIso: lastPopoLog ? lastPopoLog.occurred_at : null,
      reason: popoReason,
      gastrocolicActive,
      healthAlert: popoHealthAlert,
    },
    comida: {
      eventType: "comida",
      status: comidaStatus,
      nextAtMs: comidaNextAtMs,
      minutesUntil: comidaMinutesUntil,
      probabilityNow: comidaProb,
      confidence: comidaConf,
      sampleCount: comidaTs.length,
      avgIntervalHours: Number((24 / Math.max(1, profile.meals_per_day)).toFixed(1)),
      peakHours: detectPeakHours(comidaTs),
      lastAtIso: comidaLogs.length > 0 ? comidaLogs[comidaLogs.length - 1].occurred_at : null,
      reason: comidaReason,
    },
    insights,
    breedTips,
  };
}
