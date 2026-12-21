import type { ReactElement } from "react";

export const PLAYER_COLORS = ["#E9B44C", "#A8202A", "#17594F", "#16394B", "#7B3FA0", "#D9622B", "#2F8F5B", "#C94F7C"];

export const AVATARS: { id: string; label: string }[] = [
  { id: "capitao", label: "Capitão" },
  { id: "capita", label: "Capitã" },
  { id: "marinheiro", label: "Marinheiro" },
  { id: "cartografa", label: "Cartógrafa" },
  { id: "navegador", label: "Navegador" },
  { id: "corsaria", label: "Corsária" },
  { id: "cozinheiro", label: "Cozinheiro do navio" },
  { id: "papagaio", label: "Papagaio" },
  { id: "polvo", label: "Polvo" },
  { id: "esqueleto", label: "Esqueleto pirata" },
  { id: "contramestre", label: "Contramestre" },
  { id: "cacadora", label: "Caçadora de tesouros" },
];
export const AVATAR_IDS = AVATARS.map((a) => a.id);

const INK = "#211713";
const S = { stroke: INK, strokeWidth: 2.2, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

function Body({ shirt, trim = "#FFF2D6" }: { shirt: string; trim?: string }) {
  return (
    <g>
      <path d="M18 100 C20 80 34 74 50 74 C66 74 80 80 82 100 Z" fill={shirt} {...S} />
      <path d="M42 75 L50 88 L58 75" fill={trim} {...S} />
    </g>
  );
}
function Face({ skin, eyes = true, smile = true }: { skin: string; eyes?: boolean; smile?: boolean }) {
  return (
    <g>
      <ellipse cx="50" cy="54" rx="21" ry="23" fill={skin} {...S} />
      {eyes && (
        <>
          <circle cx="42" cy="52" r="2.6" fill={INK} />
          <circle cx="58" cy="52" r="2.6" fill={INK} />
        </>
      )}
      {smile && <path d="M43 64 Q50 69 57 64" fill="none" {...S} />}
      <path d="M48 57 Q50 60 52 57" fill="none" {...S} strokeWidth={1.6} />
    </g>
  );
}
const Patch = () => (
  <g>
    <path d="M30 44 L70 58" {...S} />
    <ellipse cx="58" cy="52" rx="6" ry="5" fill={INK} />
  </g>
);
const Tricorn = ({ color = "#2a1d18", skull = true, feather }: { color?: string; skull?: boolean; feather?: string }) => (
  <g>
    {feather && <path d="M66 30 C80 14 88 18 84 26 C80 32 72 34 66 34" fill={feather} {...S} />}
    <path d="M16 40 C26 22 40 18 50 18 C60 18 74 22 84 40 C70 34 30 34 16 40 Z" fill={color} {...S} />
    <path d="M22 38 C34 32 66 32 78 38" fill="none" stroke="#E9B44C" strokeWidth="2" />
    {skull && (
      <g>
        <circle cx="50" cy="27" r="4.5" fill="#FFF2D6" />
        <path d="M45 33 L55 37 M55 33 L45 37" stroke="#FFF2D6" strokeWidth="2" />
      </g>
    )}
  </g>
);
const Bandana = ({ color }: { color: string }) => (
  <g>
    <path d="M28 44 C28 26 72 26 72 44 Z" fill={color} {...S} />
    <path d="M70 40 L82 46 L76 50 Z" fill={color} {...S} />
    <circle cx="40" cy="36" r="1.8" fill="#FFF2D6" />
    <circle cx="52" cy="33" r="1.8" fill="#FFF2D6" />
    <circle cx="62" cy="37" r="1.8" fill="#FFF2D6" />
  </g>
);
const Beard = ({ color }: { color: string }) => (
  <path d="M30 58 C30 80 42 86 50 86 C58 86 70 80 70 58 C64 66 58 64 50 64 C42 64 36 66 30 58 Z" fill={color} {...S} />
);
const Mustache = ({ color }: { color: string }) => (
  <path d="M38 62 C44 58 48 60 50 61 C52 60 56 58 62 62 C56 64 52 63 50 62 C48 63 44 64 38 62 Z" fill={color} {...S} strokeWidth={1.6} />
);
const Earring = () => <circle cx="29" cy="60" r="3" fill="none" stroke="#E9B44C" strokeWidth="2.2" />;

const ART: Record<string, () => ReactElement> = {
  capitao: () => (
    <>
      <Body shirt="#A8202A" />
      <Face skin="#E8B48A" />
      <Beard color="#5a3420" />
      <Mustache color="#3d2216" />
      <Patch />
      <Tricorn />
    </>
  ),
  capita: () => (
    <>
      <path d="M26 50 C22 80 30 92 36 96 L64 96 C70 92 78 80 74 50 Z" fill="#7a2b17" {...S} />
      <Body shirt="#16394B" />
      <Face skin="#C98F68" />
      <Earring />
      <Tricorn color="#A8202A" skull={false} feather="#E9B44C" />
    </>
  ),
  marinheiro: () => (
    <>
      <Body shirt="#FFF2D6" trim="#16394B" />
      <path d="M24 86 H76 M22 93 H78" stroke="#16394B" strokeWidth="3.5" />
      <Face skin="#F0C29A" />
      <path d="M30 36 C30 28 70 28 70 36 L72 40 H28 Z" fill="#FFF2D6" {...S} />
      <path d="M28 40 H72" stroke="#16394B" strokeWidth="4" />
    </>
  ),
  cartografa: () => (
    <>
      <circle cx="50" cy="26" r="9" fill="#3d2216" {...S} />
      <Body shirt="#17594F" />
      <Face skin="#D9A27A" />
      <path d="M29 44 C32 28 68 28 71 44 C62 38 38 38 29 44 Z" fill="#3d2216" {...S} />
      <circle cx="42" cy="52" r="6" fill="none" stroke="#E9B44C" strokeWidth="2" />
      <circle cx="58" cy="52" r="6" fill="none" stroke="#E9B44C" strokeWidth="2" />
      <path d="M48 52 H52" stroke="#E9B44C" strokeWidth="2" />
      <rect x="60" y="80" width="22" height="12" rx="4" fill="#F4E1B9" {...S} transform="rotate(-12 71 86)" />
    </>
  ),
  navegador: () => (
    <>
      <Body shirt="#61351F" />
      <Face skin="#B57A55" />
      <Mustache color="#2a1d18" />
      <Bandana color="#16394B" />
      <rect x="66" y="74" width="24" height="7" rx="3" fill="#E9B44C" {...S} transform="rotate(-30 78 77)" />
    </>
  ),
  corsaria: () => (
    <>
      <path d="M26 46 C20 76 26 90 34 96 L66 96 C74 90 80 76 74 46 Z" fill="#211713" {...S} />
      <Body shirt="#541525" />
      <Face skin="#E8B48A" />
      <path d="M36 46 L42 56" stroke="#A8202A" strokeWidth="1.8" />
      <Bandana color="#A8202A" />
      <Earring />
    </>
  ),
  cozinheiro: () => (
    <>
      <Body shirt="#FFF2D6" trim="#A8202A" />
      <Face skin="#F0C29A" />
      <Mustache color="#5a3420" />
      <path d="M32 38 C22 30 28 12 40 18 C42 8 58 8 60 18 C72 12 78 30 68 38 Z" fill="#FFF2D6" {...S} />
      <rect x="32" y="34" width="36" height="7" fill="#FFF2D6" {...S} />
    </>
  ),
  papagaio: () => (
    <>
      <path d="M20 100 C24 78 36 72 50 72 C64 72 76 78 80 100 Z" fill="#2F8F5B" {...S} />
      <ellipse cx="50" cy="50" rx="24" ry="26" fill="#A8202A" {...S} />
      <path d="M36 30 C40 18 48 20 50 26 C54 16 62 18 62 28" fill="#E9B44C" {...S} />
      <circle cx="58" cy="46" r="7" fill="#FFF2D6" {...S} />
      <circle cx="59" cy="46" r="3" fill={INK} />
      <path d="M60 54 C76 54 78 70 66 72 C66 64 62 60 56 60 Z" fill="#E9B44C" {...S} />
      <path d="M58 60 C62 62 64 66 64 70" fill="none" {...S} strokeWidth={1.6} />
    </>
  ),
  polvo: () => (
    <>
      {[20, 32, 44, 56, 68, 80].map((x, i) => (
        <path key={i} d={`M${x} 70 C${x - 6} 84 ${x + 6} 90 ${x} 100`} fill="none" stroke="#C94F7C" strokeWidth="8" strokeLinecap="round" />
      ))}
      <ellipse cx="50" cy="52" rx="28" ry="26" fill="#C94F7C" {...S} />
      <circle cx="41" cy="54" r="5" fill="#FFF2D6" {...S} />
      <circle cx="59" cy="54" r="5" fill="#FFF2D6" {...S} />
      <circle cx="42" cy="55" r="2.2" fill={INK} />
      <circle cx="60" cy="55" r="2.2" fill={INK} />
      <path d="M45 64 Q50 68 55 64" fill="none" {...S} />
      <g transform="translate(0 -6) scale(1)">
        <Tricorn color="#211713" />
      </g>
    </>
  ),
  esqueleto: () => (
    <>
      <Body shirt="#211713" trim="#E9B44C" />
      <ellipse cx="50" cy="52" rx="22" ry="23" fill="#F4E9D2" {...S} />
      <ellipse cx="42" cy="52" rx="5.5" ry="6" fill={INK} />
      <ellipse cx="58" cy="52" rx="5.5" ry="6" fill={INK} />
      <path d="M48 61 L50 57 L52 61 Z" fill={INK} />
      <path d="M40 68 H60 M44 66 V71 M50 66 V71 M56 66 V71" {...S} strokeWidth={1.6} />
      <Bandana color="#541525" />
    </>
  ),
  contramestre: () => (
    <>
      <Body shirt="#17594F" />
      <Face skin="#8E5B3E" />
      <Beard color="#211713" />
      <Mustache color="#211713" />
      <path d="M34 34 C40 28 60 28 66 34" fill="none" stroke="#6e4630" strokeWidth="2" />
      <Earring />
      <circle cx="71" cy="60" r="3" fill="none" stroke="#E9B44C" strokeWidth="2.2" />
    </>
  ),
  cacadora: () => (
    <>
      <path d="M68 50 C80 62 78 84 70 92" fill="none" stroke="#7a2b17" strokeWidth="7" strokeLinecap="round" />
      <Body shirt="#A75B2D" />
      <Face skin="#D9A27A" />
      <ellipse cx="50" cy="36" rx="38" ry="7" fill="#61351F" {...S} />
      <path d="M32 36 C32 18 68 18 68 36 Z" fill="#61351F" {...S} />
      <path d="M33 31 H67" stroke="#E9B44C" strokeWidth="3" />
    </>
  ),
};

export function Avatar({
  id,
  color = "#E9B44C",
  size = 56,
  title,
  dim,
}: {
  id: string;
  color?: string;
  size?: number;
  title?: string;
  dim?: boolean;
}) {
  const Art = ART[id] ?? ART.capitao;
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      role="img"
      aria-label={title ?? AVATARS.find((a) => a.id === id)?.label}
      style={{ filter: dim ? "grayscale(.8) brightness(.7)" : undefined, flex: "none" }}
    >
      <defs>
        <clipPath id={`clip-${id}`}>
          <circle cx="50" cy="50" r="46" />
        </clipPath>
      </defs>
      <circle cx="50" cy="50" r="48" fill={color} />
      <circle cx="50" cy="50" r="44" fill="#F4E1B9" />
      <g clipPath={`url(#clip-${id})`}>
        <rect x="0" y="0" width="100" height="100" fill="#f1d9a8" />
        <Art />
      </g>
      <circle cx="50" cy="50" r="46" fill="none" stroke={INK} strokeWidth="3" />
    </svg>
  );
}
