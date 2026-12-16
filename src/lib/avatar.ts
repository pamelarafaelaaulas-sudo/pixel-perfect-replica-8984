// Student avatar: only option keys are saved (profiles.avatar); the drawing lives in
// src/components/student-avatar.tsx. Unknown or missing keys fall back to the default,
// so an old or tampered row still draws.

type Option = { key: string; label: string; color?: string };

export const AVATAR_PARTS = {
  skin: {
    label: "Tom de pele",
    options: [
      { key: "s1", label: "Pele muito clara", color: "#fde4d0" },
      { key: "s2", label: "Pele clara", color: "#f6cfae" },
      { key: "s3", label: "Pele morena clara", color: "#e3ac80" },
      { key: "s4", label: "Pele morena", color: "#c68a5b" },
      { key: "s5", label: "Pele negra", color: "#96603c" },
      { key: "s6", label: "Pele negra retinta", color: "#5f3b25" },
    ],
  },
  hair: {
    label: "Cabelo",
    options: [
      { key: "curto", label: "Curto" },
      { key: "topete", label: "Topete" },
      { key: "afro", label: "Black power" },
      { key: "cachos", label: "Cacheado" },
      { key: "longo", label: "Longo" },
      { key: "coque", label: "Coque" },
      { key: "trancas", label: "Tranças" },
      { key: "careca", label: "Sem cabelo" },
    ],
  },
  hairColor: {
    label: "Cor do cabelo",
    options: [
      { key: "preto", label: "Preto", color: "#1f1a17" },
      { key: "castanho", label: "Castanho", color: "#5b3a24" },
      { key: "loiro", label: "Loiro", color: "#d9a441" },
      { key: "ruivo", label: "Ruivo", color: "#b4512a" },
      { key: "grisalho", label: "Grisalho", color: "#9ca3af" },
      { key: "azul", label: "Azul", color: "#2563eb" },
      { key: "rosa", label: "Rosa", color: "#ec4899" },
      { key: "roxo", label: "Roxo", color: "#7c3aed" },
    ],
  },
  eyes: {
    label: "Olhos",
    options: [
      { key: "normal", label: "Atentos" },
      { key: "grandes", label: "Curiosos" },
      { key: "feliz", label: "Sorrindo" },
      { key: "piscando", label: "Piscando" },
    ],
  },
  mouth: {
    label: "Boca",
    options: [
      { key: "sorriso", label: "Sorriso" },
      { key: "sorrisao", label: "Sorrisão" },
      { key: "aparelho", label: "Aparelho" },
      { key: "serio", label: "Concentrado" },
    ],
  },
  accessory: {
    label: "Acessório",
    options: [
      { key: "nenhum", label: "Nenhum" },
      { key: "oculos", label: "Óculos" },
      { key: "redondos", label: "Óculos redondos" },
      { key: "protecao", label: "Óculos de laboratório" },
      { key: "fone", label: "Fone de ouvido" },
    ],
  },
  outfit: {
    label: "Roupa",
    options: [
      { key: "camiseta", label: "Camiseta" },
      { key: "moletom", label: "Moletom" },
      { key: "jaleco", label: "Jaleco de laboratório" },
    ],
  },
  outfitColor: {
    label: "Cor da roupa",
    options: [
      { key: "roxo", label: "Roxo", color: "#6d28d9" },
      { key: "azul", label: "Azul", color: "#2563eb" },
      { key: "amarelo", label: "Amarelo", color: "#eab308" },
      { key: "verde", label: "Verde", color: "#16a34a" },
      { key: "vermelho", label: "Vermelho", color: "#dc2626" },
      { key: "preto", label: "Preto", color: "#1f2937" },
      { key: "branco", label: "Branco", color: "#f1f5f9" },
    ],
  },
  extra: {
    label: "Item de pesquisador",
    options: [
      { key: "nenhum", label: "Nenhum" },
      { key: "cracha", label: "Crachá da FECITI" },
      { key: "medalha", label: "Medalha" },
    ],
  },
  bg: {
    label: "Fundo",
    options: [
      { key: "lilas", label: "Lilás", color: "#ddd6fe" },
      { key: "azul", label: "Azul", color: "#bfdbfe" },
      { key: "amarelo", label: "Amarelo", color: "#fde68a" },
      { key: "verde", label: "Verde", color: "#bbf7d0" },
      { key: "rosa", label: "Rosa", color: "#fbcfe8" },
      { key: "cinza", label: "Cinza", color: "#e2e8f0" },
    ],
  },
} as const satisfies Record<string, { label: string; options: readonly Option[] }>;

export type AvatarPart = keyof typeof AVATAR_PARTS;
export type AvatarConfig = { [K in AvatarPart]: (typeof AVATAR_PARTS)[K]["options"][number]["key"] };

export const AVATAR_PART_ORDER: AvatarPart[] = [
  "skin", "hair", "hairColor", "eyes", "mouth", "accessory", "outfit", "outfitColor", "extra", "bg",
];

export const DEFAULT_AVATAR: AvatarConfig = {
  skin: "s3", hair: "curto", hairColor: "castanho", eyes: "normal", mouth: "sorriso",
  accessory: "nenhum", outfit: "camiseta", outfitColor: "roxo", extra: "nenhum", bg: "lilas",
};

/** Saved value → drawable choices; null when nothing was saved yet. */
export function parseAvatar(value: unknown): AvatarConfig | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  const out: Record<string, string> = { ...DEFAULT_AVATAR };
  for (const part of AVATAR_PART_ORDER) {
    const v = raw[part];
    if (typeof v === "string" && AVATAR_PARTS[part].options.some((o) => o.key === v)) out[part] = v;
  }
  return out as AvatarConfig;
}

export function avatarColor(part: "skin" | "hairColor" | "outfitColor" | "bg", key: string): string {
  const options: readonly Option[] = AVATAR_PARTS[part].options;
  return options.find((o) => o.key === key)?.color ?? options[0]?.color ?? "#cccccc";
}

/** `rand` returns 0 ≤ n < 1 (Math.random in the app, fixed in tests). */
export function randomAvatar(rand: () => number): AvatarConfig {
  const out: Record<string, string> = {};
  for (const part of AVATAR_PART_ORDER) {
    const options = AVATAR_PARTS[part].options;
    out[part] = options[Math.min(options.length - 1, Math.floor(rand() * options.length))]?.key ?? DEFAULT_AVATAR[part];
  }
  return out as AvatarConfig;
}

export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase() || "?";
}
