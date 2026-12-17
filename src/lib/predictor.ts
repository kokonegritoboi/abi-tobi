import {
  ActivityLevel,
  DogBioProfile,
  LifeStage,
  PatitasLog,
  RealDogSlug,
} from "@/lib/types";

export type PredictionStatus = "ok" | "pronto" | "urgente";

export interface SleepSummary {
  isSleeping: boolean;
  sleepingSinceIso: string | null;
  sleepingMinutes: number;
  sleepTodayHours: number;
  lastWakeAtMs: number | null;
  lastSleepDurationMin: number | null;
  postWakeReflexActive: boolean;
}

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
  postWakeActive?: boolean;
  smallVoidPattern?: boolean;
  sessionsLast24h?: number;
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
  sleep: SleepSummary;
  pipi: EventPrediction;
  popo: EventPrediction;
  comida: EventPrediction;
  insights: ExpertInsight[];
  breedTips: string[];
}

interface SleepSession {
  startMs: number;
  endMs: number;
  ongoing: boolean;
  startIso: string;
}

interface PipiSession {
  startMs: number;
  endMs: number;
  count: number;
  hasPoquito: boolean;
  allPoquito: boolean;
  lastConsistency: PatitasLog["consistency"];
  lastIso: string;
}

const MX_TZ = "America/Mexico_City";
const CLUSTER_WINDOW_MS = 20 * 60000; // 20 min: agrupamiento de micciones pequeñas / marcaje
const MAX_AUTO_SLEEP_MS = 14 * 3600000; // 14 h max seguridad si olvidan marcar "Despertó"

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function getMxHourFloat(ms: number): number {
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

function getMxStartOfDayMs(nowMs: number): number {
  const key = getMxDateKey(nowMs);
  return new Date(`${key}T00:00:00-06:00`).getTime();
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

  if (age < 12) {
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

  if (weight < 3.5) {
    pipiBase *= 0.92;
  } else if (weight > 9.5) {
    pipiBase *= 1.06;
  }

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

function deriveSleepSessions(dogLogs: PatitasLog[], nowMs: number): SleepSession[] {
  const sessions: SleepSession[] = [];
  let openStartMs: number | null = null;
  let openStartIso: string | null = null;

  for (const log of dogLogs) {
    const ts = new Date(log.occurred_at).getTime();
    if (log.event_type === "sueno_inicio") {
      if (openStartMs !== null && ts > openStartMs) {
        sessions.push({
          startMs: openStartMs,
          endMs: Math.min(ts, openStartMs + MAX_AUTO_SLEEP_MS),
          ongoing: false,
          startIso: openStartIso!,
        });
      }
      openStartMs = ts;
      openStartIso = log.occurred_at;
    } else if (log.event_type === "sueno_fin") {
      if (openStartMs !== null && ts >= openStartMs) {
        sessions.push({
          startMs: openStartMs,
          endMs: Math.min(ts, openStartMs + MAX_AUTO_SLEEP_MS),
          ongoing: false,
          startIso: openStartIso!,
        });
        openStartMs = null;
        openStartIso = null;
      }
    } else if (
      openStartMs !== null &&
      ts > openStartMs + 60000 &&
      (log.event_type === "pipi" ||
        log.event_type === "popo" ||
        log.event_type === "comida" ||
        log.event_type === "agua")
    ) {
      // Any awake bathroom/meal log implicitly ends an open sleep session
      sessions.push({
        startMs: openStartMs,
        endMs: Math.min(ts, openStartMs + MAX_AUTO_SLEEP_MS),
        ongoing: false,
        startIso: openStartIso!,
      });
      openStartMs = null;
      openStartIso = null;
    }
  }

  if (openStartMs !== null && openStartIso !== null) {
    const elapsed = nowMs - openStartMs;
    if (elapsed >= 0 && elapsed <= MAX_AUTO_SLEEP_MS) {
      sessions.push({
        startMs: openStartMs,
        endMs: nowMs,
        ongoing: true,
        startIso: openStartIso,
      });
    } else if (elapsed > MAX_AUTO_SLEEP_MS) {
      sessions.push({
        startMs: openStartMs,
        endMs: openStartMs + MAX_AUTO_SLEEP_MS,
        ongoing: false,
        startIso: openStartIso,
      });
    }
  }

  return sessions;
}

function getSleepOverlapMs(sessions: SleepSession[], startMs: number, endMs: number): number {
  let overlap = 0;
  for (const s of sessions) {
    const lo = Math.max(startMs, s.startMs);
    const hi = Math.min(endMs, s.endMs);
    if (hi > lo) overlap += hi - lo;
  }
  return overlap;
}

/** Cluster pipi logs within 20 min into single voiding sessions */
function clusterPipiLogs(pipiLogs: PatitasLog[]): PipiSession[] {
  const sessions: PipiSession[] = [];
  for (const log of pipiLogs) {
    const ts = new Date(log.occurred_at).getTime();
    const isPoquito = log.consistency === "poquito";
    const prev = sessions[sessions.length - 1];
    if (prev && ts - prev.endMs <= CLUSTER_WINDOW_MS) {
      prev.endMs = ts;
      prev.count += 1;
      prev.hasPoquito = prev.hasPoquito || isPoquito;
      prev.allPoquito = prev.allPoquito && isPoquito;
      prev.lastConsistency = log.consistency;
      prev.lastIso = log.occurred_at;
    } else {
      sessions.push({
        startMs: ts,
        endMs: ts,
        count: 1,
        hasPoquito: isPoquito,
        allPoquito: isPoquito,
        lastConsistency: log.consistency,
        lastIso: log.occurred_at,
      });
    }
  }
  return sessions;
}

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
  nowMs: number,
  sleepSessions: SleepSession[] = []
): { medianHours: number | null; count: number; cv: number | null } {
  if (timestampsMs.length < 2) {
    return { medianHours: null, count: 0, cv: null };
  }
  const sorted = [...timestampsMs].sort((a, b) => a - b);
  const intervals: { value: number; weight: number }[] = [];

  for (let i = 1; i < sorted.length; i++) {
    const rawDiffMs = sorted[i] - sorted[i - 1];
    const sleepOverlapMs =
      sleepSessions.length > 0 ? getSleepOverlapMs(sleepSessions, sorted[i - 1], sorted[i]) : 0;
    // Subtract 65% of logged sleep time to isolate awake holding intervals
    const awakeEffectiveMs = Math.max(0, rawDiffMs - sleepOverlapMs * 0.65);
    const diffH = awakeEffectiveMs / 3600000;

    if (diffH >= minHours && diffH <= maxHours) {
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

function computeConfidence(
  sampleCount: number,
  observedDays: number,
  cv: number | null
): number {
  if (sampleCount === 0) return 15;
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

  // --- 0. SLEEP ANALYSIS ---
  const sleepSessions = deriveSleepSessions(dogLogs, nowMs);
  const activeSleep = sleepSessions.find((s) => s.ongoing) || null;
  const closedSleeps = sleepSessions.filter((s) => !s.ongoing && s.endMs - s.startMs >= 5 * 60000);
  const lastClosedSleep = closedSleeps.length > 0 ? closedSleeps[closedSleeps.length - 1] : null;

  const todayStartMs = getMxStartOfDayMs(nowMs);
  const sleepTodayMs = getSleepOverlapMs(sleepSessions, todayStartMs, nowMs);
  const sleepTodayHours = Number((sleepTodayMs / 3600000).toFixed(1));

  const pipiSessions = clusterPipiLogs(pipiLogs);
  const pipiSessionTs = pipiSessions.map((s) => s.endMs);
  const pipiRawTs = pipiLogs.map((l) => new Date(l.occurred_at).getTime());
  const popoTs = popoLogs.map((l) => new Date(l.occurred_at).getTime());
  const comidaTs = comidaLogs.map((l) => new Date(l.occurred_at).getTime());

  const lastPipiSession = pipiSessions.length > 0 ? pipiSessions[pipiSessions.length - 1] : null;
  const lastPipiMs = lastPipiSession ? lastPipiSession.endMs : null;

  const isSleeping = activeSleep !== null;
  const sleepingMinutes = activeSleep
    ? Math.max(1, Math.round((nowMs - activeSleep.startMs) / 60000))
    : 0;
  const lastWakeAtMs = lastClosedSleep ? lastClosedSleep.endMs : null;
  const lastSleepDurationMin = lastClosedSleep
    ? Math.round((lastClosedSleep.endMs - lastClosedSleep.startMs) / 60000)
    : null;

  // Post-wake bladder reflex: woke up <= 35 min ago after >= 25 min sleep, no pipi since waking, and >= 45 min since last pipi
  const postWakeReflexActive =
    !isSleeping &&
    lastWakeAtMs !== null &&
    lastSleepDurationMin !== null &&
    lastSleepDurationMin >= 25 &&
    nowMs - lastWakeAtMs >= 0 &&
    nowMs - lastWakeAtMs <= 35 * 60000 &&
    (lastPipiMs === null || lastPipiMs < lastWakeAtMs) &&
    (lastPipiMs === null || nowMs - lastPipiMs >= 45 * 60000);

  const sleepSummary: SleepSummary = {
    isSleeping,
    sleepingSinceIso: activeSleep ? activeSleep.startIso : null,
    sleepingMinutes,
    sleepTodayHours,
    lastWakeAtMs,
    lastSleepDurationMin,
    postWakeReflexActive,
  };

  const currentMxHour = getMxHourFloat(nowMs);
  const isNight = currentMxHour >= 22.5 || currentMxHour < 6.5;

  // --- 1. PIPÍ PREDICTION (Clustered Sessions + Sleep Factor + Partial Voiding) ---
  const pipiStats = computeIntervalStats(pipiSessionTs, 0.4, 13.0, nowMs, sleepSessions);
  const pipiPersonalWeight = Math.min(0.85, pipiStats.count / 10);
  let pipiExpectedH =
    pipiStats.medianHours !== null
      ? priors.pipiHours * (1 - pipiPersonalWeight) + pipiStats.medianHours * pipiPersonalWeight
      : priors.pipiHours;

  const lastWasPoquito = lastPipiSession?.lastConsistency === "poquito";
  if (lastWasPoquito && !isSleeping) {
    // Partial empty: bladder wasn't fully emptied, next pee comes sooner
    pipiExpectedH *= 0.72;
  }

  if (isSleeping) {
    pipiExpectedH *= 1.75; // Active sleep ADH/vasopressin bladder holding factor
  } else if (isNight) {
    pipiExpectedH *= 1.35; // Overnight holding factor
  }

  // Also add any sleep that occurred since last pipi (awake-equivalent holding)
  const sleepSinceLastPipiMs =
    lastPipiMs !== null && !isSleeping ? getSleepOverlapMs(sleepSessions, lastPipiMs, nowMs) : 0;
  let pipiNextAtMs = lastPipiMs
    ? lastPipiMs + pipiExpectedH * 3600000 + sleepSinceLastPipiMs * 0.5
    : nowMs + 60 * 60000;

  let pipiReason =
    pipiStats.count >= 2
      ? `Intervalo aprendido: ~${pipiExpectedH.toFixed(1)} h (${pipiSessions.length} sesiones + edad/sueño)`
      : `Estimado base por raza y edad (${formatAgeLabel(profile.age_months)}): ~${pipiExpectedH.toFixed(1)} h`;

  if (isSleeping) {
    pipiReason = `Durmiendo hace ${sleepingMinutes} min · Retención de sueño activa (alertas pausadas).`;
  } else if (postWakeReflexActive && lastWakeAtMs !== null && lastSleepDurationMin !== null) {
    const minsSinceWake = Math.max(0, Math.round((nowMs - lastWakeAtMs) / 60000));
    const wakeTargetMs = lastWakeAtMs + 12 * 60000;
    pipiNextAtMs = Math.min(pipiNextAtMs, Math.max(nowMs + 3 * 60000, wakeTargetMs));
    pipiReason = `Reflejo post-sueño: despertó hace ${minsSinceWake} min (durmió ${lastSleepDurationMin} min) · Ventana ideal para pipí.`;
  } else if (lastWasPoquito) {
    pipiReason = `Último pipí fue poquito (vaciado parcial): próxima salida antes (~${pipiExpectedH.toFixed(1)} h).`;
  }

  const pipiMinutesUntil = Math.round((pipiNextAtMs - nowMs) / 60000);
  const pipiRatio = lastPipiMs ? (nowMs - lastPipiMs) / Math.max(1800000, pipiNextAtMs - lastPipiMs) : 0.45;
  let pipiProb = Math.round(clamp(100 / (1 + Math.exp(-5.2 * (pipiRatio - 0.85))), 5, 98));
  if (isSleeping) {
    pipiProb = Math.min(pipiProb, 35);
  } else if (postWakeReflexActive) {
    pipiProb = Math.max(pipiProb, 82);
  }

  const pipiStatus: PredictionStatus = isSleeping
    ? sleepingMinutes >= 540
      ? "pronto"
      : "ok"
    : postWakeReflexActive || pipiMinutesUntil <= 0 || pipiProb >= 80
    ? "urgente"
    : pipiMinutesUntil <= 45 || pipiProb >= 55
    ? "pronto"
    : "ok";

  const pipiConf = computeConfidence(pipiSessions.length, observedDays, pipiStats.cv);

  // Small-void / cluster pattern analysis (24h)
  const sessionsLast24h = pipiSessions.filter((s) => nowMs - s.endMs <= 24 * 3600000).length;
  const rawPipisLast24h = pipiRawTs.filter((ms) => nowMs - ms <= 24 * 3600000).length;
  const poquitoLast24h = pipiLogs.filter(
    (l) => nowMs - new Date(l.occurred_at).getTime() <= 24 * 3600000 && l.consistency === "poquito"
  ).length;
  const clusterMergesTotal = pipiLogs.length - pipiSessions.length;
  const smallVoidPattern =
    poquitoLast24h >= 2 ||
    rawPipisLast24h - sessionsLast24h >= 2 ||
    clusterMergesTotal >= 2 ||
    (pipiStats.medianHours !== null && pipiStats.medianHours <= 1.75);

  // --- 2. POPÓ PREDICTION (with Gastrocolic Reflex + Sleep + Consistency) ---
  const popoStats = computeIntervalStats(popoTs, 2.0, 34.0, nowMs, sleepSessions);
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

  if (isSleeping) {
    popoReason = `Durmiendo hace ${sleepingMinutes} min · Ciclo digestivo en reposo.`;
  } else {
    // Gastrocolic reflex after meal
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

    // Long-sleep wake nudge (e.g. morning wake after >= 4h sleep and > 6h since last popo)
    if (
      !gastrocolicActive &&
      lastWakeAtMs !== null &&
      lastSleepDurationMin !== null &&
      lastSleepDurationMin >= 240 &&
      nowMs - lastWakeAtMs <= 45 * 60000 &&
      (lastPopoMs === null || (nowMs - lastPopoMs) / 3600000 >= 6.0)
    ) {
      const morningPopoTarget = lastWakeAtMs + 25 * 60000;
      popoNextAtMs = Math.min(popoNextAtMs, Math.max(nowMs + 5 * 60000, morningPopoTarget));
      popoReason = `Despertó de sueño largo (${Math.round(lastSleepDurationMin / 60)} h): ventana matutina de popó.`;
    }
  }

  const popoMinutesUntil = Math.round((popoNextAtMs - nowMs) / 60000);
  const popoBaseRatio = lastPopoMs ? (nowMs - lastPopoMs) / (popoExpectedH * 3600000) : 0.4;
  let popoProb = Math.round(clamp(100 / (1 + Math.exp(-4.8 * (popoBaseRatio - 0.85))), 5, 96));
  if (isSleeping) {
    popoProb = Math.min(popoProb, 25);
  } else if (gastrocolicActive) {
    popoProb = Math.max(popoProb, 76);
  }
  const popoStatus: PredictionStatus = isSleeping
    ? "ok"
    : gastrocolicActive || popoMinutesUntil <= 0 || popoProb >= 80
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

  if (isSleeping) {
    insights.push({
      tone: "info",
      title: `Durmiendo ahora (${sleepingMinutes} min)`,
      detail: `Retención urinaria extendida por sueño; alertas de baño pausadas hasta que despierte. Sueño hoy: ${sleepTodayHours} h.`,
    });
  } else if (postWakeReflexActive) {
    insights.push({
      tone: "alert",
      title: "Ventana inmediata de pipí (post-sueño)",
      detail: pipiReason,
    });
  }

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
  if (pipiStatus === "urgente" && !postWakeReflexActive) {
    insights.push({
      tone: "alert",
      title: "Hora probable de pipí",
      detail: `Superó su ventana estimada de ~${pipiExpectedH.toFixed(1)} h.`,
    });
  }

  // Nuanced pipi frequency insight (distinguishing small-void / cluster pattern vs abnormal spike)
  if (sessionsLast24h >= 7 || rawPipisLast24h >= 8) {
    const avgDailySessions = observedDays > 0 ? pipiSessions.length / observedDays : sessionsLast24h;
    const isAbnormalSpike = observedDays >= 3 && sessionsLast24h >= avgDailySessions * 1.45;
    if (smallVoidPattern && !isAbnormalSpike) {
      insights.push({
        tone: "info",
        title: `Micciones frecuentes en poca cantidad (${sessionsLast24h} sesiones · ${rawPipisLast24h} registros en 24 h)`,
        detail:
          "Hace poquito varias veces (vaciado parcial/marcaje). El predictor agrupa registros cercanos (<20 min) y calibra su ritmo sin falsas alarmas.",
      });
    } else {
      insights.push({
        tone: "warn",
        title: `Frecuencia alta de pipí (${sessionsLast24h} sesiones en 24 h)`,
        detail:
          "Por encima de su promedio habitual; observa si tomó más agua de lo normal o si hace poquito varias veces.",
      });
    }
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
    sleep: sleepSummary,
    pipi: {
      eventType: "pipi",
      status: pipiStatus,
      nextAtMs: pipiNextAtMs,
      minutesUntil: pipiMinutesUntil,
      probabilityNow: pipiProb,
      confidence: pipiConf,
      sampleCount: pipiSessions.length,
      avgIntervalHours: Number(pipiExpectedH.toFixed(1)),
      peakHours: detectPeakHours(pipiSessionTs),
      lastAtIso: lastPipiSession ? lastPipiSession.lastIso : null,
      reason: pipiReason,
      postWakeActive: postWakeReflexActive,
      smallVoidPattern,
      sessionsLast24h,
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
