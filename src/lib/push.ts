import webpush from "web-push";
import { createClient } from "@supabase/supabase-js";
import {
  DEFAULT_DOG_PROFILES,
  DOG_PROFILES,
  DogProfilesMap,
  PatitasLog,
  RealDogSlug,
} from "@/lib/types";
import { computeDogPrediction, getMxHourFloat } from "@/lib/predictor";

export interface PushPayload {
  title: string;
  body: string;
  tag: string;
  url?: string;
}

export interface StoredSubscription {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  member_name: string;
  enabled: boolean;
}

export function getServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  return createClient(url, key, { auth: { persistSession: false } });
}

export function configureWebPush(): boolean {
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:kokonegritoboi@gmail.com";
  if (!pub || !priv) return false;
  webpush.setVapidDetails(subject, pub, priv);
  return true;
}

export async function sendPushToSubscriptions(
  subs: StoredSubscription[],
  payload: PushPayload
): Promise<{ sent: number; pruned: number; failed: number }> {
  if (!configureWebPush() || subs.length === 0) {
    return { sent: 0, pruned: 0, failed: 0 };
  }
  const sb = getServerSupabase();
  let sent = 0;
  let pruned = 0;
  let failed = 0;

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          JSON.stringify(payload),
          { TTL: 1800, urgency: "high" }
        );
        sent += 1;
      } catch (err: unknown) {
        const statusCode =
          typeof err === "object" && err !== null && "statusCode" in err
            ? Number((err as { statusCode?: number }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          await sb.from("patitas_push_subscriptions").delete().eq("endpoint", sub.endpoint);
          pruned += 1;
        } else {
          console.error("WebPush send error:", err);
          failed += 1;
        }
      }
    })
  );

  return { sent, pruned, failed };
}

interface CandidateAlert {
  dedupKey: string;
  dog: RealDogSlug;
  eventType: "pipi" | "popo" | "comida";
  windowType: "post_wake" | "pre_10m" | "due_overdue" | "gastrocolic" | "pre_15m";
  payload: PushPayload;
}

/**
 * Evaluates smart notification windows for Abi & Tobi:
 * - Quiet hours: 23:30 - 06:30 MX time (no routine notifications)
 * - Sleeping dog: suppresses pipi/popo alerts while marked sleeping
 * - Pipi: post-wake reflex (immediate), 10 min before (2..15m), overdue once (-10..-45m)
 * - Popo: gastrocolic reflex post-meal (<=18m), 15 min before (3..18m)
 * - Comida: 15 min before (3..18m)
 */
export async function evaluateAndDispatchPushAlerts(nowMs = Date.now()) {
  const mxHour = getMxHourFloat(nowMs);
  const inQuietHours = mxHour >= 23.5 || mxHour < 6.5;
  if (inQuietHours) {
    return { skipped: "quiet_hours", sent: 0, candidates: 0 };
  }

  const sb = getServerSupabase();

  const { data: subsData } = await sb
    .from("patitas_push_subscriptions")
    .select("id, endpoint, p256dh, auth, member_name, enabled")
    .eq("enabled", true);

  const subs = (subsData || []) as StoredSubscription[];
  if (subs.length === 0) {
    return { skipped: "no_subscriptions", sent: 0, candidates: 0 };
  }

  const sinceIso = new Date(nowMs - 14 * 86400000).toISOString();
  const [logsRes, settingsRes] = await Promise.all([
    sb
      .from("patitas_logs")
      .select("*")
      .gte("occurred_at", sinceIso)
      .order("occurred_at", { ascending: true }),
    sb.from("patitas_settings").select("*").eq("id", "casa").maybeSingle(),
  ]);

  const logs = (logsRes.data || []) as PatitasLog[];
  const profiles: DogProfilesMap = {
    abi: { ...DEFAULT_DOG_PROFILES.abi, ...(settingsRes.data?.dog_profiles?.abi || {}) },
    tobi: { ...DEFAULT_DOG_PROFILES.tobi, ...(settingsRes.data?.dog_profiles?.tobi || {}) },
  };

  const candidates: CandidateAlert[] = [];

  for (const dog of ["abi", "tobi"] as RealDogSlug[]) {
    const dogName = DOG_PROFILES[dog].name;
    const report = computeDogPrediction(dog, profiles[dog], logs, nowMs);

    // 1. PIPÍ windows (suppressed while sleeping)
    if (!report.sleep.isSleeping) {
      const anchor = report.pipi.lastAtIso || "none";
      if (report.pipi.postWakeActive && report.sleep.lastWakeAtMs) {
        const wakeKey = new Date(report.sleep.lastWakeAtMs).toISOString().slice(0, 16);
        candidates.push({
          dedupKey: `${dog}:pipi:post_wake:${wakeKey}`,
          dog,
          eventType: "pipi",
          windowType: "post_wake",
          payload: {
            title: `${dogName} despertó · Hora de pipí`,
            body: `Durmió ${report.sleep.lastSleepDurationMin ?? 30} min. Ventana ideal para sacarlo en los próximos 10 min.`,
            tag: `${dog}-pipi-wake`,
            url: "/",
          },
        });
      } else if (report.pipi.minutesUntil >= 2 && report.pipi.minutesUntil <= 15) {
        candidates.push({
          dedupKey: `${dog}:pipi:pre_10m:${anchor}`,
          dog,
          eventType: "pipi",
          windowType: "pre_10m",
          payload: {
            title: `${dogName} · Pipí en ~${report.pipi.minutesUntil} min`,
            body: `Prepárate para sacarlo pronto (${report.pipi.probabilityNow}% prob.).`,
            tag: `${dog}-pipi-pre`,
            url: "/",
          },
        });
      } else if (report.pipi.minutesUntil <= -10 && report.pipi.minutesUntil >= -45) {
        candidates.push({
          dedupKey: `${dog}:pipi:due_overdue:${anchor}`,
          dog,
          eventType: "pipi",
          windowType: "due_overdue",
          payload: {
            title: `${dogName} · Pipí pendiente`,
            body: `Ya superó su ventana estimada por ${Math.abs(report.pipi.minutesUntil)} min.`,
            tag: `${dog}-pipi-due`,
            url: "/",
          },
        });
      }
    }

    // 2. POPÓ windows (suppressed while sleeping)
    if (!report.sleep.isSleeping) {
      const popoAnchor = report.popo.lastAtIso || "none";
      if (report.popo.gastrocolicActive && report.popo.minutesUntil <= 18) {
        const mealAnchor = report.comida.lastAtIso || popoAnchor;
        candidates.push({
          dedupKey: `${dog}:popo:gastrocolic:${mealAnchor}`,
          dog,
          eventType: "popo",
          windowType: "gastrocolic",
          payload: {
            title: `${dogName} · Ventana de popó post-comida`,
            body: report.popo.reason,
            tag: `${dog}-popo-gastro`,
            url: "/",
          },
        });
      } else if (report.popo.minutesUntil >= 3 && report.popo.minutesUntil <= 18) {
        candidates.push({
          dedupKey: `${dog}:popo:pre_15m:${popoAnchor}`,
          dog,
          eventType: "popo",
          windowType: "pre_15m",
          payload: {
            title: `${dogName} · Popó en ~${report.popo.minutesUntil} min`,
            body: `Ventana digestiva próxima (${report.popo.probabilityNow}% prob.).`,
            tag: `${dog}-popo-pre`,
            url: "/",
          },
        });
      }
    }

    // 3. COMIDA window (15 min before)
    if (report.comida.minutesUntil >= 3 && report.comida.minutesUntil <= 18) {
      const slotDateKey = new Date(report.comida.nextAtMs).toISOString().slice(0, 13);
      candidates.push({
        dedupKey: `${dog}:comida:pre_15m:${slotDateKey}`,
        dog,
        eventType: "comida",
        windowType: "pre_15m",
        payload: {
          title: `Comida de ${dogName} en ~${report.comida.minutesUntil} min`,
          body: `Porción sugerida: ${profiles[dog].portion_grams} g.`,
          tag: `${dog}-comida-pre`,
          url: "/",
        },
      });
    }
  }

  let totalSent = 0;
  let totalPruned = 0;
  const dispatched: string[] = [];

  for (const c of candidates) {
    // Atomic dedup insert: if dedup_key already exists, skip sending
    const { error: insertErr } = await sb.from("patitas_push_log").insert({
      dedup_key: c.dedupKey,
      dog_slug: c.dog,
      event_type: c.eventType,
      window_type: c.windowType,
      title: c.payload.title,
      body: c.payload.body,
    });

    if (insertErr) {
      // Unique constraint violation -> already sent for this cycle
      continue;
    }

    const res = await sendPushToSubscriptions(subs, c.payload);
    totalSent += res.sent;
    totalPruned += res.pruned;
    dispatched.push(c.dedupKey);
  }

  return {
    ok: true,
    candidates: candidates.length,
    dispatched,
    sent: totalSent,
    pruned: totalPruned,
    subscriptions: subs.length,
  };
}
