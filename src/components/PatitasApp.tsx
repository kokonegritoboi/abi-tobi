"use client";

import React, { useEffect, useMemo, useState, useCallback } from "react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import {
  ActivityLevel,
  Consistency,
  DEFAULT_DOG_AVATARS,
  DEFAULT_DOG_PROFILES,
  DOG_PROFILES,
  DogAvatarConfig,
  DogAvatarsMap,
  DogBioProfile,
  DogProfilesMap,
  DogSlug,
  EventType,
  PatitasLog,
  PatitasSettings,
  PatitasTask,
  RealDogSlug,
  TaskCategory,
  TaskDogSlug,
  TimingMode,
} from "@/lib/types";
import {
  computeDogPrediction,
  DogPredictionReport,
  EventPrediction,
  formatHourFloat,
} from "@/lib/predictor";
import { DogAvatar, MascotMood } from "@/components/DogMascots";
import DogCustomizerModal from "@/components/DogCustomizerModal";
import {
  IconBell,
  IconCheck,
  IconClock,
  IconClose,
  IconComida,
  IconComidaLight,
  IconHistory,
  IconHome,
  IconMoon,
  IconMoonLight,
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
  IconSun,
  IconUser,
} from "@/components/DuoIcons";
import {
  playDogBark,
  playPipiPop,
  playSoftAlert,
  playSuccessChime,
} from "@/lib/sound";

type TabKey = "inicio" | "historial" | "pendientes" | "perfiles";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

const MX_TZ = "America/Mexico_City";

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

function getTodayDateString(): string {
  return getDateKey(new Date().toISOString());
}

function formatTime(isoOrMs: string | number): string {
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: MX_TZ,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(isoOrMs));
}

function getCurrentTimeHHMM(offsetMinutes = 0): string {
  const date = new Date(Date.now() + offsetMinutes * 60000);
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: MX_TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const hh = parts.find((p) => p.type === "hour")?.value ?? "12";
  const mm = parts.find((p) => p.type === "minute")?.value ?? "00";
  return `${hh}:${mm}`;
}

function buildIsoFromTimeHHMM(hhmm: string): string {
  const now = new Date();
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return now.toISOString();
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0, 0);
  if (target.getTime() > now.getTime() + 5 * 60000) {
    target.setDate(target.getDate() - 1);
  }
  return target.toISOString();
}

function formatDayHeading(dateKey: string): string {
  const today = getTodayDateString();
  if (dateKey === today) return "Hoy";
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "short",
  }).format(dt);
}

function formatCountdown(minutesUntil: number): string {
  if (minutesUntil <= -60) {
    const h = Math.floor(Math.abs(minutesUntil) / 60);
    const m = Math.abs(minutesUntil) % 60;
    return m > 0 ? `Pasó ${h}h ${m}m` : `Pasó ${h}h`;
  }
  if (minutesUntil <= 0) {
    return minutesUntil === 0 ? "Justo ahora" : `Pasó ${Math.abs(minutesUntil)}m`;
  }
  if (minutesUntil < 60) return `En ~${minutesUntil}m`;
  const h = Math.floor(minutesUntil / 60);
  const m = minutesUntil % 60;
  return m > 0 ? `En ~${h}h ${m}m` : `En ~${h}h`;
}

function formatElapsedShort(iso: string | null, nowMs: number): string {
  if (!iso) return "Sin registro";
  const mins = Math.max(0, Math.floor((nowMs - new Date(iso).getTime()) / 60000));
  if (mins < 2) return "Hace instantes";
  if (mins < 60) return `Hace ${mins}m`;
  const h = Math.floor(mins / 60);
  const remM = mins % 60;
  if (h < 24) return remM > 0 ? `Hace ${h}h ${remM}m` : `Hace ${h}h`;
  const d = Math.floor(h / 24);
  return `Hace ${d}d`;
}

function parseMealHoursInput(raw: string, fallback: number[]): number[] {
  const parsed = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((chunk) => {
      const [hStr, mStr] = chunk.split(":");
      const h = Number(hStr);
      const m = Number(mStr ?? 0);
      if (Number.isNaN(h) || h < 0 || h > 23) return null;
      const safeM = Number.isNaN(m) ? 0 : Math.max(0, Math.min(59, m));
      return Number((h + safeM / 60).toFixed(2));
    })
    .filter((v): v is number => v !== null)
    .sort((a, b) => a - b);
  return parsed.length > 0 ? parsed : fallback;
}

function formatMealHoursInput(hours: number[]): string {
  return hours
    .map((hf) => {
      const h = Math.floor(hf) % 24;
      const m = Math.round((hf - Math.floor(hf)) * 60) % 60;
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    })
    .join(", ");
}

function isRecurringTaskDueAgain(task: PatitasTask, nowMs: number): boolean {
  if (!task.completed || !task.recurrence_days || !task.completed_at) return false;
  const elapsedDays = (nowMs - new Date(task.completed_at).getTime()) / 86400000;
  return elapsedDays >= task.recurrence_days;
}

function daysUntilNextRecurrence(task: PatitasTask, nowMs: number): number | null {
  if (!task.completed || !task.recurrence_days || !task.completed_at) return null;
  const elapsedDays = (nowMs - new Date(task.completed_at).getTime()) / 86400000;
  return Math.max(0, Math.ceil(task.recurrence_days - elapsedDays));
}

export default function PatitasApp() {
  const [tab, setTab] = useState<TabKey>("inicio");
  const [logs, setLogs] = useState<PatitasLog[]>([]);
  const [tasks, setTasks] = useState<PatitasTask[]>([]);
  const [settings, setSettings] = useState<PatitasSettings>({
    id: "casa",
    pipi_alert_hours: 5,
    popo_alert_hours: 14,
    family_members: ["Oscar", "Mamá", "Papá", "Casa"],
    dog_avatars: DEFAULT_DOG_AVATARS,
    dog_profiles: DEFAULT_DOG_PROFILES,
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

  // Quick log modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalDog, setModalDog] = useState<DogSlug>("abi");
  const [modalType, setModalType] = useState<EventType>("pipi");
  const [modalConsistency, setModalConsistency] = useState<Consistency>("normal");
  const [modalTiming, setModalTiming] = useState<TimingMode>("ahora");
  const [modalTime, setModalTime] = useState<string>(() => getCurrentTimeHHMM());
  const [modalNotes, setModalNotes] = useState("");

  // Avatar customizer
  const [customizingDog, setCustomizingDog] = useState<RealDogSlug | null>(null);
  const [savingAvatar, setSavingAvatar] = useState(false);

  // History filters
  const [filterDog, setFilterDog] = useState<"all" | DogSlug>("all");
  const [filterType, setFilterType] = useState<"all" | "pipi" | "popo" | "comida" | "sueno">("all");
  const [showPushPanel, setShowPushPanel] = useState(false);
  const [pushSupported, setPushSupported] = useState(false);
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [pushEndpoint, setPushEndpoint] = useState<string | null>(null);
  const [pushPermission, setPushPermission] = useState<NotificationPermission | "unsupported">("default");
  const [pushBusy, setPushBusy] = useState(false);
  const [sleepBusyDog, setSleepBusyDog] = useState<RealDogSlug | null>(null);

  // Pendientes state
  const [taskFilterCat, setTaskFilterCat] = useState<"all" | TaskCategory>("all");
  const [taskFilterDog, setTaskFilterDog] = useState<"all" | TaskDogSlug>("all");
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDetails, setNewTaskDetails] = useState("");
  const [newTaskDog, setNewTaskDog] = useState<TaskDogSlug>("ambos");
  const [newTaskCat, setNewTaskCat] = useState<TaskCategory>("pendiente");
  const [newTaskRecurrence, setNewTaskRecurrence] = useState<string>("");
  const [newTaskDue, setNewTaskDue] = useState<string>("");
  const [showGTasksPanel, setShowGTasksPanel] = useState(false);
  const [gTasksImportText, setGTasksImportText] = useState("");
  const [gTasksImportDog, setGTasksImportDog] = useState<TaskDogSlug>("ambos");

  // Perfiles state
  const [profileDog, setProfileDog] = useState<RealDogSlug>("abi");
  const [editingProfile, setEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [draftYears, setDraftYears] = useState<string>("2");
  const [draftMonths, setDraftMonths] = useState<string>("0");
  const [draftWeight, setDraftWeight] = useState<string>("2.8");
  const [draftActivity, setDraftActivity] = useState<ActivityLevel>("media");
  const [draftMealsPerDay, setDraftMealsPerDay] = useState<string>("3");
  const [draftPortion, setDraftPortion] = useState<string>("60");
  const [draftMealHours, setDraftMealHours] = useState<string>("07:30, 17:30, 21:00");
  const [draftBreedNotes, setDraftBreedNotes] = useState<string>("");
  const [draftVetNotes, setDraftVetNotes] = useState<string>("");

  const dogAvatars: DogAvatarsMap = useMemo(
    () => ({
      abi: { ...DEFAULT_DOG_AVATARS.abi, ...(settings.dog_avatars?.abi || {}) },
      tobi: { ...DEFAULT_DOG_AVATARS.tobi, ...(settings.dog_avatars?.tobi || {}) },
    }),
    [settings.dog_avatars]
  );

  const dogBioProfiles: DogProfilesMap = useMemo(
    () => ({
      abi: { ...DEFAULT_DOG_PROFILES.abi, ...(settings.dog_profiles?.abi || {}) },
      tobi: { ...DEFAULT_DOG_PROFILES.tobi, ...(settings.dog_profiles?.tobi || {}) },
    }),
    [settings.dog_profiles]
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  useEffect(() => {
    const savedUser = localStorage.getItem("patitas_user");
    if (savedUser) setCurrentUser(savedUser);
    const savedSound = localStorage.getItem("patitas_sound");
    if (savedSound === "false") setSoundEnabled(false);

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
      const [logsRes, tasksRes, settingsRes] = await Promise.all([
        supabase
          .from("patitas_logs")
          .select("*")
          .order("occurred_at", { ascending: false })
          .limit(350),
        supabase
          .from("patitas_tasks")
          .select("*")
          .order("completed", { ascending: true })
          .order("created_at", { ascending: false })
          .limit(150),
        supabase.from("patitas_settings").select("*").eq("id", "casa").maybeSingle(),
      ]);

      if (logsRes.data) setLogs(logsRes.data as PatitasLog[]);
      if (tasksRes.data) setTasks(tasksRes.data as PatitasTask[]);
      if (settingsRes.data) {
        const s = settingsRes.data as PatitasSettings;
        setSettings({
          ...s,
          dog_avatars: {
            abi: { ...DEFAULT_DOG_AVATARS.abi, ...(s.dog_avatars?.abi || {}) },
            tobi: { ...DEFAULT_DOG_AVATARS.tobi, ...(s.dog_avatars?.tobi || {}) },
          },
          dog_profiles: {
            abi: { ...DEFAULT_DOG_PROFILES.abi, ...(s.dog_profiles?.abi || {}) },
            tobi: { ...DEFAULT_DOG_PROFILES.tobi, ...(s.dog_profiles?.tobi || {}) },
          },
        });
      }
    } catch (err) {
      console.error("Error cargando datos:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
    if (!isSupabaseConfigured) return;

    const channel = supabase
      .channel("patitas-realtime-v2")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "patitas_logs" },
        () => fetchAll()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "patitas_tasks" },
        () => fetchAll()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "patitas_settings" },
        () => fetchAll()
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") setRealtimeStatus("live");
        else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT")
          setRealtimeStatus("offline");
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchAll]);

  // Live AI Predictions for Abi and Tobi
  const predictions: Record<RealDogSlug, DogPredictionReport> = useMemo(
    () => ({
      abi: computeDogPrediction("abi", dogBioProfiles.abi, logs, nowMs),
      tobi: computeDogPrediction("tobi", dogBioProfiles.tobi, logs, nowMs),
    }),
    [dogBioProfiles, logs, nowMs]
  );

  // Determine top AI Radar highlight across both dogs
  const radarAlert = useMemo(() => {
    const candidates: {
      dog: RealDogSlug;
      dogName: string;
      pred: EventPrediction;
      score: number;
      report: DogPredictionReport;
    }[] = [];

    (["abi", "tobi"] as RealDogSlug[]).forEach((dog) => {
      const report = predictions[dog];
      const dogName = DOG_PROFILES[dog].name;
      [report.pipi, report.popo, report.comida].forEach((pred) => {
        let score = pred.probabilityNow;
        if (report.sleep.isSleeping && pred.eventType !== "comida") score -= 45;
        if (pred.postWakeActive) score += 28;
        if (pred.gastrocolicActive) score += 25;
        if (pred.status === "urgente") score += 20;
        else if (pred.status === "pronto") score += 8;
        candidates.push({ dog, dogName, pred, score, report });
      });
    });

    candidates.sort((a, b) => b.score - a.score);
    return candidates[0];
  }, [predictions]);

  const unknownTodayCount = useMemo(() => {
    const today = getTodayDateString();
    return logs.filter(
      (l) => l.dog_slug === "unknown" && getDateKey(l.occurred_at) === today
    ).length;
  }, [logs]);

  const pendingTasksCount = useMemo(() => {
    return tasks.filter((t) => !t.completed || isRecurringTaskDueAgain(t, nowMs)).length;
  }, [tasks, nowMs]);

  // Populate profile editor draft whenever profileDog or editingProfile opens
  const startEditingProfile = (dog: RealDogSlug) => {
    const p = dogBioProfiles[dog];
    const totalM = Math.max(1, Math.round(p.age_months || 24));
    setDraftYears(String(Math.floor(totalM / 12)));
    setDraftMonths(String(totalM % 12));
    setDraftWeight(String(p.weight_kg));
    setDraftActivity(p.activity_level);
    setDraftMealsPerDay(String(p.meals_per_day));
    setDraftPortion(String(p.portion_grams));
    setDraftMealHours(formatMealHoursInput(p.target_meal_hours));
    setDraftBreedNotes(p.breed_notes || "");
    setDraftVetNotes(p.vet_notes || "");
    setEditingProfile(true);
  };

  const saveBioProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured) return;
    setSavingProfile(true);
    try {
      const years = Math.max(0, Number(draftYears) || 0);
      const months = Math.max(0, Math.min(11, Number(draftMonths) || 0));
      const age_months = Math.max(1, years * 12 + months);
      const weight_kg = Math.max(0.5, Number(draftWeight) || 3);
      const meals_per_day = Math.max(1, Math.min(6, Number(draftMealsPerDay) || 2));
      const portion_grams = Math.max(5, Number(draftPortion) || 50);
      const target_meal_hours = parseMealHoursInput(
        draftMealHours,
        DEFAULT_DOG_PROFILES[profileDog].target_meal_hours
      );

      const updatedDogProfile: DogBioProfile = {
        age_months,
        weight_kg,
        activity_level: draftActivity,
        meals_per_day,
        portion_grams,
        target_meal_hours,
        breed_notes: draftBreedNotes.trim(),
        vet_notes: draftVetNotes.trim(),
      };

      const nextProfiles: DogProfilesMap = {
        ...dogBioProfiles,
        [profileDog]: updatedDogProfile,
      };

      const { error } = await supabase
        .from("patitas_settings")
        .update({
          dog_profiles: nextProfiles,
          updated_at: new Date().toISOString(),
        })
        .eq("id", "casa");

      if (error) throw error;
      setSettings((prev) => ({ ...prev, dog_profiles: nextProfiles }));
      setEditingProfile(false);
      playSuccessChime(soundEnabled);
      showToast(`Perfil de ${DOG_PROFILES[profileDog].name} actualizado; IA recalibrada`);
    } catch (err) {
      console.error(err);
      showToast("No se pudo guardar el perfil");
    } finally {
      setSavingProfile(false);
    }
  };

  const openLogModal = (dog: DogSlug, type: EventType) => {
    setModalDog(dog);
    setModalType(type);
    setModalConsistency(type === "popo" || type === "pipi" ? "normal" : null);
    setModalTiming(dog === "unknown" ? "encontrado" : "ahora");
    setModalTime(getCurrentTimeHHMM());
    setModalNotes("");
    setModalOpen(true);
  };

  const submitLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured || submitting) return;
    setSubmitting(true);
    try {
      const occurredAt = buildIsoFromTimeHHMM(modalTime);
      // Auto-close active sleep session if logging an awake event (pipi/popo/comida)
      if (
        (modalDog === "abi" || modalDog === "tobi") &&
        (modalType === "pipi" || modalType === "popo" || modalType === "comida") &&
        predictions[modalDog].sleep.isSleeping
      ) {
        const wakeIso = new Date(new Date(occurredAt).getTime() - 30000).toISOString();
        await supabase.from("patitas_logs").insert({
          dog_slug: modalDog,
          event_type: "sueno_fin",
          consistency: null,
          timing_mode: "ahora",
          logged_by: currentUser,
          notes: "Despertó (auto)",
          occurred_at: wakeIso,
        });
      }
      const payload = {
        dog_slug: modalDog,
        event_type: modalType,
        consistency:
          modalType === "popo" || modalType === "pipi" ? modalConsistency : null,
        timing_mode: modalTiming,
        logged_by: currentUser,
        notes: modalNotes.trim() || null,
        occurred_at: occurredAt,
      };
      const { error } = await supabase.from("patitas_logs").insert(payload);
      if (error) throw error;
      setModalOpen(false);
      if (modalType === "pipi") playPipiPop(soundEnabled);
      else playSuccessChime(soundEnabled);
      const label =
        modalType === "pipi" ? "Pipí" : modalType === "popo" ? "Popó" : "Comida";
      const who =
        modalDog === "unknown" ? "Hallazgo sin dueño" : DOG_PROFILES[modalDog].name;
      showToast(`${label} registrado (${who}) · Predicciones actualizadas`);
      fetchAll();
    } catch (err) {
      console.error(err);
      showToast("Error al guardar el registro");
    } finally {
      setSubmitting(false);
    }
  };

  const claimUnknownLog = async (logId: string, dog: RealDogSlug) => {
    const { error } = await supabase
      .from("patitas_logs")
      .update({ dog_slug: dog })
      .eq("id", logId);
    if (!error) {
      playSuccessChime(soundEnabled);
      showToast(`Asignado a ${DOG_PROFILES[dog].name}`);
      fetchAll();
    }
  };

  const deleteLog = async (logId: string) => {
    const { error } = await supabase.from("patitas_logs").delete().eq("id", logId);
    if (!error) {
      showToast("Registro eliminado");
      fetchAll();
    }
  };

  // --- PENDIENTES HANDLERS ---
  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || !isSupabaseConfigured) return;
    const rec = Number(newTaskRecurrence);
    const { error } = await supabase.from("patitas_tasks").insert({
      dog_slug: newTaskDog,
      title: newTaskTitle.trim(),
      details: newTaskDetails.trim() || null,
      category: newTaskCat,
      recurrence_days: !Number.isNaN(rec) && rec > 0 ? rec : null,
      due_date: newTaskDue || null,
      created_by: currentUser,
    });
    if (!error) {
      setNewTaskTitle("");
      setNewTaskDetails("");
      setNewTaskRecurrence("");
      setNewTaskDue("");
      playSuccessChime(soundEnabled);
      showToast("Pendiente agregado");
      fetchAll();
    }
  };

  const toggleTask = async (task: PatitasTask) => {
    const dueAgain = isRecurringTaskDueAgain(task, nowMs);
    const nextCompleted = dueAgain ? true : !task.completed;
    const { error } = await supabase
      .from("patitas_tasks")
      .update({
        completed: nextCompleted,
        completed_at: nextCompleted ? new Date().toISOString() : null,
        completed_by: nextCompleted ? currentUser : null,
      })
      .eq("id", task.id);
    if (!error) {
      if (nextCompleted) playSuccessChime(soundEnabled);
      fetchAll();
    }
  };

  const deleteTask = async (taskId: string) => {
    const { error } = await supabase.from("patitas_tasks").delete().eq("id", taskId);
    if (!error) {
      showToast("Pendiente eliminado");
      fetchAll();
    }
  };

  const copyForGoogleTasks = async () => {
    const active = tasks.filter((t) => !t.completed || isRecurringTaskDueAgain(t, nowMs));
    if (active.length === 0) {
      showToast("No hay pendientes activos para copiar");
      return;
    }
    const text = active
      .map((t) => {
        const who =
          t.dog_slug === "ambos" ? "Abi & Tobi" : DOG_PROFILES[t.dog_slug].name;
        const due = t.due_date ? ` (${t.due_date})` : "";
        return `[${who}] ${t.title}${due}`;
      })
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      showToast("Pendientes copiados para pegar en Google Tasks");
    } catch {
      showToast("No se pudo copiar al portapapeles");
    }
  };

  const importFromGoogleTasks = async () => {
    const lines = gTasksImportText
      .split("\n")
      .map((l) => l.replace(/^[-*•\[\]xX\s]+/, "").trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const rows = lines.map((line) => ({
      dog_slug: gTasksImportDog,
      title: line,
      details: "Importado desde Google Tasks",
      category: "pendiente" as TaskCategory,
      created_by: currentUser,
    }));

    const { error } = await supabase.from("patitas_tasks").insert(rows);
    if (!error) {
      setGTasksImportText("");
      setShowGTasksPanel(false);
      playSuccessChime(soundEnabled);
      showToast(`${rows.length} pendiente(s) importado(s)`);
      fetchAll();
    }
  };

  // --- AVATAR & FAMILY ---
  const saveAvatar = async (config: DogAvatarConfig) => {
    if (!customizingDog || !isSupabaseConfigured) return;
    setSavingAvatar(true);
    try {
      const nextAvatars: DogAvatarsMap = {
        ...dogAvatars,
        [customizingDog]: config,
      };
      const { error } = await supabase
        .from("patitas_settings")
        .update({ dog_avatars: nextAvatars, updated_at: new Date().toISOString() })
        .eq("id", "casa");
      if (error) throw error;
      setSettings((prev) => ({ ...prev, dog_avatars: nextAvatars }));
      setCustomizingDog(null);
      playSuccessChime(soundEnabled);
      showToast(`Avatar de ${DOG_PROFILES[customizingDog].name} guardado`);
    } catch {
      showToast("Error al guardar avatar");
    } finally {
      setSavingAvatar(false);
    }
  };

  const selectUser = (member: string) => {
    setCurrentUser(member);
    localStorage.setItem("patitas_user", member);
    setShowUserPicker(false);
  };

  const addFamilyMember = async () => {
    const clean = customMemberInput.trim();
    if (!clean) return;
    if (settings.family_members.includes(clean)) {
      selectUser(clean);
      setCustomMemberInput("");
      return;
    }
    const nextMembers = [...settings.family_members, clean];
    await supabase
      .from("patitas_settings")
      .update({ family_members: nextMembers })
      .eq("id", "casa");
    setSettings((prev) => ({ ...prev, family_members: nextMembers }));
    selectUser(clean);
    setCustomMemberInput("");
    showToast(`${clean} agregado a la familia`);
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    localStorage.setItem("patitas_sound", String(next));
    if (next) playSoftAlert(true);
  };

  // Register Service Worker and check real Web Push subscription status
  useEffect(() => {
    if (typeof window === "undefined") return;
    const supported =
      "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    setPushSupported(supported);
    if (!supported) {
      setPushPermission("unsupported");
      return;
    }
    setPushPermission(Notification.permission);
    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => {
        if (sub) {
          setPushSubscribed(true);
          setPushEndpoint(sub.endpoint);
        }
      })
      .catch((err) => console.error("SW register error:", err));
  }, []);

  const enablePushNotifications = async () => {
    if (!pushSupported || pushBusy) return;
    setPushBusy(true);
    try {
      const permission = await Notification.requestPermission();
      setPushPermission(permission);
      if (permission !== "granted") {
        showToast("Permiso bloqueado: activa notificaciones en ajustes del navegador");
        return;
      }
      const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!vapidKey) {
        showToast("Falta clave VAPID en el servidor");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        const keyBytes = urlBase64ToUint8Array(vapidKey);
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: keyBytes.buffer as ArrayBuffer,
        });
      }
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscription: sub.toJSON(),
          memberName: currentUser,
          userAgent: navigator.userAgent,
        }),
      });
      if (!res.ok) throw new Error("No se pudo guardar la suscripción");
      setPushSubscribed(true);
      setPushEndpoint(sub.endpoint);
      playSuccessChime(soundEnabled);
      showToast("Notificaciones reales activadas en este teléfono");
    } catch (err) {
      console.error(err);
      showToast("No se pudieron activar las notificaciones");
    } finally {
      setPushBusy(false);
    }
  };

  const disablePushNotifications = async () => {
    if (!pushSupported || pushBusy) return;
    setPushBusy(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      const endpointToRemove = sub?.endpoint || pushEndpoint;
      if (sub) await sub.unsubscribe();
      if (endpointToRemove) {
        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: endpointToRemove }),
        });
      }
      setPushSubscribed(false);
      setPushEndpoint(null);
      showToast("Alertas desactivadas en este dispositivo");
    } catch (err) {
      console.error(err);
      showToast("Error al desactivar alertas");
    } finally {
      setPushBusy(false);
    }
  };

  const sendTestPush = async () => {
    if (!pushSubscribed || pushBusy) return;
    setPushBusy(true);
    try {
      const res = await fetch("/api/push/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: pushEndpoint }),
      });
      if (!res.ok) throw new Error("Error enviando prueba");
      showToast("Alerta de prueba enviada al teléfono");
    } catch (err) {
      console.error(err);
      showToast("No se pudo enviar la prueba");
    } finally {
      setPushBusy(false);
    }
  };

  const toggleSleep = async (dog: RealDogSlug) => {
    if (!isSupabaseConfigured || sleepBusyDog) return;
    setSleepBusyDog(dog);
    try {
      const report = predictions[dog];
      const currentlySleeping = report.sleep.isSleeping;
      const eventType: EventType = currentlySleeping ? "sueno_fin" : "sueno_inicio";
      const { error } = await supabase.from("patitas_logs").insert({
        dog_slug: dog,
        event_type: eventType,
        consistency: null,
        timing_mode: "ahora",
        logged_by: currentUser,
        notes: currentlySleeping
          ? `Durmió ~${report.sleep.sleepingMinutes} min`
          : null,
        occurred_at: new Date().toISOString(),
      });
      if (error) throw error;
      playSuccessChime(soundEnabled);
      const dogName = DOG_PROFILES[dog].name;
      if (currentlySleeping) {
        const mins = report.sleep.sleepingMinutes;
        showToast(
          mins >= 25
            ? `${dogName} despertó (${mins} min) · Ventana de pipí en ~10 min`
            : `${dogName} despertó (${mins} min)`
        );
      } else {
        showToast(`${dogName} durmiendo · Alertas de baño pausadas`);
      }
      fetchAll();
    } catch (err) {
      console.error(err);
      showToast("Error al registrar sueño");
    } finally {
      setSleepBusyDog(null);
    }
  };

  // Filtered history grouped by day
  const groupedLogs = useMemo(() => {
    const filtered = logs.filter((l) => {
      if (filterDog !== "all" && l.dog_slug !== filterDog) return false;
      if (filterType === "sueno") {
        if (l.event_type !== "sueno_inicio" && l.event_type !== "sueno_fin") return false;
      } else if (filterType !== "all" && l.event_type !== filterType) {
        return false;
      }
      return true;
    });
    const map = new Map<string, PatitasLog[]>();
    for (const l of filtered) {
      const key = getDateKey(l.occurred_at);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(l);
    }
    return Array.from(map.entries());
  }, [logs, filterDog, filterType]);

  // Filtered tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (taskFilterCat !== "all" && t.category !== taskFilterCat) return false;
      if (taskFilterDog !== "all" && t.dog_slug !== taskFilterDog && t.dog_slug !== "ambos")
        return false;
      return true;
    });
  }, [tasks, taskFilterCat, taskFilterDog]);

  const getMoodForDog = (report: DogPredictionReport): MascotMood => {
    if (report.popo.healthAlert) return "sick";
    if (
      report.pipi.status === "urgente" ||
      report.popo.status === "urgente" ||
      report.comida.status === "urgente"
    ) {
      return "urgent";
    }
    if (report.overallConfidence >= 70) return "proud";
    return "happy";
  };

  const renderPredChip = (
    dog: RealDogSlug,
    pred: EventPrediction,
    label: string,
    icon: React.ReactNode
  ) => {
    const statusClass =
      pred.status === "urgente" ? "urgent" : pred.status === "pronto" ? "warn" : "ok";
    return (
      <button
        type="button"
        className={`pred-chip ${statusClass}`}
        onClick={() => openLogModal(dog, pred.eventType)}
        title={pred.reason}
      >
        <div className="pred-chip-head">
          <span className="pred-chip-icon">{icon}</span>
          <span className="pred-chip-label">{label}</span>
        </div>
        <div className="pred-chip-time">
          {pred.postWakeActive ? "Al despertar" : pred.gastrocolicActive ? "Ventana activa" : formatCountdown(pred.minutesUntil)}
        </div>
        <div className="pred-chip-sub">~{formatTime(pred.nextAtMs)}</div>
        <div className="pred-prob-track">
          <div
            className={`pred-prob-fill ${statusClass}`}
            style={{ width: `${Math.max(8, pred.probabilityNow)}%` }}
          />
        </div>
      </button>
    );
  };

  const currentProfileReport = predictions[profileDog];
  const currentBio = dogBioProfiles[profileDog];

  return (
    <div className="app-shell">
      {/* Top Bar — Clean, zero XP/streak */}
      <header className="top-bar">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <IconPaw size={24} />
          <span style={{ fontWeight: 900, fontSize: 18, letterSpacing: "-0.02em" }}>
            Abi &amp; Tobi
          </span>
          <span className={`live-badge ${realtimeStatus}`}>
            <span className="live-dot" />
            {realtimeStatus === "live" ? "En vivo" : realtimeStatus === "connecting" ? "..." : "Local"}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <button
            type="button"
            className="user-pill"
            onClick={() => setShowUserPicker((v) => !v)}
            aria-label="Cambiar persona"
          >
            <IconUser size={15} />
            <span>{currentUser}</span>
          </button>
          <button
            type="button"
            className={`icon-btn ${pushSubscribed ? "push-active" : "push-off"}`}
            onClick={() => setShowPushPanel((v) => !v)}
            aria-label="Notificaciones al teléfono"
            title={pushSubscribed ? "Alertas activas en este teléfono" : "Activar alertas al teléfono"}
          >
            <IconBell size={18} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={toggleSound}
            aria-label={soundEnabled ? "Silenciar" : "Activar sonido"}
          >
            {soundEnabled ? <IconSoundOn size={18} /> : <IconSoundOff size={18} />}
          </button>
        </div>
      </header>

      {showPushPanel && (
        <div className="push-panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <div>
              <div style={{ fontWeight: 900, fontSize: 14 }}>
                Alertas al teléfono {pushSubscribed ? "· Activas" : "· Inactivas"}
              </div>
              <div style={{ fontSize: 12, color: "var(--duo-wolf)", fontWeight: 700, marginTop: 2 }}>
                Pipí: 10 min antes y al despertar · Popó: post-comida y 15 min antes · Comida: 15 min antes. Silencio al dormir y 11:30 p.m.–6:30 a.m.
              </div>
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setShowPushPanel(false)}
              aria-label="Cerrar panel de alertas"
            >
              <IconClose size={16} />
            </button>
          </div>
          {!pushSupported ? (
            <div style={{ fontSize: 12, color: "#D97706", fontWeight: 800, marginTop: 8 }}>
              En iPhone/iOS instala la app en pantalla de inicio (Compartir → Agregar a inicio) para habilitar notificaciones push.
            </div>
          ) : pushPermission === "denied" ? (
            <div style={{ fontSize: 12, color: "#DC2626", fontWeight: 800, marginTop: 8 }}>
              Notificaciones bloqueadas en el navegador. Habilítalas en la configuración del sitio y vuelve a tocar aquí.
            </div>
          ) : pushSubscribed ? (
            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
              <button
                type="button"
                className="duo-btn duo-btn-green"
                style={{ flex: 1, padding: "9px 12px", fontSize: 13 }}
                onClick={sendTestPush}
                disabled={pushBusy}
              >
                {pushBusy ? "Enviando..." : "Probar alerta ahora"}
              </button>
              <button
                type="button"
                className="duo-btn duo-btn-outline"
                style={{ padding: "9px 12px", fontSize: 13 }}
                onClick={disablePushNotifications}
                disabled={pushBusy}
              >
                Desactivar
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="duo-btn duo-btn-blue duo-btn-full"
              style={{ marginTop: 10, padding: "10px 14px", fontSize: 13 }}
              onClick={enablePushNotifications}
              disabled={pushBusy}
            >
              {pushBusy ? "Activando..." : "Activar notificaciones reales en este teléfono"}
            </button>
          )}
        </div>
      )}

      {showUserPicker && (
        <div className="user-picker-bar">
          <span style={{ fontSize: 12, fontWeight: 800, color: "var(--duo-wolf)" }}>
            ¿Quién registra?
          </span>
          <div className="chip-row" style={{ marginTop: 6 }}>
            {settings.family_members.map((m) => (
              <button
                key={m}
                type="button"
                className={`chip ${currentUser === m ? "active" : ""}`}
                onClick={() => selectUser(m)}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      )}

      {toast && <div className="toast-banner">{toast}</div>}

      <main className="main-content">
        {loading ? (
          <div style={{ textAlign: "center", padding: "60px 20px", color: "var(--duo-wolf)", fontWeight: 800 }}>
            Calibrando predictor canino...
          </div>
        ) : (
          <>
            {/* ================= TAB 1: INICIO ================= */}
            {tab === "inicio" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {/* Expert Canine AI Radar Banner */}
                {radarAlert && (
                  <section
                    className={`ai-radar-card ${
                      radarAlert.pred.status === "urgente"
                        ? "urgent"
                        : radarAlert.pred.status === "pronto"
                        ? "warn"
                        : "ok"
                    }`}
                  >
                    <div className="ai-radar-top">
                      <span className="ai-badge">
                        <IconSparkle size={14} />
                        EXPERTO CANINO · IA {radarAlert.pred.confidence}%
                      </span>
                      <span className="ai-radar-eta">
                        {radarAlert.pred.postWakeActive
                          ? "Ventana post-sueño"
                          : radarAlert.pred.gastrocolicActive
                          ? "Ventana post-comida"
                          : formatCountdown(radarAlert.pred.minutesUntil)}
                      </span>
                    </div>
                    <div className="ai-radar-title">
                      {radarAlert.dogName}:{" "}
                      {radarAlert.pred.eventType === "pipi"
                        ? "Próximo pipí estimado"
                        : radarAlert.pred.eventType === "popo"
                        ? "Próximo popó estimado"
                        : "Próxima comida"}{" "}
                      ~{formatTime(radarAlert.pred.nextAtMs)}
                    </div>
                    <div className="ai-radar-sub">{radarAlert.pred.reason}</div>
                  </section>
                )}

                {/* Dog Cards */}
                <div className="dogs-grid">
                  {(["abi", "tobi"] as RealDogSlug[]).map((slug) => {
                    const meta = DOG_PROFILES[slug];
                    const report = predictions[slug];
                    const mood = getMoodForDog(report);
                    return (
                      <section key={slug} className={`dog-card ${slug}`}>
                        <div className="dog-card-top">
                          <div className="dog-avatar-wrap">
                            <DogAvatar
                              config={dogAvatars[slug]}
                              dogName={meta.name}
                              mood={mood}
                              size={88}
                              interactive
                              onBark={() =>
                                playDogBark(dogAvatars[slug].bark, soundEnabled)
                              }
                            />
                          </div>
                          <div className="dog-meta">
                            <div className="dog-name-row">
                              <h2 className="dog-name">{meta.name}</h2>
                              <button
                                type="button"
                                className="confidence-pill"
                                onClick={() => {
                                  setProfileDog(slug);
                                  setTab("perfiles");
                                }}
                                title="Ver perfil y seguridad de predicciones"
                              >
                                IA {report.overallConfidence}%
                              </button>
                            </div>
                            <div className="breed-tag">
                              {meta.breed} · {report.ageSummary} ({report.lifeStageLabel})
                            </div>
                            <div className="dog-last-summary">
                              Últ. pipí: {formatElapsedShort(report.pipi.lastAtIso, nowMs)} · popó:{" "}
                              {formatElapsedShort(report.popo.lastAtIso, nowMs)}
                            </div>
                            <div className="dog-sleep-row">
                              {report.sleep.isSleeping ? (
                                <span className="sleep-pill active">
                                  <IconMoon size={13} />
                                  Durmiendo hace {report.sleep.sleepingMinutes} min
                                </span>
                              ) : (
                                <span className="sleep-pill">
                                  <IconMoon size={13} />
                                  Sueño hoy: {report.sleep.sleepTodayHours} h
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Live Predictions Grid */}
                        <div className="pred-grid">
                          {renderPredChip(
                            slug,
                            report.pipi,
                            "Pipí",
                            <IconPipi size={15} />
                          )}
                          {renderPredChip(
                            slug,
                            report.popo,
                            "Popó",
                            <IconPopo size={15} />
                          )}
                          {renderPredChip(
                            slug,
                            report.comida,
                            "Comida",
                            <IconComida size={15} />
                          )}
                        </div>

                        {/* Post-Wake, Health, or Gastrocolic Micro-Alert */}
                        {(report.pipi.postWakeActive ||
                          report.popo.gastrocolicActive ||
                          report.popo.healthAlert) && (
                          <div className="dog-inline-alert">
                            <IconSparkle size={14} />
                            <span>
                              {report.pipi.postWakeActive
                                ? report.pipi.reason
                                : report.popo.healthAlert || report.popo.reason}
                            </span>
                          </div>
                        )}

                        {/* 1-tap Action Buttons */}
                        <div className="duo-actions duo-actions-3">
                          <button
                            type="button"
                            className="duo-btn duo-btn-blue"
                            onClick={() => openLogModal(slug, "pipi")}
                          >
                            <IconPipiLight size={18} />
                            <span>Pipí</span>
                          </button>
                          <button
                            type="button"
                            className="duo-btn duo-btn-orange"
                            onClick={() => openLogModal(slug, "popo")}
                          >
                            <IconPopoLight size={18} />
                            <span>Popó</span>
                          </button>
                          <button
                            type="button"
                            className="duo-btn duo-btn-green"
                            onClick={() => openLogModal(slug, "comida")}
                          >
                            <IconComidaLight size={18} />
                            <span>Comida</span>
                          </button>
                        </div>

                        {/* 1-tap Sleep / Wake Control */}
                        <button
                          type="button"
                          className={`duo-sleep-btn ${report.sleep.isSleeping ? "sleeping" : ""}`}
                          onClick={() => toggleSleep(slug)}
                          disabled={sleepBusyDog === slug}
                        >
                          {report.sleep.isSleeping ? (
                            <>
                              <IconSun size={17} />
                              <span>
                                {sleepBusyDog === slug
                                  ? "Registrando..."
                                  : `Despertó (durmió ${report.sleep.sleepingMinutes} min)`}
                              </span>
                            </>
                          ) : (
                            <>
                              <IconMoonLight size={16} />
                              <span>
                                {sleepBusyDog === slug ? "Registrando..." : "Se durmió (control de sueño)"}
                              </span>
                            </>
                          )}
                        </button>
                      </section>
                    );
                  })}
                </div>

                {/* Mystery Hallazgo Card */}
                <section className="mystery-card">
                  <div>
                    <div style={{ fontWeight: 900, fontSize: 15 }}>
                      ¿Encontraste pipí o popó sin saber de quién?
                    </div>
                    <div style={{ fontSize: 12, color: "var(--duo-wolf)", fontWeight: 700, marginTop: 2 }}>
                      {unknownTodayCount > 0
                        ? `Hay ${unknownTodayCount} hallazgo(s) de hoy sin asignar en Historial.`
                        : "Regístralo rápido y después alguien en casa lo asigna."}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                    <button
                      type="button"
                      className="duo-btn duo-btn-outline"
                      style={{ flex: 1 }}
                      onClick={() => openLogModal("unknown", "pipi")}
                    >
                      <IconSearch size={16} />
                      <span>Pipí hallado</span>
                    </button>
                    <button
                      type="button"
                      className="duo-btn duo-btn-outline"
                      style={{ flex: 1 }}
                      onClick={() => openLogModal("unknown", "popo")}
                    >
                      <IconSearch size={16} />
                      <span>Popó hallado</span>
                    </button>
                  </div>
                </section>
              </div>
            )}

            {/* ================= TAB 2: HISTORIAL ================= */}
            {tab === "historial" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <h2 style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>Historial familiar</h2>
                  <span style={{ fontSize: 12, fontWeight: 800, color: "var(--duo-wolf)" }}>
                    {logs.length} registros
                  </span>
                </div>

                <div className="chip-row">
                  {(["all", "abi", "tobi", "unknown"] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      className={`chip ${filterDog === d ? "active" : ""}`}
                      onClick={() => setFilterDog(d)}
                    >
                      {d === "all"
                        ? "Todos"
                        : d === "unknown"
                        ? "Sin asignar"
                        : DOG_PROFILES[d].name}
                    </button>
                  ))}
                </div>

                <div className="chip-row">
                  {(["all", "pipi", "popo", "comida", "sueno"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      className={`chip ${filterType === t ? "active" : ""}`}
                      onClick={() => setFilterType(t)}
                    >
                      {t === "all"
                        ? "Todo"
                        : t === "pipi"
                        ? "Pipí"
                        : t === "popo"
                        ? "Popó"
                        : t === "comida"
                        ? "Comida"
                        : "Sueño"}
                    </button>
                  ))}
                </div>

                {groupedLogs.length === 0 ? (
                  <div style={{ textAlign: "center", padding: 32, color: "var(--duo-wolf)", fontWeight: 700 }}>
                    No hay registros con este filtro.
                  </div>
                ) : (
                  groupedLogs.map(([dayKey, dayLogs]) => (
                    <div key={dayKey} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      <div className="day-group-title">{formatDayHeading(dayKey)}</div>
                      {dayLogs.map((l) => {
                        const who =
                          l.dog_slug === "unknown"
                            ? "¿Abi o Tobi?"
                            : DOG_PROFILES[l.dog_slug].name;
                        const evLabel =
                          l.event_type === "pipi"
                            ? "Pipí"
                            : l.event_type === "popo"
                            ? "Popó"
                            : l.event_type === "comida"
                            ? "Comida"
                            : l.event_type === "sueno_inicio"
                            ? "Se durmió"
                            : l.event_type === "sueno_fin"
                            ? "Despertó"
                            : l.event_type;
                        return (
                          <div key={l.id} className="log-item">
                            <div className="log-icon">
                              {l.event_type === "pipi" ? (
                                <IconPipi size={22} />
                              ) : l.event_type === "popo" ? (
                                <IconPopo size={22} />
                              ) : l.event_type === "sueno_inicio" ? (
                                <IconMoon size={22} />
                              ) : l.event_type === "sueno_fin" ? (
                                <IconSun size={22} />
                              ) : (
                                <IconComida size={22} />
                              )}
                            </div>
                            <div className="log-body">
                              <div className="log-title">
                                <span>
                                  {who} · {evLabel}
                                </span>
                                <span className="log-meta">{formatTime(l.occurred_at)}</span>
                              </div>
                              <div className="log-meta" style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 2 }}>
                                <span>Por {l.logged_by}</span>
                                {l.timing_mode === "encontrado" && (
                                  <span className="pill-tag pill-encontrado">Hallazgo</span>
                                )}
                                {l.consistency && (
                                  <span className={`pill-tag pill-${l.consistency}`}>
                                    {l.consistency}
                                  </span>
                                )}
                              </div>
                              {l.notes && <div className="log-note">{l.notes}</div>}
                              {l.dog_slug === "unknown" && (
                                <div className="claim-row">
                                  <button
                                    type="button"
                                    className="mini-btn"
                                    onClick={() => claimUnknownLog(l.id, "abi")}
                                  >
                                    Fue Abi
                                  </button>
                                  <button
                                    type="button"
                                    className="mini-btn"
                                    onClick={() => claimUnknownLog(l.id, "tobi")}
                                  >
                                    Fue Tobi
                                  </button>
                                </div>
                              )}
                            </div>
                            <button
                              type="button"
                              className="mini-btn del"
                              onClick={() => deleteLog(l.id)}
                              aria-label="Eliminar registro"
                            >
                              <IconClose size={14} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* ================= TAB 3: PENDIENTES ================= */}
            {tab === "pendientes" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>Pendientes e Higiene</h2>
                    <div style={{ fontSize: 12, color: "var(--duo-wolf)", fontWeight: 700 }}>
                      Cuidados puntuales y de higiene (sin rutinas de comida)
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`chip ${showGTasksPanel ? "active" : ""}`}
                    onClick={() => setShowGTasksPanel((v) => !v)}
                  >
                    Google Tasks
                  </button>
                </div>

                {/* Google Tasks Import / Export Drawer */}
                {showGTasksPanel && (
                  <section className="gtasks-card">
                    <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 4 }}>
                      Puente con Google Tasks
                    </div>
                    <div style={{ fontSize: 12, color: "var(--duo-wolf)", fontWeight: 700, marginBottom: 10 }}>
                      Copia tus pendientes activos para pegarlos en Google Tasks o pega una lista desde Google Tasks (una tarea por línea) para importarla aquí.
                    </div>
                    <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="duo-btn duo-btn-blue"
                        style={{ flex: 1, minWidth: 140 }}
                        onClick={copyForGoogleTasks}
                      >
                        <IconShare size={15} />
                        <span>Copiar pendientes</span>
                      </button>
                      <a
                        href="https://tasks.google.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="duo-btn duo-btn-outline"
                        style={{ flex: 1, minWidth: 140, textDecoration: "none", textAlign: "center" }}
                      >
                        Abrir Google Tasks
                      </a>
                    </div>

                    <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 6 }}>
                      Importar lista pegada (1 pendiente por línea):
                    </div>
                    <textarea
                      className="duo-input"
                      rows={3}
                      placeholder={"Comprar perrarina 2 kg\nCita de vacunas\nCortar uñas a Tobi"}
                      value={gTasksImportText}
                      onChange={(e) => setGTasksImportText(e.target.value)}
                    />
                    <div style={{ display: "flex", gap: 8, marginTop: 8, alignItems: "center" }}>
                      <div className="chip-row" style={{ flex: 1 }}>
                        {(["ambos", "abi", "tobi"] as TaskDogSlug[]).map((d) => (
                          <button
                            key={d}
                            type="button"
                            className={`chip ${gTasksImportDog === d ? "active" : ""}`}
                            onClick={() => setGTasksImportDog(d)}
                          >
                            {d === "ambos" ? "Ambos" : DOG_PROFILES[d].name}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        className="duo-btn duo-btn-green"
                        onClick={importFromGoogleTasks}
                        disabled={!gTasksImportText.trim()}
                      >
                        Importar
                      </button>
                    </div>
                  </section>
                )}

                {/* Quick-add Pending Task Form */}
                <form className="task-form-card" onSubmit={addTask}>
                  <input
                    className="duo-input"
                    placeholder="Agregar pendiente puntual (ej. Comprar croquetas, Baño...)"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    required
                  />
                  <input
                    className="duo-input"
                    placeholder="Nota opcional (ej. Bolsa de 2 kg, veterinario...)"
                    value={newTaskDetails}
                    onChange={(e) => setNewTaskDetails(e.target.value)}
                  />
                  <div className="task-form-row">
                    <div className="chip-row">
                      {(["ambos", "abi", "tobi"] as TaskDogSlug[]).map((d) => (
                        <button
                          key={d}
                          type="button"
                          className={`chip ${newTaskDog === d ? "active" : ""}`}
                          onClick={() => setNewTaskDog(d)}
                        >
                          {d === "ambos" ? "Ambos" : DOG_PROFILES[d].name}
                        </button>
                      ))}
                    </div>
                    <div className="chip-row">
                      {(["pendiente", "higiene", "salud"] as TaskCategory[]).map((c) => (
                        <button
                          key={c}
                          type="button"
                          className={`chip ${newTaskCat === c ? "active" : ""}`}
                          onClick={() => setNewTaskCat(c)}
                        >
                          {c === "pendiente" ? "Pendiente" : c === "higiene" ? "Higiene" : "Salud"}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="task-form-row">
                    <label className="mini-field">
                      <span>Repetir cada (días, opc.)</span>
                      <input
                        type="number"
                        min={1}
                        max={365}
                        className="duo-input"
                        placeholder="Ej. 2 o 25"
                        value={newTaskRecurrence}
                        onChange={(e) => setNewTaskRecurrence(e.target.value)}
                      />
                    </label>
                    <label className="mini-field">
                      <span>Fecha límite (opc.)</span>
                      <input
                        type="date"
                        className="duo-input"
                        value={newTaskDue}
                        onChange={(e) => setNewTaskDue(e.target.value)}
                      />
                    </label>
                  </div>
                  <button type="submit" className="duo-btn duo-btn-green duo-btn-full">
                    Agregar pendiente
                  </button>
                </form>

                {/* Filters */}
                <div className="chip-row">
                  {(["all", "pendiente", "higiene", "salud"] as const).map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`chip ${taskFilterCat === c ? "active" : ""}`}
                      onClick={() => setTaskFilterCat(c)}
                    >
                      {c === "all"
                        ? "Todos"
                        : c === "pendiente"
                        ? "Pendientes"
                        : c === "higiene"
                        ? "Higiene"
                        : "Salud"}
                    </button>
                  ))}
                  <span style={{ width: 6 }} />
                  {(["all", "abi", "tobi"] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      className={`chip ${taskFilterDog === d ? "active" : ""}`}
                      onClick={() => setTaskFilterDog(d)}
                    >
                      {d === "all" ? "Ambos" : DOG_PROFILES[d].name}
                    </button>
                  ))}
                </div>

                {/* Tasks List */}
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {filteredTasks.length === 0 ? (
                    <div style={{ textAlign: "center", padding: 28, color: "var(--duo-wolf)", fontWeight: 700 }}>
                      Sin pendientes en esta categoría.
                    </div>
                  ) : (
                    filteredTasks.map((t) => {
                      const dueAgain = isRecurringTaskDueAgain(t, nowMs);
                      const isVisuallyDone = t.completed && !dueAgain;
                      const nextDays = daysUntilNextRecurrence(t, nowMs);
                      const whoLabel =
                        t.dog_slug === "ambos" ? "Ambos" : DOG_PROFILES[t.dog_slug].name;
                      return (
                        <div
                          key={t.id}
                          className={`routine-card ${isVisuallyDone ? "done" : ""}`}
                        >
                          <button
                            type="button"
                            className={`routine-check ${isVisuallyDone ? "done" : ""}`}
                            onClick={() => toggleTask(t)}
                            aria-label="Completar pendiente"
                          >
                            {isVisuallyDone && <IconCheck size={16} />}
                          </button>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                              <span
                                style={{
                                  fontWeight: 800,
                                  fontSize: 15,
                                  textDecoration: isVisuallyDone ? "line-through" : "none",
                                }}
                              >
                                {t.title}
                              </span>
                              <span className={`task-tag cat-${t.category}`}>
                                {t.category}
                              </span>
                              <span className="task-tag dog">{whoLabel}</span>
                              {t.recurrence_days && (
                                <span className="task-tag">Cada {t.recurrence_days}d</span>
                              )}
                            </div>
                            {t.details && (
                              <div style={{ fontSize: 12.5, color: "var(--duo-wolf)", marginTop: 3, fontWeight: 600 }}>
                                {t.details}
                              </div>
                            )}
                            <div style={{ fontSize: 11.5, color: "var(--duo-wolf)", marginTop: 4, fontWeight: 700 }}>
                              {dueAgain
                                ? "Toca hacerlo de nuevo"
                                : isVisuallyDone
                                ? `Hecho por ${t.completed_by || "Casa"}${
                                    nextDays !== null ? ` · Próximo en ${nextDays}d` : ""
                                  }`
                                : t.due_date
                                ? `Fecha sugerida: ${t.due_date}`
                                : `Agregado por ${t.created_by}`}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="mini-btn del"
                            onClick={() => deleteTask(t.id)}
                            aria-label="Eliminar pendiente"
                          >
                            <IconClose size={14} />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* ================= TAB 4: PERFILES ================= */}
            {tab === "perfiles" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <h2 style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>Perfiles e IA</h2>
                  <div className="chip-row">
                    {(["abi", "tobi"] as RealDogSlug[]).map((slug) => (
                      <button
                        key={slug}
                        type="button"
                        className={`chip ${profileDog === slug ? "active" : ""}`}
                        onClick={() => {
                          setProfileDog(slug);
                          setEditingProfile(false);
                        }}
                      >
                        {DOG_PROFILES[slug].name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dog Hero Profile Card */}
                <section className={`profile-hero-card ${profileDog}`}>
                  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    <DogAvatar
                      config={dogAvatars[profileDog]}
                      dogName={DOG_PROFILES[profileDog].name}
                      mood={getMoodForDog(currentProfileReport)}
                      size={92}
                      interactive
                      onBark={() =>
                        playDogBark(dogAvatars[profileDog].bark, soundEnabled)
                      }
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <h3 style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>
                          {DOG_PROFILES[profileDog].name}
                        </h3>
                        <span className="stage-pill">{currentProfileReport.lifeStageLabel}</span>
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 800, color: "var(--duo-wolf)", marginTop: 2 }}>
                        {DOG_PROFILES[profileDog].breed} · {currentProfileReport.ageSummary} ·{" "}
                        {currentBio.weight_kg} kg
                      </div>
                      <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="mini-btn"
                          onClick={() => setCustomizingDog(profileDog)}
                        >
                          <IconPalette size={14} />
                          <span>Avatar</span>
                        </button>
                        <button
                          type="button"
                          className="mini-btn"
                          onClick={() =>
                            editingProfile
                              ? setEditingProfile(false)
                              : startEditingProfile(profileDog)
                          }
                        >
                          <span>{editingProfile ? "Cancelar edición" : "Editar ficha"}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Global Confidence Meter */}
                  <div className="confidence-box">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 900, textTransform: "uppercase", color: "var(--duo-wolf)" }}>
                          Seguridad de predicciones IA
                        </div>
                        <div style={{ fontSize: 12, fontWeight: 700, color: "var(--duo-wolf)" }}>
                          Fase: <strong>{currentProfileReport.confidenceStage}</strong> ·{" "}
                          {currentProfileReport.totalSamples} registros en{" "}
                          {currentProfileReport.observedDays} día(s)
                        </div>
                      </div>
                      <div className="confidence-big">{currentProfileReport.overallConfidence}%</div>
                    </div>
                    <div className="progress-track" style={{ marginTop: 8 }}>
                      <div
                        className="progress-fill"
                        style={{ width: `${currentProfileReport.overallConfidence}%` }}
                      />
                    </div>
                  </div>
                </section>

                {/* Editable Bio Profile Form */}
                {editingProfile && (
                  <form className="task-form-card" onSubmit={saveBioProfile}>
                    <div style={{ fontWeight: 900, fontSize: 15 }}>
                      Editar datos de {DOG_PROFILES[profileDog].name} (alimentan la IA)
                    </div>
                    <div className="task-form-row">
                      <label className="mini-field">
                        <span>Edad (años)</span>
                        <input
                          type="number"
                          min={0}
                          max={25}
                          className="duo-input"
                          value={draftYears}
                          onChange={(e) => setDraftYears(e.target.value)}
                        />
                      </label>
                      <label className="mini-field">
                        <span>Edad (meses extra)</span>
                        <input
                          type="number"
                          min={0}
                          max={11}
                          className="duo-input"
                          value={draftMonths}
                          onChange={(e) => setDraftMonths(e.target.value)}
                        />
                      </label>
                    </div>
                    <div className="task-form-row">
                      <label className="mini-field">
                        <span>Peso (kg)</span>
                        <input
                          type="number"
                          step="0.1"
                          min={0.5}
                          max={60}
                          className="duo-input"
                          value={draftWeight}
                          onChange={(e) => setDraftWeight(e.target.value)}
                        />
                      </label>
                      <label className="mini-field">
                        <span>Actividad</span>
                        <select
                          className="duo-input"
                          value={draftActivity}
                          onChange={(e) => setDraftActivity(e.target.value as ActivityLevel)}
                        >
                          <option value="baja">Baja</option>
                          <option value="media">Media</option>
                          <option value="alta">Alta</option>
                        </select>
                      </label>
                    </div>
                    <div className="task-form-row">
                      <label className="mini-field">
                        <span>Comidas al día</span>
                        <input
                          type="number"
                          min={1}
                          max={6}
                          className="duo-input"
                          value={draftMealsPerDay}
                          onChange={(e) => setDraftMealsPerDay(e.target.value)}
                        />
                      </label>
                      <label className="mini-field">
                        <span>Porción por toma (g)</span>
                        <input
                          type="number"
                          min={5}
                          max={1000}
                          className="duo-input"
                          value={draftPortion}
                          onChange={(e) => setDraftPortion(e.target.value)}
                        />
                      </label>
                    </div>
                    <label className="mini-field">
                      <span>Horarios objetivo de comida (24h separados por coma)</span>
                      <input
                        className="duo-input"
                        value={draftMealHours}
                        onChange={(e) => setDraftMealHours(e.target.value)}
                        placeholder="07:30, 17:30, 21:00"
                      />
                    </label>
                    <label className="mini-field">
                      <span>Cuidados de raza y alimentación</span>
                      <textarea
                        className="duo-input"
                        rows={2}
                        value={draftBreedNotes}
                        onChange={(e) => setDraftBreedNotes(e.target.value)}
                      />
                    </label>
                    <label className="mini-field">
                      <span>Historial veterinario / vacunas / notas</span>
                      <textarea
                        className="duo-input"
                        rows={2}
                        value={draftVetNotes}
                        onChange={(e) => setDraftVetNotes(e.target.value)}
                      />
                    </label>
                    <button
                      type="submit"
                      className="duo-btn duo-btn-green duo-btn-full"
                      disabled={savingProfile}
                    >
                      {savingProfile ? "Guardando..." : "Guardar y recalibrar IA"}
                    </button>
                  </form>
                )}

                {/* Per-Category AI Confidence Breakdown */}
                <section className="profile-section-card">
                  <div className="profile-section-title">
                    <IconSparkle size={16} />
                    <span>Precisión por categoría</span>
                  </div>
                  {(
                    [
                      { key: "Pipí", pred: currentProfileReport.pipi, color: "var(--duo-blue)" },
                      { key: "Popó", pred: currentProfileReport.popo, color: "var(--duo-orange)" },
                      { key: "Comida", pred: currentProfileReport.comida, color: "var(--duo-green)" },
                    ] as const
                  ).map(({ key, pred, color }) => (
                    <div key={key} className="metric-row">
                      <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800, fontSize: 14 }}>
                        <span>
                          {key} · {pred.sampleCount} registros
                        </span>
                        <span style={{ color }}>{pred.confidence}% seguridad</span>
                      </div>
                      <div className="progress-track" style={{ height: 8, margin: "5px 0" }}>
                        <div
                          style={{
                            height: "100%",
                            width: `${pred.confidence}%`,
                            background: color,
                            borderRadius: 99,
                            transition: "width .3s ease",
                          }}
                        />
                      </div>
                      <div style={{ fontSize: 12, color: "var(--duo-wolf)", fontWeight: 700 }}>
                        Intervalo est.: ~{pred.avgIntervalHours} h
                        {pred.peakHours.length > 0 &&
                          ` · Horas pico: ${pred.peakHours
                            .map((h) => formatHourFloat(h))
                            .join(", ")}`}
                      </div>
                    </div>
                  ))}
                </section>

                {/* Canine Expert Insights */}
                <section className="profile-section-card">
                  <div className="profile-section-title">
                    <IconPaw size={16} />
                    <span>Análisis de Experto Canino</span>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {currentProfileReport.insights.map((ins, i) => (
                      <div key={i} className={`insight-item ${ins.tone}`}>
                        <div style={{ fontWeight: 900, fontSize: 13.5 }}>{ins.title}</div>
                        <div style={{ fontSize: 12.5, marginTop: 2, fontWeight: 600 }}>{ins.detail}</div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Notion & Vet Knowledge Card */}
                <section className="profile-section-card">
                  <div className="profile-section-title">
                    <IconClock size={16} />
                    <span>Ficha de cuidados y veterinario</span>
                  </div>
                  <div className="bio-grid">
                    <div className="bio-stat">
                      <span>Comidas</span>
                      <strong>
                        {currentBio.portion_grams} g × {currentBio.meals_per_day}/día
                      </strong>
                    </div>
                    <div className="bio-stat">
                      <span>Actividad</span>
                      <strong style={{ textTransform: "capitalize" }}>
                        {currentBio.activity_level}
                      </strong>
                    </div>
                  </div>
                  <div className="bio-note-block">
                    <div className="bio-note-label">Cuidados clave de raza</div>
                    <div>{currentBio.breed_notes}</div>
                  </div>
                  <div className="bio-note-block">
                    <div className="bio-note-label">Notas veterinarias</div>
                    <div>{currentBio.vet_notes}</div>
                  </div>
                </section>

                {/* Compact Family Settings Footer */}
                <section className="profile-section-card">
                  <div className="profile-section-title">
                    <IconUser size={16} />
                    <span>Familia en casa</span>
                  </div>
                  <div className="chip-row" style={{ marginBottom: 10 }}>
                    {settings.family_members.map((m) => (
                      <button
                        key={m}
                        type="button"
                        className={`chip ${currentUser === m ? "active" : ""}`}
                        onClick={() => selectUser(m)}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input
                      className="duo-input"
                      placeholder="Agregar familiar..."
                      value={customMemberInput}
                      onChange={(e) => setCustomMemberInput(e.target.value)}
                    />
                    <button
                      type="button"
                      className="duo-btn duo-btn-blue"
                      onClick={addFamilyMember}
                    >
                      Agregar
                    </button>
                  </div>
                </section>
              </div>
            )}
          </>
        )}
      </main>

      {/* Bottom Nav — 4 clean tabs */}
      <nav className="bottom-nav">
        <button
          type="button"
          className={`nav-tab ${tab === "inicio" ? "active" : ""}`}
          onClick={() => setTab("inicio")}
        >
          <span className="nav-emoji">
            <IconHome size={22} />
          </span>
          <span>Inicio</span>
        </button>
        <button
          type="button"
          className={`nav-tab ${tab === "historial" ? "active" : ""}`}
          onClick={() => setTab("historial")}
        >
          <span className="nav-emoji">
            <IconHistory size={22} />
          </span>
          <span>Historial</span>
        </button>
        <button
          type="button"
          className={`nav-tab ${tab === "pendientes" ? "active" : ""}`}
          onClick={() => setTab("pendientes")}
        >
          <span className="nav-emoji" style={{ position: "relative" }}>
            <IconCheck size={22} />
            {pendingTasksCount > 0 && (
              <span className="nav-badge">{pendingTasksCount}</span>
            )}
          </span>
          <span>Pendientes</span>
        </button>
        <button
          type="button"
          className={`nav-tab ${tab === "perfiles" ? "active" : ""}`}
          onClick={() => setTab("perfiles")}
        >
          <span className="nav-emoji">
            <IconPaw size={22} />
          </span>
          <span>Perfiles</span>
        </button>
      </nav>

      {/* Quick Log Modal */}
      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <form
            className="modal-sheet"
            onClick={(e) => e.stopPropagation()}
            onSubmit={submitLog}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 className="modal-title" style={{ margin: 0 }}>
                Registrar{" "}
                {modalType === "pipi"
                  ? "Pipí"
                  : modalType === "popo"
                  ? "Popó"
                  : "Comida"}{" "}
                · {modalDog === "unknown" ? "Sin asignar" : DOG_PROFILES[modalDog].name}
              </h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setModalOpen(false)}
              >
                <IconClose size={18} />
              </button>
            </div>

            <div className="time-picker-box">
              <div style={{ fontSize: 12, fontWeight: 800, color: "var(--duo-wolf)", marginBottom: 6 }}>
                Hora del evento
              </div>
              <input
                type="time"
                className="time-input"
                value={modalTime}
                onChange={(e) => setModalTime(e.target.value)}
                required
              />
              <div className="time-quick-row">
                {[
                  { label: "Ahora", off: 0 },
                  { label: "-15 min", off: -15 },
                  { label: "-30 min", off: -30 },
                  { label: "-1 h", off: -60 },
                ].map((q) => (
                  <button
                    key={q.label}
                    type="button"
                    className="time-quick-btn"
                    onClick={() => setModalTime(getCurrentTimeHHMM(q.off))}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>

            {modalType === "pipi" && (
              <div style={{ marginTop: 12 }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: "var(--duo-wolf)", marginBottom: 6 }}>
                  Cantidad (ayuda a la IA si hace poquito varias veces)
                </div>
                <div className="option-grid">
                  {(["poquito", "normal", "mucho"] as const).map((vol) => (
                    <button
                      key={vol}
                      type="button"
                      className={`choice-tile ${modalConsistency === vol ? "selected" : ""}`}
                      onClick={() => setModalConsistency(vol)}
                    >
                      {vol === "poquito" ? "Poquito" : vol === "normal" ? "Normal" : "Mucho"}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {modalType === "popo" && (
              <div style={{ marginTop: 12 }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: "var(--duo-wolf)", marginBottom: 6 }}>
                  Consistencia (ayuda a la IA a detectar alertas)
                </div>
                <div className="option-grid">
                  {(["normal", "blando", "liquido"] as const).map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`choice-tile ${modalConsistency === c ? "selected" : ""}`}
                      onClick={() => setModalConsistency(c)}
                    >
                      {c === "normal" ? "Normal" : c === "blando" ? "Blando" : "Líquido"}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div style={{ marginTop: 12 }}>
              <input
                className="duo-input"
                placeholder="Nota opcional (ej. en el patio, tomó mucha agua...)"
                value={modalNotes}
                onChange={(e) => setModalNotes(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="duo-btn duo-btn-green duo-btn-full"
              style={{ marginTop: 14 }}
              disabled={submitting}
            >
              {submitting ? "Guardando..." : "Guardar registro"}
            </button>
          </form>
        </div>
      )}

      {/* Avatar Customizer Modal */}
      {customizingDog && (
        <DogCustomizerModal
          dogName={DOG_PROFILES[customizingDog].name}
          initialConfig={dogAvatars[customizingDog]}
          soundEnabled={soundEnabled}
          saving={savingAvatar}
          onClose={() => setCustomizingDog(null)}
          onSave={saveAvatar}
        />
      )}
    </div>
  );
}
