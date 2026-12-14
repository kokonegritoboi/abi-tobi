export type DogSlug = "abi" | "tobi" | "unknown";
export type EventType = "pipi" | "popo" | "comida" | "agua" | "cuidado";
export type Consistency = "normal" | "blando" | "liquido" | "accidente" | null;
export type TimingMode = "ahora" | "encontrado";

export interface PatitasLog {
  id: string;
  dog_slug: DogSlug;
  event_type: EventType;
  consistency: Consistency;
  timing_mode: TimingMode;
  logged_by: string;
  notes: string | null;
  occurred_at: string;
  created_at: string;
}

export interface RoutineCheck {
  id: string;
  dog_slug: "abi" | "tobi";
  routine_key: string;
  check_date: string;
  completed_by: string;
  completed_at: string;
}

export interface PatitasSettings {
  id: string;
  pipi_alert_hours: number;
  popo_alert_hours: number;
  family_members: string[];
  updated_at: string;
}

export interface RoutineDefinition {
  key: string;
  dog: "abi" | "tobi";
  title: string;
  timeLabel: string;
  detail: string;
  badge: string;
  category: "comida" | "cuidado";
}

export const DOG_PROFILES = {
  abi: {
    slug: "abi" as const,
    name: "Abi",
    breed: "Chihuahua",
    portion: "60 g (3 comidas)",
    accent: "#FFC800",
    accentDark: "#E5A400",
    softBg: "#FFF9E0",
    tip: "Usa pechera (no collar) y abrígala si hace frío.",
  },
  tobi: {
    slug: "tobi" as const,
    name: "Tobi",
    breed: "Pug",
    portion: "40 g (2 comidas)",
    accent: "#FF9600",
    accentDark: "#CC7800",
    softBg: "#FFF3E0",
    tip: "Porción medida y vigila que no se coma lo de Abi.",
  },
};

export const DAILY_ROUTINES: RoutineDefinition[] = [
  {
    key: "abi_desayuno",
    dog: "abi",
    title: "Desayuno de Abi",
    timeLabel: "7:30 a.m.",
    detail: "Porción medida de 60 g antes de salir.",
    badge: "60 g",
    category: "comida",
  },
  {
    key: "abi_comida",
    dog: "abi",
    title: "Comida de tarde",
    timeLabel: "5:30 p.m.",
    detail: "Segunda toma de 60 g al volver.",
    badge: "60 g",
    category: "comida",
  },
  {
    key: "abi_cena",
    dog: "abi",
    title: "Cena ligera de Abi",
    timeLabel: "9:00 p.m.",
    detail: "Tercera toma pequeña de 60 g (180 g/día).",
    badge: "60 g",
    category: "comida",
  },
  {
    key: "abi_dental",
    dog: "abi",
    title: "Premio o cepillado dental",
    timeLabel: "3× semana",
    detail: "Previene sarro en chihuahuas.",
    badge: "Salud",
    category: "cuidado",
  },
  {
    key: "tobi_desayuno",
    dog: "tobi",
    title: "Desayuno de Tobi",
    timeLabel: "7:30 a.m.",
    detail: "Porción medida de 40 g (evitar sobrepeso).",
    badge: "40 g",
    category: "comida",
  },
  {
    key: "tobi_cena",
    dog: "tobi",
    title: "Cena de Tobi",
    timeLabel: "6:30 p.m.",
    detail: "Segunda toma fija de 40 g, sin sobras.",
    badge: "40 g",
    category: "comida",
  },
  {
    key: "tobi_pliegues",
    dog: "tobi",
    title: "Limpieza de pliegues y ojos",
    timeLabel: "Cada 1–2 días",
    detail: "Paño húmedo y secar muy bien los pliegues.",
    badge: "Higiene",
    category: "cuidado",
  },
  {
    key: "tobi_paseo",
    dog: "tobi",
    title: "Paseo corto en horario fresco",
    timeLabel: "Mañana / tarde",
    detail: "Evitar calor fuerte; siempre con pechera.",
    badge: "Paseo",
    category: "cuidado",
  },
];
