export type DogSlug = "abi" | "tobi" | "unknown";
export type EventType = "pipi" | "popo" | "comida" | "agua" | "cuidado";
export type Consistency = "normal" | "blando" | "liquido" | "accidente" | null;
export type TimingMode = "ahora" | "encontrado";

export type BreedStyle = "chihuahua" | "pug" | "orejon" | "largo" | "esponjoso";
export type CoatColor =
  | "fawn"
  | "beige_pug"
  | "crema"
  | "apricot"
  | "chocolate"
  | "negro"
  | "blanco"
  | "plata"
  | "canela";
export type MarkingStyle = "solido" | "pecho_blanco" | "mascara" | "manchas" | "bicolor";
export type EyeStyle = "tierno" | "serio" | "puntitos" | "feliz";
export type AccessoryStyle =
  | "ninguno"
  | "collar_verde"
  | "collar_azul"
  | "collar_rojo"
  | "sombrero"
  | "lentes"
  | "mono"
  | "bufanda";
export type BarkStyle = "agudo" | "grave" | "mediano";

export interface DogAvatarConfig {
  breed: BreedStyle;
  coat: CoatColor;
  marking: MarkingStyle;
  eyes: EyeStyle;
  accessory: AccessoryStyle;
  bark: BarkStyle;
}

export interface DogAvatarsMap {
  abi: DogAvatarConfig;
  tobi: DogAvatarConfig;
}

export const DEFAULT_DOG_AVATARS: DogAvatarsMap = {
  abi: {
    breed: "chihuahua",
    coat: "fawn",
    marking: "pecho_blanco",
    eyes: "tierno",
    accessory: "collar_verde",
    bark: "agudo",
  },
  tobi: {
    breed: "pug",
    coat: "beige_pug",
    marking: "mascara",
    eyes: "serio",
    accessory: "ninguno",
    bark: "grave",
  },
};

export const COAT_PALETTES: Record<
  CoatColor,
  { label: string; main: string; dark: string; light: string; earInner: string; nose: string }
> = {
  fawn: { label: "Miel", main: "#E2A25A", dark: "#C4813C", light: "#FBE7CB", earInner: "#FFBCA8", nose: "#6B4335" },
  beige_pug: { label: "Arena Pug", main: "#D6C2A8", dark: "#B59E82", light: "#F6EDE0", earInner: "#9B8676", nose: "#2C2624" },
  crema: { label: "Crema", main: "#FCE8C5", dark: "#E5C797", light: "#FFFFFF", earInner: "#FFC7B8", nose: "#4A433E" },
  apricot: { label: "Chabacano", main: "#F4A460", dark: "#D9823B", light: "#FFE6C7", earInner: "#FFB39E", nose: "#3A332E" },
  chocolate: { label: "Café", main: "#9A6340", dark: "#754629", light: "#E8C7A8", earInner: "#D9957E", nose: "#3A2216" },
  negro: { label: "Negro", main: "#3A3A40", dark: "#242429", light: "#686872", earInner: "#6E555A", nose: "#16161A" },
  blanco: { label: "Blanco", main: "#F2F2F5", dark: "#D9D9E0", light: "#FFFFFF", earInner: "#FFC7CF", nose: "#3E4348" },
  plata: { label: "Plata", main: "#C3C1CC", dark: "#9B98A8", light: "#ECEBF2", earInner: "#E3B8C2", nose: "#383640" },
  canela: { label: "Canela", main: "#C96E4B", dark: "#A35032", light: "#F5CDB8", earInner: "#F2A594", nose: "#38251E" },
};

export const BREED_OPTIONS: { value: BreedStyle; label: string; desc: string }[] = [
  { value: "chihuahua", label: "Chihuahua", desc: "Orejas grandes y cabeza redonda" },
  { value: "pug", label: "Pug", desc: "Redondito, máscara y cola rizada" },
  { value: "orejon", label: "Orejón", desc: "Orejas caídas tipo Beagle/Lab" },
  { value: "largo", label: "Esbelto", desc: "Cuerpo alto tipo Terrier/Salchicha" },
  { value: "esponjoso", label: "Esponjoso", desc: "Nubecita tipo Pomerania/Poodle" },
];

export const MARKING_OPTIONS: { value: MarkingStyle; label: string }[] = [
  { value: "solido", label: "Sólido" },
  { value: "pecho_blanco", label: "Pecho crema" },
  { value: "mascara", label: "Máscara oscura" },
  { value: "manchas", label: "Manchitas" },
  { value: "bicolor", label: "Cejas fuego" },
];

export const EYE_OPTIONS: { value: EyeStyle; label: string }[] = [
  { value: "tierno", label: "Tiernos" },
  { value: "serio", label: "Actitud" },
  { value: "puntitos", label: "Minimal" },
  { value: "feliz", label: "Sonrientes" },
];

export const ACCESSORY_OPTIONS: { value: AccessoryStyle; label: string }[] = [
  { value: "ninguno", label: "Ninguno" },
  { value: "collar_verde", label: "Pechera verde" },
  { value: "collar_azul", label: "Collar azul" },
  { value: "collar_rojo", label: "Collar rojo" },
  { value: "sombrero", label: "Sombrero" },
  { value: "lentes", label: "Lentes" },
  { value: "mono", label: "Moño" },
  { value: "bufanda", label: "Bufanda" },
];

export const BARK_OPTIONS: { value: BarkStyle; label: string }[] = [
  { value: "agudo", label: "Agudo (Yip!)" },
  { value: "grave", label: "Grave (Borf!)" },
  { value: "mediano", label: "Clásico (Guau!)" },
];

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
  dog_avatars?: DogAvatarsMap;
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
    portionShort: "60 g",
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
    portionShort: "40 g",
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
