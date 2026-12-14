"use client";

import React, { useEffect, useMemo, useState, useCallback } from "react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import {
  Consistency,
  DAILY_ROUTINES,
  DEFAULT_DOG_AVATARS,
  DOG_PROFILES,
  DogAvatarConfig,
  DogAvatarsMap,
  DogSlug,
  EventType,
  PatitasLog,
  PatitasSettings,
  RoutineCheck,
  TimingMode,
} from "@/lib/types";
import { DogAvatar, MascotMood, MysteryMascot } from "@/components/DogMascots";
import DogCustomizerModal from "@/components/DogCustomizerModal";
import {
  IconBell,
  IconCheck,
  IconClock,
  IconClose,
  IconComida,
  IconComidaLight,
  IconDot,
  IconHistory,
  IconHome,
  IconPalette,
  IconPaw,
  IconPipi,
  IconPipiLight,
  IconPopo,
  IconPopoLight,
  IconSearch,
  IconShare,
  IconSoundOff,
  IconSoundOn,
  IconSparkle,
  IconStar,
  IconStreak,
  IconUser,
  IconXp,
} from "@/components/DuoIcons";
import { playDogBark, playLevelUp, playPipiPop, playSoftAlert, playSuccessChime } from "@/lib/sound";

type TabKey = "inicio" | "historial" | "rutinas" | "avisos";
const MX_TZ = "America/Mexico_City";

function getTodayDateString(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: MX_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

function getDateKey(iso: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: MX_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(iso));
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

function formatTimeMX(iso: string): string {
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: MX_TZ,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));
}

function formatTimeHHMM(date: Date): string {
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function getCurrentTimeHHMM(): string {
  return formatTimeHHMM(new Date());
}

function getOffsetTimeHHMM(minsAgo: number): string {
  return formatTimeHHMM(new Date(Date.now() - minsAgo * 60000));
}

function buildOccurredAtIso(hhmm: string): string {
  const now = new Date();
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return now.toISOString();
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0, 0);
  // If chosen time is more than 15 minutes in the future (e.g. logging 11:45pm at 12:05am), treat as yesterday
  if (target.getTime() - now.getTime() > 15 * 60000) {
    target.setDate(target.getDate() - 1);
  }
  return target.toISOString();
}

function formatDayLabel(dateKey: string, todayKey: string): string {
  if (dateKey === todayKey) return "Hoy";
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "short",
  }).format(dt);
}

function formatElapsed(iso: string | null, nowMs: number): { label: string; hours: number | null } {
  if (!iso) return { label: "Sin registro", hours: null };
  const diffMs = Math.max(0, nowMs - new Date(iso).getTime());
  const mins = Math.floor(diffMs / 60000);
  const hours = diffMs / 3600000;
  if (mins < 1) return { label: "Ahorita", hours: 0 };
  if (mins < 60) return { label: `Hace ${mins} min`, hours };
  const h = Math.floor(mins / 60);
  const remM = mins % 60;
  if (h < 24) return { label: remM > 0 ? `Hace ${h}h ${remM}m` : `Hace ${h}h`, hours };
  const days = Math.floor(h / 24);
  return { label: `Hace ${days}d ${h % 24}h`, hours };
}

function computeStreak(logs: PatitasLog[]): number {
  if (logs.length === 0) return 0;
  const uniqueDays = Array.from(new Set(logs.map((l) => getDateKey(l.occurred_at)))).sort().reverse();
  const today = getTodayDateString();
  let streak = 0;
  const cursor = new Date(`${today}T12:00:00Z`);
  for (let i = 0; i < 60; i++) {
    const key = cursor.toISOString().slice(0, 10);
    if (uniqueDays.includes(key)) {
      streak++;
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    } else if (i === 0) {
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export default function PatitasApp() {
  const [tab, setTab] = useState<TabKey>("inicio");
  const [logs, setLogs] = useState<PatitasLog[]>([]);
  const [checks, setChecks] = useState<RoutineCheck[]>([]);
  const [settings, setSettings] = useState<PatitasSettings>({
    id: "casa",
    pipi_alert_hours: 5,
    popo_alert_hours: 14,
    family_members: ["Oscar", "Mamá", "Papá", "Casa"],
    dog_avatars: DEFAULT_DOG_AVATARS,
    updated_at: new Date().toISOString(),
  });
  const [loading, setLoading] = useState(true);
  const [realtimeStatus, setRealtimeStatus] = useState<"connecting" | "live" | "offline">("connecting");
  const [currentUser, setCurrentUser] = useState<string>("Oscar");
  const [showUserPicker, setShowUserPicker] = useState(false);
  const [customMemberInput, setCustomMemberInput] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [submitting, setSubmitting] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalDog, setModalDog] = useState<DogSlug>("abi");
  const [modalType, setModalType] = useState<EventType>("pipi");
  const [modalConsistency, setModalConsistency] = useState<Consistency>("normal");
  const [modalTiming, setModalTiming] = useState<TimingMode>("ahora");
  const [modalTime, setModalTime] = useState<string>(() => getCurrentTimeHHMM());
  const [modalNotes, setModalNotes] = useState("");

  const [customizingDog, setCustomizingDog] = useState<"abi" | "tobi" | null>(null);
  const [savingAvatar, setSavingAvatar] = useState(false);

  const [filterDog, setFilterDog] = useState<"all" | DogSlug>("all");
  const [filterType, setFilterType] = useState<"all" | EventType>("all");
  const [notifPermission, setNotifPermission] = useState<string>("default");

  const todayKey = useMemo(() => getTodayDateString(), [nowMs]);

  const dogAvatars: DogAvatarsMap = useMemo(
    () => ({
      abi: { ...DEFAULT_DOG_AVATARS.abi, ...(settings.dog_avatars?.abi || {}) },
      tobi: { ...DEFAULT_DOG_AVATARS.tobi, ...(settings.dog_avatars?.tobi || {}) },
    }),
    [settings.dog_avatars]
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  useEffect(() => {
    const savedUser = localStorage.getItem("patitas_user");
    if (savedUser) setCurrentUser(savedUser);
    else setShowUserPicker(true);

    if (localStorage.getItem("patitas_sound") === "false") setSoundEnabled(false);

    if (typeof window !== "undefined") {
      if ("Notification" in window) setNotifPermission(Notification.permission);
      if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const fetchAll = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      setRealtimeStatus("offline");
      return;
    }
    try {
      const [logsRes, checksRes, settingsRes] = await Promise.all([
        supabase.from("patitas_logs").select("*").order("occurred_at", { ascending: false }).limit(120),
        supabase.from("patitas_routine_checks").select("*").eq("check_date", getTodayDateString()),
        supabase.from("patitas_settings").select("*").eq("id", "casa").maybeSingle(),
      ]);
      if (logsRes.data) setLogs(logsRes.data as PatitasLog[]);
      if (checksRes.data) setChecks(checksRes.data as RoutineCheck[]);
      if (settingsRes.data) setSettings(settingsRes.data as PatitasSettings);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const channel = supabase
      .channel("patitas-casa-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "patitas_logs" }, (payload) => {
        if (payload.eventType === "INSERT") {
          const newLog = payload.new as PatitasLog;
          setLogs((prev) => {
            if (prev.some((x) => x.id === newLog.id)) return prev;
            return [newLog, ...prev].sort(
              (a, b) => new Date(b.occurred_at).getTime() - new Date(a.occurred_at).getTime()
            );
          });
          const dogName = newLog.dog_slug === "abi" ? "Abi" : newLog.dog_slug === "tobi" ? "Tobi" : "Sin dueño";
          const evLabel =
            newLog.event_type === "pipi" ? "pipí" : newLog.event_type === "popo" ? "popó" : "comida";
          if (newLog.logged_by !== currentUser) {
            showToast(`${newLog.logged_by} registró ${evLabel} de ${dogName}`);
            playPipiPop(soundEnabled);
          }
        } else if (payload.eventType === "UPDATE") {
          const updated = payload.new as PatitasLog;
          setLogs((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
        } else if (payload.eventType === "DELETE") {
          const removedId = (payload.old as { id?: string }).id;
          if (removedId) setLogs((prev) => prev.filter((x) => x.id !== removedId));
        }
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "patitas_routine_checks" }, () => {
        supabase
          .from("patitas_routine_checks")
          .select("*")
          .eq("check_date", getTodayDateString())
          .then(({ data }) => {
            if (data) setChecks(data as RoutineCheck[]);
          });
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "patitas_settings" }, (payload) => {
        if (payload.new) setSettings(payload.new as PatitasSettings);
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") setRealtimeStatus("live");
        else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") setRealtimeStatus("offline");
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUser, soundEnabled, showToast]);

  const selectUser = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setCurrentUser(clean);
    localStorage.setItem("patitas_user", clean);
    setShowUserPicker(false);
    playPipiPop(soundEnabled);
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    localStorage.setItem("patitas_sound", String(next));
    if (next) playPipiPop(true);
  };

  const saveDogAvatar = async (slug: "abi" | "tobi", nextConfig: DogAvatarConfig) => {
    setSavingAvatar(true);
    try {
      const merged: DogAvatarsMap = {
        ...dogAvatars,
        [slug]: nextConfig,
      };
      setSettings((prev) => ({ ...prev, dog_avatars: merged }));
      const { error } = await supabase
        .from("patitas_settings")
        .update({ dog_avatars: merged, updated_at: new Date().toISOString() })
        .eq("id", "casa");
      if (error) {
        showToast("No se pudo guardar el diseño.");
        playSoftAlert(soundEnabled);
        return;
      }
      setCustomizingDog(null);
      playDogBark(nextConfig.bark, soundEnabled);
      showToast(`Nuevo look de ${DOG_PROFILES[slug].name} guardado para toda la casa.`);
    } finally {
      setSavingAvatar(false);
    }
  };

  const openDetailModal = (dog: DogSlug, eventType: EventType) => {
    setModalDog(dog);
    setModalType(eventType);
    setModalConsistency(eventType === "popo" ? "normal" : null);
    setModalTiming(dog === "unknown" ? "encontrado" : "ahora");
    setModalTime(getCurrentTimeHHMM());
    setModalNotes(
      eventType === "comida" && dog !== "unknown" ? `Porción normal (${DOG_PROFILES[dog].portionShort})` : ""
    );
    setModalOpen(true);
  };

  const submitDetailModal = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const occurredIso = buildOccurredAtIso(modalTime);
      const { data, error } = await supabase
        .from("patitas_logs")
        .insert({
          dog_slug: modalDog,
          event_type: modalType,
          consistency: modalType === "popo" ? modalConsistency : null,
          timing_mode: modalTiming,
          logged_by: currentUser,
          notes: modalNotes.trim() || null,
          occurred_at: occurredIso,
        })
        .select()
        .single();
      if (error) {
        showToast("Error al guardar el registro.");
        playSoftAlert(soundEnabled);
        return;
      }
      if (data) {
        setLogs((prev) =>
          prev.some((x) => x.id === data.id)
            ? prev
            : [data as PatitasLog, ...prev].sort(
                (a, b) => new Date(b.occurred_at).getTime() - new Date(a.occurred_at).getTime()
              )
        );
      }
      setModalOpen(false);
      const dogLabel = modalDog === "abi" ? "Abi" : modalDog === "tobi" ? "Tobi" : "Sin dueño";
      const timeLabel = formatTimeMX(occurredIso);
      if (modalType === "popo" && modalConsistency === "liquido") {
        playSoftAlert(soundEnabled);
        showToast(`Popó líquido de ${dogLabel} registrado (${timeLabel}). Avisen si se repite.`);
      } else if (modalType === "pipi") {
        playPipiPop(soundEnabled);
        showToast(`+10 XP · Pipí de ${dogLabel} guardado (${timeLabel})`);
      } else if (modalType === "comida") {
        playSuccessChime(soundEnabled);
        showToast(`+10 XP · Comida de ${dogLabel} guardada (${timeLabel})`);
      } else {
        playLevelUp(soundEnabled);
        showToast(`+15 XP · Popó de ${dogLabel} guardado (${timeLabel})`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const claimUnknownLog = async (logId: string, dog: "abi" | "tobi") => {
    const { data, error } = await supabase
      .from("patitas_logs")
      .update({ dog_slug: dog })
      .eq("id", logId)
      .select()
      .single();
    if (!error && data) {
      setLogs((prev) => prev.map((x) => (x.id === logId ? (data as PatitasLog) : x)));
      playSuccessChime(soundEnabled);
      showToast(`Caso resuelto: asignado a ${dog === "abi" ? "Abi" : "Tobi"}.`);
    }
  };

  const deleteLog = async (logId: string) => {
    const { error } = await supabase.from("patitas_logs").delete().eq("id", logId);
    if (!error) {
      setLogs((prev) => prev.filter((x) => x.id !== logId));
      showToast("Registro eliminado");
    }
  };

  const toggleRoutine = async (dog: "abi" | "tobi", routineKey: string) => {
    const existing = checks.find((c) => c.dog_slug === dog && c.routine_key === routineKey);
    if (existing) {
      const { error } = await supabase.from("patitas_routine_checks").delete().eq("id", existing.id);
      if (!error) setChecks((prev) => prev.filter((c) => c.id !== existing.id));
    } else {
      const { data, error } = await supabase
        .from("patitas_routine_checks")
        .insert({ dog_slug: dog, routine_key: routineKey, check_date: todayKey, completed_by: currentUser })
        .select()
        .single();
      if (!error && data) {
        setChecks((prev) => [...prev, data as RoutineCheck]);
        playLevelUp(soundEnabled);
        showToast("Rutina completada (+15 XP)");
      }
    }
  };

  const updateAlertHours = async (field: "pipi_alert_hours" | "popo_alert_hours", value: number) => {
    const clamped = Math.max(1, Math.min(48, value));
    setSettings((prev) => ({ ...prev, [field]: clamped }));
    await supabase
      .from("patitas_settings")
      .update({ [field]: clamped, updated_at: new Date().toISOString() })
      .eq("id", "casa");
  };

  const sendLocalNotification = (title: string, body: string) => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission !== "granted") {
      showToast("Primero activa el permiso de notificaciones arriba.");
      return;
    }
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.ready
        .then((reg) => reg.showNotification(title, { body, icon: "/icon.svg", badge: "/icon.svg" }))
        .catch(() => new Notification(title, { body, icon: "/icon.svg" }));
    } else {
      new Notification(title, { body, icon: "/icon.svg" });
    }
  };

  const requestNotifications = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      showToast("Este navegador no soporta notificaciones push.");
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
    if (perm === "granted") {
      playLevelUp(soundEnabled);
      sendLocalNotification(
        "Avisos activados en casa",
        "Abi y Tobi te avisarán cuando lleven muchas horas sin hacer pipí o popó."
      );
      showToast("Notificaciones activadas.");
    }
  };

  const shareHouseholdLink = async () => {
    const url = typeof window !== "undefined" ? window.location.origin : "https://abi-tobi.vercel.app";
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Abi & Tobi — Control de Casa",
          text: "Aquí registramos en vivo el pipí, popó y comida de Abi y Tobi.",
          url,
        });
        return;
      } catch {
        // fallback
      }
    }
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(url);
      showToast("Link copiado. Pégaselo al grupo de la casa.");
    }
  };

  const dogStats = useMemo(() => {
    const calc = (slug: "abi" | "tobi") => {
      const dogLogs = logs.filter((l) => l.dog_slug === slug);
      const lastPipi = dogLogs.find((l) => l.event_type === "pipi") || null;
      const lastPopo = dogLogs.find((l) => l.event_type === "popo") || null;
      const todayLogs = dogLogs.filter((l) => getDateKey(l.occurred_at) === todayKey);
      const todayPipi = todayLogs.filter((l) => l.event_type === "pipi").length;
      const todayPopo = todayLogs.filter((l) => l.event_type === "popo").length;
      const pipiElapsed = formatElapsed(lastPipi?.occurred_at || null, nowMs);
      const popoElapsed = formatElapsed(lastPopo?.occurred_at || null, nowMs);
      const pipiOverdue = pipiElapsed.hours !== null && pipiElapsed.hours >= settings.pipi_alert_hours;
      const popoOverdue = popoElapsed.hours !== null && popoElapsed.hours >= settings.popo_alert_hours;
      let mood: MascotMood = "happy";
      if (lastPopo?.consistency === "liquido") mood = "sick";
      else if (pipiOverdue || popoOverdue) mood = "urgent";
      else if (todayPipi > 0 && todayPopo > 0) mood = "proud";
      else if (dogLogs.length === 0) mood = "sleepy";
      return { lastPipi, lastPopo, todayPipi, todayPopo, pipiElapsed, popoElapsed, pipiOverdue, popoOverdue, mood };
    };
    return { abi: calc("abi"), tobi: calc("tobi") };
  }, [logs, todayKey, nowMs, settings.pipi_alert_hours, settings.popo_alert_hours]);

  const todayTotalLogs = useMemo(
    () => logs.filter((l) => getDateKey(l.occurred_at) === todayKey).length,
    [logs, todayKey]
  );
  const dailyGoal = 6;
  const dailyGoalPct = Math.min(100, Math.round(((todayTotalLogs + checks.length) / dailyGoal) * 100));
  const streakDays = useMemo(() => computeStreak(logs), [logs]);
  const unknownCount = useMemo(
    () => logs.filter((l) => l.dog_slug === "unknown" && getDateKey(l.occurred_at) === todayKey).length,
    [logs, todayKey]
  );

  const coachState = useMemo(() => {
    if (dogStats.abi.pipiOverdue) {
      return {
        tone: "urgent" as const,
        dog: "abi" as const,
        title: `Ojo con Abi: ${dogStats.abi.pipiElapsed.label} sin pipí`,
        sub: "Ya pasó el tiempo de alerta. Si ya hizo en su lugar, regístralo con su hora.",
      };
    }
    if (dogStats.tobi.pipiOverdue) {
      return {
        tone: "urgent" as const,
        dog: "tobi" as const,
        title: `Tobi te está viendo: ${dogStats.tobi.pipiElapsed.label} sin pipí`,
        sub: "Dale una vueltita rápida o revisa si ya dejó regalito.",
      };
    }
    if (dogStats.abi.popoOverdue || dogStats.tobi.popoOverdue) {
      const who = dogStats.abi.popoOverdue ? "Abi" : "Tobi";
      return {
        tone: "urgent" as const,
        dog: dogStats.abi.popoOverdue ? ("abi" as const) : ("tobi" as const),
        title: `${who} lleva bastante sin hacer popó`,
        sub: "Revísenlo hoy y anoten si hace normal, blando o líquido.",
      };
    }
    if (unknownCount > 0) {
      return {
        tone: "happy" as const,
        dog: "tobi" as const,
        title: `Hay ${unknownCount} registro${unknownCount > 1 ? "s" : ""} sin culpable hoy`,
        sub: "Si alguien sabe si fue Abi o Tobi, asígnalo en Historial.",
      };
    }
    return {
      tone: "happy" as const,
      dog: "abi" as const,
      title:
        todayTotalLogs > 0
          ? `Racha activa de ${Math.max(1, streakDays)} día${streakDays === 1 ? "" : "s"} en casa`
          : "Buen día: todo listo para registrar a Abi y Tobi",
      sub: "Toca a los perritos para escucharlos ladrar o personalízalos en Editar.",
    };
  }, [dogStats, unknownCount, todayTotalLogs, streakDays]);

  const filteredLogs = useMemo(
    () =>
      logs.filter((l) => {
        if (filterDog !== "all" && l.dog_slug !== filterDog) return false;
        if (filterType !== "all" && l.event_type !== filterType) return false;
        return true;
      }),
    [logs, filterDog, filterType]
  );

  const groupedLogs = useMemo(() => {
    const groups: Record<string, PatitasLog[]> = {};
    for (const item of filteredLogs) {
      const key = getDateKey(item.occurred_at);
      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
    }
    return Object.entries(groups).sort(([a], [b]) => (a < b ? 1 : -1));
  }, [filteredLogs]);

  const modalTitleText =
    modalDog === "unknown"
      ? "Hallazgo en casa"
      : `${modalType === "pipi" ? "Pipí" : modalType === "popo" ? "Popó" : "Comida"} de ${
          modalDog === "abi" ? "Abi" : "Tobi"
        }`;

  const quickNoteChips =
    modalType === "pipi"
      ? ["Tapete", "Patio", "Accidente"]
      : modalType === "comida" && modalDog !== "unknown"
      ? [`Porción normal (${DOG_PROFILES[modalDog].portionShort})`, "Media porción", "Premio"]
      : ["En el patio", "En el tapete", "En paseo"];

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="top-stats">
          <span className="stat-pill streak" title="Racha de días registrando">
            <IconStreak size={16} />
            <span>{streakDays}</span>
          </span>
          <span className="stat-pill xp" title="Puntos de hoy">
            <IconXp size={16} />
            <span>{(todayTotalLogs + checks.length) * 10} XP</span>
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button type="button" className="icon-btn" onClick={toggleSound} aria-label="Sonido">
            {soundEnabled ? <IconSoundOn size={18} /> : <IconSoundOff size={18} />}
          </button>
          <button type="button" className="user-pill" onClick={() => setShowUserPicker(true)}>
            <IconUser size={15} />
            <span>{currentUser}</span>
          </button>
        </div>
      </header>

      {toast && (
        <div className="toast-banner" role="status">
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Cerrar aviso"
            style={{ background: "none", border: "none", display: "inline-flex", cursor: "pointer", padding: 2 }}
          >
            <IconClose size={14} color="#FFFFFF" />
          </button>
        </div>
      )}

      <main className="main-content">
        <div className="sync-row">
          <span className="live-badge">
            <span className="live-dot" />
            {realtimeStatus === "live"
              ? "En vivo en casa"
              : realtimeStatus === "connecting"
              ? "Conectando..."
              : "Modo local"}
          </span>
          <span>Abi &amp; Tobi · Casa</span>
        </div>

        {tab === "inicio" && (
          <>
            <section className={`coach-banner ${coachState.tone}`}>
              <div style={{ flexShrink: 0 }}>
                <DogAvatar
                  config={dogAvatars[coachState.dog]}
                  dogName={DOG_PROFILES[coachState.dog].name}
                  interactive
                  onBark={() => playDogBark(dogAvatars[coachState.dog].bark, soundEnabled)}
                  mood={coachState.tone === "urgent" ? "urgent" : "proud"}
                  size={70}
                />
              </div>
              <div className="speech-bubble">
                <p className="speech-title">{coachState.title}</p>
                <p className="speech-sub">{coachState.sub}</p>
              </div>
            </section>

            <section className="goal-card">
              <div className="goal-header">
                <span>Meta diaria de registro</span>
                <span style={{ color: "var(--duo-green-dark)" }}>
                  {todayTotalLogs + checks.length} / {dailyGoal} acciones
                </span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${Math.max(8, dailyGoalPct)}%` }} />
              </div>
            </section>

            <section className="dogs-grid">
              {(["abi", "tobi"] as const).map((slug) => {
                const profile = DOG_PROFILES[slug];
                const st = dogStats[slug];
                const avatarCfg = dogAvatars[slug];
                return (
                  <article key={slug} className="dog-card">
                    <div className="dog-card-top">
                      <div className="dog-avatar-wrap" style={{ background: profile.softBg }}>
                        <DogAvatar
                          config={avatarCfg}
                          dogName={profile.name}
                          interactive
                          showGrass
                          onBark={() => playDogBark(avatarCfg.bark, soundEnabled)}
                          mood={st.mood}
                          size={82}
                        />
                        <span className="tap-hint">
                          <IconPaw size={12} />
                          <span>Tócame</span>
                        </span>
                      </div>
                      <div className="dog-meta">
                        <div className="dog-name-row">
                          <h2 className="dog-name">{profile.name}</h2>
                          <span className="breed-tag">{profile.breed}</span>
                          <button
                            type="button"
                            className="edit-dog-btn"
                            onClick={() => setCustomizingDog(slug)}
                            title={`Personalizar a ${profile.name}`}
                          >
                            <IconPalette size={14} />
                            <span>Editar</span>
                          </button>
                        </div>
                        <div className="elapsed-grid">
                          <div
                            className={`elapsed-chip ${
                              st.pipiOverdue
                                ? "alert"
                                : st.pipiElapsed.hours !== null && st.pipiElapsed.hours >= settings.pipi_alert_hours - 1
                                ? "warn"
                                : st.lastPipi
                                ? "ok"
                                : ""
                            }`}
                          >
                            <span className="elapsed-label">
                              <IconPipi size={13} />
                              <span>Pipí ({st.todayPipi} hoy)</span>
                            </span>
                            <span className="elapsed-value">{st.pipiElapsed.label}</span>
                            <span className="elapsed-sub">
                              {st.lastPipi ? formatTimeMX(st.lastPipi.occurred_at) : "Toca para anotar"}
                            </span>
                          </div>
                          <div
                            className={`elapsed-chip ${
                              st.popoOverdue || st.lastPopo?.consistency === "liquido"
                                ? "alert"
                                : st.lastPopo
                                ? "ok"
                                : ""
                            }`}
                          >
                            <span className="elapsed-label">
                              <IconPopo size={13} />
                              <span>Popó ({st.todayPopo} hoy)</span>
                            </span>
                            <span className="elapsed-value">{st.popoElapsed.label}</span>
                            <span className="elapsed-sub">
                              {st.lastPopo
                                ? `${formatTimeMX(st.lastPopo.occurred_at)}${st.lastPopo.consistency ? ` · ${st.lastPopo.consistency}` : ""}`
                                : "Toca para anotar"}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="duo-actions duo-actions-3">
                      <button
                        type="button"
                        className="duo-btn duo-btn-blue"
                        disabled={submitting}
                        onClick={() => openDetailModal(slug, "pipi")}
                      >
                        <IconPipiLight size={16} />
                        <span>Pipí</span>
                      </button>
                      <button
                        type="button"
                        className="duo-btn duo-btn-green"
                        disabled={submitting}
                        onClick={() => openDetailModal(slug, "popo")}
                      >
                        <IconPopoLight size={16} />
                        <span>Popó</span>
                      </button>
                      <button
                        type="button"
                        className="duo-btn duo-btn-orange"
                        disabled={submitting}
                        onClick={() => openDetailModal(slug, "comida")}
                        title={`Registrar comida (${profile.portion})`}
                      >
                        <IconComidaLight size={16} />
                        <span>Comida</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </section>

            <button
              type="button"
              className="duo-btn duo-btn-purple duo-btn-full"
              onClick={() => openDetailModal("unknown", "popo")}
            >
              <IconSearch size={17} />
              <span>Encontré pipí o popó (no sé de quién)</span>
            </button>

            <section>
              <div className="day-group-title" style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Últimos movimientos en casa</span>
                <button
                  type="button"
                  onClick={() => setTab("historial")}
                  style={{ background: "none", border: "none", color: "var(--duo-blue-dark)", fontWeight: 900, fontSize: 12, cursor: "pointer" }}
                >
                  Ver todo →
                </button>
              </div>
              {loading ? (
                <div className="goal-card" style={{ textAlign: "center", fontWeight: 800, color: "var(--duo-wolf)" }}>
                  Cargando registros de casa...
                </div>
              ) : logs.slice(0, 4).length === 0 ? (
                <div className="goal-card" style={{ textAlign: "center", fontWeight: 800, color: "var(--duo-wolf)" }}>
                  Aún no hay registros. Toca Pipí, Popó o Comida arriba para estrenar.
                </div>
              ) : (
                logs.slice(0, 4).map((item) => (
                  <LogCard key={item.id} item={item} onClaim={claimUnknownLog} onDelete={deleteLog} />
                ))
              )}
            </section>
          </>
        )}

        {tab === "historial" && (
          <>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>Historial familiar</h2>
            <div className="chip-row">
              {(
                [
                  ["all", "Todos"],
                  ["abi", "Abi"],
                  ["tobi", "Tobi"],
                  ["unknown", "Sin dueño"],
                ] as const
              ).map(([val, label]) => (
                <button key={val} type="button" className={`chip ${filterDog === val ? "active" : ""}`} onClick={() => setFilterDog(val)}>
                  {label}
                </button>
              ))}
            </div>
            <div className="chip-row">
              {(
                [
                  ["all", "Todo"],
                  ["pipi", "Pipí"],
                  ["popo", "Popó"],
                  ["comida", "Comida"],
                ] as const
              ).map(([val, label]) => (
                <button key={val} type="button" className={`chip ${filterType === val ? "active" : ""}`} onClick={() => setFilterType(val)}>
                  {val === "pipi" && <IconPipi size={13} />}
                  {val === "popo" && <IconPopo size={13} />}
                  {val === "comida" && <IconComida size={13} />}
                  <span>{label}</span>
                </button>
              ))}
            </div>
            {groupedLogs.length === 0 ? (
              <div className="goal-card" style={{ textAlign: "center", fontWeight: 800, color: "var(--duo-wolf)" }}>
                No hay registros con este filtro todavía.
              </div>
            ) : (
              groupedLogs.map(([dayKey, items]) => (
                <section key={dayKey}>
                  <div className="day-group-title">{formatDayLabel(dayKey, todayKey)}</div>
                  {items.map((item) => (
                    <LogCard key={item.id} item={item} onClaim={claimUnknownLog} onDelete={deleteLog} />
                  ))}
                </section>
              ))
            )}
          </>
        )}

        {tab === "rutinas" && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>Rutinas de hoy</h2>
              <span className="stat-pill xp">
                <IconCheck size={14} color="#A67600" />
                <span>{checks.length}/{DAILY_ROUTINES.length}</span>
              </span>
            </div>
            {(["abi", "tobi"] as const).map((slug) => {
              const profile = DOG_PROFILES[slug];
              const list = DAILY_ROUTINES.filter((r) => r.dog === slug);
              return (
                <section key={slug} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 4 }}>
                    <DogAvatar
                      config={dogAvatars[slug]}
                      dogName={profile.name}
                      size={50}
                      interactive
                      onBark={() => playDogBark(dogAvatars[slug].bark, soundEnabled)}
                    />
                    <div>
                      <div style={{ fontWeight: 900, fontSize: 18 }}>{profile.name} ({profile.breed})</div>
                      <div style={{ fontWeight: 700, fontSize: 12, color: "var(--duo-wolf)" }}>{profile.tip}</div>
                    </div>
                  </div>
                  {list.map((routine) => {
                    const checked = checks.find((c) => c.dog_slug === slug && c.routine_key === routine.key);
                    return (
                      <div
                        key={routine.key}
                        role="button"
                        tabIndex={0}
                        className={`routine-card ${checked ? "done" : ""}`}
                        onClick={() => toggleRoutine(slug, routine.key)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") toggleRoutine(slug, routine.key);
                        }}
                      >
                        <div className="routine-check">
                          {checked ? <IconCheck size={16} color="#FFFFFF" /> : null}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 900, fontSize: 15, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                            <span>{routine.title}</span>
                            <span className="breed-tag">{routine.timeLabel}</span>
                          </div>
                          <div style={{ fontWeight: 700, fontSize: 12, color: "var(--duo-wolf)", marginTop: 2 }}>
                            {checked
                              ? `Hecho por ${checked.completed_by} · ${formatTimeMX(checked.completed_at)}`
                              : routine.detail}
                          </div>
                        </div>
                        <span className="pill-tag pill-normal">{routine.badge}</span>
                      </div>
                    );
                  })}
                </section>
              );
            })}
          </>
        )}

        {tab === "avisos" && (
          <>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>Avisos y Familia</h2>
            <section className="dog-card">
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <DogAvatar
                  config={dogAvatars.tobi}
                  dogName="Tobi"
                  mood="proud"
                  size={64}
                  interactive
                  onBark={() => playDogBark(dogAvatars.tobi.bark, soundEnabled)}
                />
                <div>
                  <div style={{ fontWeight: 900, fontSize: 17 }}>Notificaciones estilo Duolingo</div>
                  <div style={{ fontWeight: 700, fontSize: 13, color: "var(--duo-wolf)" }}>
                    Estado:{" "}
                    {notifPermission === "granted"
                      ? "Activadas"
                      : notifPermission === "denied"
                      ? "Bloqueadas en el navegador"
                      : "Sin activar"}
                  </div>
                </div>
              </div>
              <div className="option-grid-2">
                <button type="button" className="duo-btn duo-btn-green" onClick={requestNotifications}>
                  <IconBell size={16} active={false} />
                  <span>Activar avisos</span>
                </button>
                <button
                  type="button"
                  className="duo-btn duo-btn-outline"
                  onClick={() =>
                    sendLocalNotification(
                      "Oye, revisa a Abi y Tobi",
                      "¿Ya hicieron pipí o popó? Regístralo para mantener la racha de casa."
                    )
                  }
                >
                  Probar aviso
                </button>
              </div>
            </section>

            <section className="dog-card">
              <div style={{ fontWeight: 900, fontSize: 16, display: "flex", alignItems: "center", gap: 8 }}>
                <IconPalette size={18} />
                <span>Personalizar perritos</span>
              </div>
              <div className="option-grid-2">
                <button type="button" className="duo-btn duo-btn-outline" onClick={() => setCustomizingDog("abi")}>
                  <IconPalette size={15} />
                  <span>Editar a Abi</span>
                </button>
                <button type="button" className="duo-btn duo-btn-outline" onClick={() => setCustomizingDog("tobi")}>
                  <IconPalette size={15} />
                  <span>Editar a Tobi</span>
                </button>
              </div>
            </section>

            <section className="dog-card">
              <div style={{ fontWeight: 900, fontSize: 16 }}>Umbrales de alerta en casa</div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 14, display: "flex", alignItems: "center", gap: 6 }}>
                    <IconPipi size={15} />
                    <span>Alerta sin pipí</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 12, color: "var(--duo-wolf)" }}>Se pone rojo después de estas horas</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <button type="button" className="icon-btn" onClick={() => updateAlertHours("pipi_alert_hours", settings.pipi_alert_hours - 1)}>−</button>
                  <span style={{ fontWeight: 900, minWidth: 34, textAlign: "center" }}>{settings.pipi_alert_hours}h</span>
                  <button type="button" className="icon-btn" onClick={() => updateAlertHours("pipi_alert_hours", settings.pipi_alert_hours + 1)}>+</button>
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 14, display: "flex", alignItems: "center", gap: 6 }}>
                    <IconPopo size={15} />
                    <span>Alerta sin popó</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 12, color: "var(--duo-wolf)" }}>Se pone rojo después de estas horas</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <button type="button" className="icon-btn" onClick={() => updateAlertHours("popo_alert_hours", settings.popo_alert_hours - 1)}>−</button>
                  <span style={{ fontWeight: 900, minWidth: 34, textAlign: "center" }}>{settings.popo_alert_hours}h</span>
                  <button type="button" className="icon-btn" onClick={() => updateAlertHours("popo_alert_hours", settings.popo_alert_hours + 1)}>+</button>
                </div>
              </div>
            </section>

            <section className="dog-card">
              <div style={{ fontWeight: 900, fontSize: 16 }}>Compartir con tu casa</div>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: "var(--duo-wolf)" }}>
                Manda este link a tu mamá o a quien cuide a Abi y Tobi. En celular pueden tocar
                &ldquo;Agregar a pantalla de inicio&rdquo; y queda como app nativa.
              </p>
              <button type="button" className="duo-btn duo-btn-blue duo-btn-full" onClick={shareHouseholdLink}>
                <IconShare size={16} />
                <span>Compartir link de la app</span>
              </button>
            </section>
          </>
        )}
      </main>

      <nav className="bottom-nav" aria-label="Navegación principal">
        <button type="button" className={`nav-tab ${tab === "inicio" ? "active" : ""}`} onClick={() => setTab("inicio")}>
          <IconHome size={22} active={tab === "inicio"} />
          <span>Inicio</span>
        </button>
        <button type="button" className={`nav-tab ${tab === "historial" ? "active" : ""}`} onClick={() => setTab("historial")}>
          <IconHistory size={22} active={tab === "historial"} />
          <span>Historial</span>
        </button>
        <button type="button" className={`nav-tab ${tab === "rutinas" ? "active" : ""}`} onClick={() => setTab("rutinas")}>
          <IconStar size={22} active={tab === "rutinas"} />
          <span>Rutinas</span>
        </button>
        <button type="button" className={`nav-tab ${tab === "avisos" ? "active" : ""}`} onClick={() => setTab("avisos")}>
          <IconBell size={22} active={tab === "avisos"} />
          <span>Avisos</span>
        </button>
      </nav>

      {customizingDog && (
        <DogCustomizerModal
          dogName={DOG_PROFILES[customizingDog].name}
          initialConfig={dogAvatars[customizingDog]}
          soundEnabled={soundEnabled}
          saving={savingAvatar}
          onClose={() => setCustomizingDog(null)}
          onSave={(cfg) => saveDogAvatar(customizingDog, cfg)}
        />
      )}

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <h3 className="modal-title" style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                {modalDog === "unknown" ? (
                  <MysteryMascot size={26} />
                ) : modalType === "pipi" ? (
                  <IconPipi size={20} />
                ) : modalType === "popo" ? (
                  <IconPopo size={20} />
                ) : (
                  <IconComida size={20} />
                )}
                <span>{modalTitleText}</span>
              </h3>
              <button type="button" className="icon-btn" onClick={() => setModalOpen(false)} aria-label="Cerrar">
                <IconClose size={16} />
              </button>
            </div>

            {modalDog === "unknown" && (
              <div>
                <div className="day-group-title">¿Qué encontraste?</div>
                <div className="option-grid-2">
                  <button
                    type="button"
                    className={`choice-tile ${modalType === "pipi" ? "selected" : ""}`}
                    onClick={() => setModalType("pipi")}
                  >
                    <IconPipi size={15} />
                    <span>Pipí</span>
                  </button>
                  <button
                    type="button"
                    className={`choice-tile ${modalType === "popo" ? "selected" : ""}`}
                    onClick={() => {
                      setModalType("popo");
                      setModalConsistency("normal");
                    }}
                  >
                    <IconPopo size={15} />
                    <span>Popó</span>
                  </button>
                </div>
              </div>
            )}

            {/* Time Picker (default: current time) */}
            <div>
              <div className="day-group-title" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <IconClock size={14} />
                <span>¿A qué hora fue?</span>
              </div>
              <div className="time-picker-box">
                <input
                  type="time"
                  className="time-input"
                  value={modalTime}
                  onChange={(e) => setModalTime(e.target.value)}
                  aria-label="Hora del registro"
                />
                <div className="time-quick-row">
                  {(
                    [
                      [0, "Ahora"],
                      [15, "-15 min"],
                      [30, "-30 min"],
                      [60, "-1 h"],
                    ] as const
                  ).map(([mins, label]) => (
                    <button
                      key={mins}
                      type="button"
                      className="time-quick-btn"
                      onClick={() => {
                        setModalTime(getOffsetTimeHHMM(mins));
                        if (mins === 0 && modalDog !== "unknown") setModalTiming("ahora");
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {modalType === "popo" && (
              <div>
                <div className="day-group-title">¿Cómo estuvo?</div>
                <div className="option-grid">
                  {(
                    [
                      ["normal", "Normal", "#58CC02"],
                      ["blando", "Blando", "#FFC800"],
                      ["liquido", "Líquido", "#FF4B4B"],
                    ] as const
                  ).map(([val, label, dotColor]) => (
                    <button
                      key={val}
                      type="button"
                      className={`choice-tile ${modalConsistency === val ? "selected" : ""}`}
                      onClick={() => setModalConsistency(val)}
                    >
                      <IconDot color={dotColor} size={10} />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {modalType !== "comida" && (
              <div>
                <div className="day-group-title">¿Cómo se registró?</div>
                <div className="option-grid-2">
                  <button
                    type="button"
                    className={`choice-tile ${modalTiming === "ahora" ? "selected" : ""}`}
                    onClick={() => setModalTiming("ahora")}
                  >
                    Lo vi en el momento
                  </button>
                  <button
                    type="button"
                    className={`choice-tile ${modalTiming === "encontrado" ? "selected" : ""}`}
                    onClick={() => setModalTiming("encontrado")}
                  >
                    Ya estaba ahí
                  </button>
                </div>
              </div>
            )}

            <div>
              <div className="day-group-title">Nota rápida (opcional)</div>
              <div className="time-quick-row" style={{ marginBottom: 8 }}>
                {quickNoteChips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    className={`time-quick-btn ${modalNotes === chip ? "active" : ""}`}
                    onClick={() => setModalNotes(chip)}
                  >
                    {chip}
                  </button>
                ))}
              </div>
              <input
                type="text"
                className="duo-input"
                placeholder="Ej. En el patio, después de desayunar..."
                value={modalNotes}
                onChange={(e) => setModalNotes(e.target.value)}
              />
            </div>

            <button
              type="button"
              className={`duo-btn duo-btn-full ${
                modalType === "pipi"
                  ? "duo-btn-blue"
                  : modalType === "comida"
                  ? "duo-btn-orange"
                  : "duo-btn-green"
              }`}
              disabled={submitting}
              onClick={submitDetailModal}
            >
              {submitting ? (
                "Guardando..."
              ) : (
                <>
                  <IconCheck size={16} color="#FFFFFF" />
                  <span>Guardar registro</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {showUserPicker && (
        <div className="modal-backdrop" onClick={() => setShowUserPicker(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <DogAvatar config={dogAvatars.abi} dogName="Abi" mood="happy" size={58} />
              <div>
                <h3 className="modal-title">¿Quién está usando la app?</h3>
                <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: "var(--duo-wolf)" }}>
                  Así toda la casa sabe quién registró a Abi y Tobi.
                </p>
              </div>
            </div>
            <div className="option-grid-2">
              {settings.family_members.map((member) => (
                <button
                  key={member}
                  type="button"
                  className={`choice-tile ${currentUser === member ? "selected" : ""}`}
                  onClick={() => selectUser(member)}
                >
                  <IconUser size={15} />
                  <span>{member}</span>
                </button>
              ))}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                type="text"
                className="duo-input"
                placeholder="Otro nombre..."
                value={customMemberInput}
                onChange={(e) => setCustomMemberInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && customMemberInput.trim()) {
                    selectUser(customMemberInput);
                    setCustomMemberInput("");
                  }
                }}
              />
              <button
                type="button"
                className="duo-btn duo-btn-blue"
                onClick={() => {
                  if (customMemberInput.trim()) {
                    selectUser(customMemberInput);
                    setCustomMemberInput("");
                  }
                }}
              >
                Usar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function LogCard({
  item,
  onClaim,
  onDelete,
}: {
  item: PatitasLog;
  onClaim: (id: string, dog: "abi" | "tobi") => void;
  onDelete: (id: string) => void;
}) {
  const iconMap: Record<EventType, { bg: string; label: string; icon: React.ReactNode }> = {
    pipi: { bg: "#DDF4FF", label: "Pipí", icon: <IconPipi size={22} /> },
    popo: { bg: "#E7F9D2", label: "Popó", icon: <IconPopo size={22} /> },
    comida: { bg: "#FFEED6", label: "Comida", icon: <IconComida size={22} /> },
    agua: { bg: "#DDF4FF", label: "Agua", icon: <IconPipi size={22} /> },
    cuidado: { bg: "#F3E5FF", label: "Cuidado", icon: <IconSparkle size={22} /> },
  };
  const meta = iconMap[item.event_type] || iconMap.pipi;
  const dogName = item.dog_slug === "abi" ? "Abi" : item.dog_slug === "tobi" ? "Tobi" : "Sin dueño";

  return (
    <div className="log-item">
      <div className="log-icon" style={{ background: meta.bg }}>
        {item.dog_slug === "unknown" ? <MysteryMascot size={36} /> : meta.icon}
      </div>
      <div className="log-body">
        <div className="log-title">
          <span>{dogName} · {meta.label}</span>
          {item.consistency && <span className={`pill-tag pill-${item.consistency}`}>{item.consistency}</span>}
          {item.timing_mode === "encontrado" && <span className="pill-tag pill-encontrado">encontrado</span>}
        </div>
        <div className="log-meta">
          {formatTimeMX(item.occurred_at)} · por {item.logged_by}
        </div>
        {item.notes && <div className="log-note">{item.notes}</div>}
        <div className="claim-row">
          {item.dog_slug === "unknown" && (
            <>
              <button type="button" className="mini-btn abi" onClick={() => onClaim(item.id, "abi")}>Fue Abi</button>
              <button type="button" className="mini-btn tobi" onClick={() => onClaim(item.id, "tobi")}>Fue Tobi</button>
            </>
          )}
          <button type="button" className="mini-btn del" onClick={() => onDelete(item.id)}>Borrar</button>
        </div>
      </div>
    </div>
  );
}
