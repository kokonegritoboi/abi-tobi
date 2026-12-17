export type DogSlug = "abi" | "tobi" | "unknown";
export type RealDogSlug = "abi" | "tobi";
export type TaskDogSlug = "abi" | "tobi" | "ambos";
export type EventType = "pipi" | "popo" | "comida" | "agua" | "cuidado" | "sueno_inicio" | "sueno_fin";
export type Consistency = "normal" | "blando" | "liquido" | "accidente" | "poquito" | "mucho" | null;
export type TimingMode = "ahora" | "encontrado";
export type ActivityLevel = "baja" | "media" | "alta";
export type LifeStage = "cachorro" | "joven" | "adulto" | "senior";
export type TaskCategory = "higiene" | "pendiente" | "salud";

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

export interface DogBioProfile {
  age_months: number;
  weight_kg: number;
  activity_level: ActivityLevel;
  meals_per_day: number;
  portion_grams: number;
  target_meal_hours: number[];
  breed_notes: string;
  vet_notes: string;
}

export interface DogProfilesMap {
  abi: DogBioProfile;
  tobi: DogBioProfile;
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

export const DEFAULT_DOG_PROFILES: DogProfilesMap = {
  abi: {
    age_months: 24,
    weight_kg: 2.8,
    activity_level: "media",
    meals_per_day: 3,
    portion_grams: 60,
    target_meal_hours: [7.5, 17.5, 21.0],
    breed_notes:
      "Chihuahua: usar pechera (no collar) para cuidar la tráquea, abrigar si hace frío y evitar ayunos largos para prevenir hipoglucemia. Bolsa de 2 kg ($116) dura ~11 días (180 g/día).",
    vet_notes:
      "Vacunas y desparasitación pendientes de registrar en cartilla veterinaria. Propensa a acumular sarro: cuidado dental 3× semana.",
  },
  tobi: {
    age_months: 24,
    weight_kg: 8.0,
    activity_level: "media",
    meals_per_day: 2,
    portion_grams: 40,
    target_meal_hours: [7.5, 18.5],
    breed_notes:
      "Pug (braquicéfalo): porción estricta de 40 g × 2 (80 g/día), vigilar que no se coma lo de Abi. Paseos cortos en horario fresco siempre con pechera; limpiar y secar bien pliegues faciales.",
    vet_notes:
      "11 dic 2026: revisión veterinaria por ingestión de colilla de cigarro (~05:00) y popó líquido previo; resultado del veterinario: todo bien. Vacunas y desparasitación pendientes de registrar en cartilla.",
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

export interface PatitasTask {
  id: string;
  dog_slug: TaskDogSlug;
  title: string;
  details: string | null;
  category: TaskCategory;
  recurrence_days: number | null;
  due_date: string | null;
  completed: boolean;
  completed_at: string | null;
  completed_by: string | null;
  created_by: string;
  created_at: string;
}

export interface PatitasSettings {
  id: string;
  pipi_alert_hours: number;
  popo_alert_hours: number;
  family_members: string[];
  dog_avatars?: DogAvatarsMap;
  dog_profiles?: DogProfilesMap;
  updated_at: string;
}

export const DOG_PROFILES = {
  abi: {
    slug: "abi" as const,
    name: "Abi",
    breed: "Chihuahua",
    accent: "#FFC800",
    accentDark: "#E5A400",
    softBg: "#FFF9E0",
  },
  tobi: {
    slug: "tobi" as const,
    name: "Tobi",
    breed: "Pug",
    accent: "#FF9600",
    accentDark: "#CC7800",
    softBg: "#FFF3E0",
  },
};
