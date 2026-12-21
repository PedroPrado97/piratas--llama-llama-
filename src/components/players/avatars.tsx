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

const AVATAR_BASE = `${import.meta.env?.BASE_URL ?? "/"}assets/avatars/`;
export const avatarSrc = (id: string) => `${AVATAR_BASE}${AVATAR_IDS.includes(id) ? id : "capitao"}.png`;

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
  const ring = Math.max(2, Math.round(size * 0.05));
  return (
    <span
      role="img"
      aria-label={title ?? AVATARS.find((a) => a.id === id)?.label}
      style={{
        width: size,
        height: size,
        flex: "none",
        display: "inline-block",
        borderRadius: "50%",
        background: "radial-gradient(circle at 50% 35%, #FFF2D6, #e6c993)",
        boxShadow: `0 0 0 ${ring}px ${color}, 0 0 0 ${ring + 2}px #211713, 0 3px 8px rgba(0,0,0,.4)`,
        overflow: "hidden",
        filter: dim ? "grayscale(.8) brightness(.7)" : undefined,
      }}
    >
      <img src={avatarSrc(id)} alt="" draggable={false} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
    </span>
  );
}
