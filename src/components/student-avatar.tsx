import { useId } from "react";
import { avatarColor, initialsOf, parseAvatar, type AvatarConfig } from "@/lib/avatar";
import { cn } from "@/lib/utils";

const INK = "#1f2937";

/** A person's avatar, or their initials while they have not made one. */
export function StudentAvatar({
  avatar,
  name,
  className,
}: {
  avatar: unknown;
  name: string;
  className?: string | undefined;
}) {
  const config = parseAvatar(avatar);
  if (!config) {
    return (
      <span
        aria-hidden
        className={cn(
          "grid size-8 shrink-0 place-items-center rounded-full bg-accent text-[0.7em] font-semibold text-accent-foreground",
          className,
        )}
      >
        {initialsOf(name)}
      </span>
    );
  }
  return <AvatarArt config={config} label={`Avatar de ${name}`} className={className} />;
}

export function AvatarArt({ config, label, className }: { config: AvatarConfig; label: string; className?: string | undefined }) {
  const clip = useId();
  const skin = avatarColor("skin", config.skin);
  const hair = avatarColor("hairColor", config.hairColor);
  const cloth = avatarColor("outfitColor", config.outfitColor);
  const bg = avatarColor("bg", config.bg);
  const h = config.hair;
  const cap = "M30 41 C28 21 40 16 50 16 C60 16 72 21 70 41 C67 32 62 28 50 28 C38 28 33 32 30 41 Z";

  return (
    <svg viewBox="0 0 100 100" role="img" aria-label={label} className={cn("size-8 shrink-0 rounded-full", className)}>
      <defs>
        <clipPath id={clip}><circle cx="50" cy="50" r="50" /></clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect width="100" height="100" fill={bg} />

        {/* hair behind the head */}
        {h === "afro" && <circle cx="50" cy="33" r="27" fill={hair} />}
        {h === "longo" && <path d="M27 42 C24 18 40 13 50 13 C60 13 76 18 73 42 L76 80 L24 80 Z" fill={hair} />}
        {h === "coque" && <circle cx="50" cy="13" r="8.5" fill={hair} />}
        {h === "cachos" && (
          <g fill={hair}>
            {[[28, 38], [72, 38], [27, 49], [73, 49], [29, 60], [71, 60], [33, 27], [67, 27]].map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="7.5" />
            ))}
          </g>
        )}
        {h === "trancas" && (
          <g fill={hair}>
            <rect x="23" y="36" width="9" height="44" rx="4.5" />
            <rect x="68" y="36" width="9" height="44" rx="4.5" />
            <g stroke="#000" strokeOpacity="0.25" strokeWidth="1.2">
              {[48, 56, 64, 72].map((y) => (
                <path key={y} d={`M23.5 ${y} L31.5 ${y - 3} M68.5 ${y - 3} L76.5 ${y}`} />
              ))}
            </g>
          </g>
        )}

        {/* body */}
        {config.outfit === "moletom" && <path d="M30 78 C30 62 70 62 70 78 Z" fill={cloth} />}
        {config.outfit === "moletom" && <path d="M30 78 C30 62 70 62 70 78 Z" fill="#000" opacity="0.18" />}
        <path d="M12 100 C12 80 29 72 50 72 C71 72 88 80 88 100 Z" fill={cloth} />
        <rect x="43" y="58" width="14" height="19" rx="7" fill={skin} />
        <rect x="43" y="58" width="14" height="9" fill="#000" opacity="0.1" />
        {config.outfit === "camiseta" && (
          <path d="M41.5 73 Q50 82 58.5 73" fill="none" stroke="#000" strokeOpacity="0.2" strokeWidth="1.6" />
        )}
        {config.outfit === "moletom" && (
          <g stroke="#fff" strokeOpacity="0.85" strokeWidth="1.4" strokeLinecap="round">
            <path d="M45 78 L45 88 M55 78 L55 88" />
          </g>
        )}
        {config.outfit === "jaleco" && (
          <g fill="#f8fafc" stroke="#cbd5e1" strokeWidth="0.8">
            <path d="M12 100 C12 80 27 73 41 72 L49 91 L49 100 Z" />
            <path d="M88 100 C88 80 73 73 59 72 L51 91 L51 100 Z" />
            <rect x="62" y="87" width="12" height="13" rx="1.5" />
            <path d="M65 87 L65 83 M68.5 87 L68.5 82" stroke="#2563eb" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        )}

        {/* head */}
        <circle cx="31" cy="45" r="4.2" fill={skin} />
        <circle cx="69" cy="45" r="4.2" fill={skin} />
        <ellipse cx="50" cy="42" rx="19" ry="21" fill={skin} />
        <circle cx="37.5" cy="51" r="3.2" fill="#f43f5e" opacity="0.22" />
        <circle cx="62.5" cy="51" r="3.2" fill="#f43f5e" opacity="0.22" />

        {/* hair in front */}
        {h !== "careca" && <path d={cap} fill={hair} />}
        {h === "topete" && <path d="M36 25 C38 8 60 6 66 21 C59 15 49 17 45 27 Z" fill={hair} />}
        {h === "longo" && <path d="M30 41 C32 30 40 26 52 22 C44 30 38 34 30 41 Z" fill="#000" opacity="0.15" />}
        {h === "cachos" && (
          <g fill={hair}>
            {[[35, 26], [42.5, 21], [50, 19], [57.5, 21], [65, 26]].map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="6.5" />
            ))}
          </g>
        )}

        {/* face */}
        <g fill="none" stroke={INK} strokeOpacity="0.75" strokeWidth="1.5" strokeLinecap="round">
          <path d="M37.5 37 Q42 34.6 46 36.8 M54 36.8 Q58 34.6 62.5 37" />
        </g>
        <path d="M50 45.5 Q48.2 49.8 51 50.4" fill="none" stroke="#000" strokeOpacity="0.28" strokeWidth="1.3" strokeLinecap="round" />
        {config.eyes === "normal" && (
          <g fill={INK}><circle cx="42" cy="43" r="2.3" /><circle cx="58" cy="43" r="2.3" /></g>
        )}
        {config.eyes === "grandes" && (
          <g>
            <circle cx="42" cy="43" r="4.3" fill="#fff" /><circle cx="58" cy="43" r="4.3" fill="#fff" />
            <circle cx="42.4" cy="43.4" r="2.5" fill={INK} /><circle cx="58.4" cy="43.4" r="2.5" fill={INK} />
            <circle cx="43.3" cy="42.4" r="0.8" fill="#fff" /><circle cx="59.3" cy="42.4" r="0.8" fill="#fff" />
          </g>
        )}
        {config.eyes === "feliz" && (
          <path d="M39 44.5 Q42 40.5 45 44.5 M55 44.5 Q58 40.5 61 44.5" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
        )}
        {config.eyes === "piscando" && (
          <g>
            <circle cx="42" cy="43" r="2.3" fill={INK} />
            <path d="M55 43.5 Q58 46 61 43.5" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
          </g>
        )}
        {config.mouth === "sorriso" && (
          <path d="M43.5 54 Q50 60 56.5 54" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
        )}
        {config.mouth === "serio" && (
          <path d="M45 56 L55 56" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
        )}
        {config.mouth === "sorrisao" && (
          <g>
            <path d="M42.5 53.5 Q50 64 57.5 53.5 Z" fill="#9f1239" stroke={INK} strokeWidth="1" strokeLinejoin="round" />
            <path d="M44 54 L56 54 Q50 57.5 44 54 Z" fill="#fff" />
          </g>
        )}
        {config.mouth === "aparelho" && (
          <g>
            <path d="M42.5 53.5 Q50 63 57.5 53.5 Z" fill="#fff" stroke={INK} strokeWidth="1" strokeLinejoin="round" />
            <path d="M44.5 55.6 Q50 59.2 55.5 55.6" fill="none" stroke="#64748b" strokeWidth="0.9" />
            <g fill="#64748b">
              <rect x="45.6" y="55.4" width="1.6" height="1.6" /><rect x="49.2" y="56.6" width="1.6" height="1.6" /><rect x="52.8" y="55.4" width="1.6" height="1.6" />
            </g>
          </g>
        )}

        {/* accessories */}
        {config.accessory === "oculos" && (
          <g fill="#fff" fillOpacity="0.25" stroke={INK} strokeWidth="1.5">
            <rect x="35" y="38.5" width="12.5" height="9.5" rx="2.5" /><rect x="52.5" y="38.5" width="12.5" height="9.5" rx="2.5" />
            <path d="M47.5 42 L52.5 42 M35 42 L30.5 41 M65 42 L69.5 41" fill="none" />
          </g>
        )}
        {config.accessory === "redondos" && (
          <g fill="#fff" fillOpacity="0.25" stroke={INK} strokeWidth="1.5">
            <circle cx="41.5" cy="43" r="6" /><circle cx="58.5" cy="43" r="6" />
            <path d="M47.5 42.5 L52.5 42.5 M35.5 42 L30.5 41 M64.5 42 L69.5 41" fill="none" />
          </g>
        )}
        {config.accessory === "protecao" && (
          <g>
            <path d="M31 42 L69 42" stroke="#0f172a" strokeWidth="2.4" />
            <rect x="33.5" y="37" width="33" height="12" rx="5.5" fill="#bae6fd" fillOpacity="0.5" stroke="#0284c7" strokeWidth="1.6" />
            <path d="M37 40 L42 40" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" />
          </g>
        )}
        {config.accessory === "fone" && (
          <g>
            <path d="M28.5 44 C26 12 74 12 71.5 44" fill="none" stroke="#111827" strokeWidth="3" />
            <rect x="24.5" y="38" width="8" height="14" rx="3.5" fill="#111827" /><rect x="67.5" y="38" width="8" height="14" rx="3.5" fill="#111827" />
            <rect x="26" y="41" width="2.2" height="8" rx="1.1" fill="#facc15" /><rect x="71.8" y="41" width="2.2" height="8" rx="1.1" fill="#facc15" />
          </g>
        )}

        {/* researcher items */}
        {config.extra === "cracha" && (
          <g>
            <path d="M42.5 74 L50 87 L57.5 74" fill="none" stroke="#facc15" strokeWidth="1.8" strokeLinejoin="round" />
            <rect x="43" y="85" width="14" height="13" rx="2" fill="#fff" stroke="#94a3b8" strokeWidth="0.7" />
            <rect x="43" y="85" width="14" height="4" rx="2" fill="#6d28d9" />
            <circle cx="47" cy="93" r="1.8" fill="#94a3b8" />
            <path d="M50.5 92 L55 92 M50.5 94.5 L54 94.5" stroke="#94a3b8" strokeWidth="0.9" strokeLinecap="round" />
          </g>
        )}
        {config.extra === "medalha" && (
          <g>
            <path d="M42.5 74 L50 88 L57.5 74" fill="none" stroke="#2563eb" strokeWidth="2.6" strokeLinejoin="round" />
            <circle cx="50" cy="91" r="6" fill="#facc15" stroke="#ca8a04" strokeWidth="1" />
            <path d="M50 87.600 L51.100 90 L53.600 90.200 L51.700 91.900 L52.300 94.400 L50 93.100 L47.700 94.400 L48.300 91.900 L46.400 90.200 L48.900 90 Z" fill="#ca8a04" />
          </g>
        )}
      </g>
    </svg>
  );
}
