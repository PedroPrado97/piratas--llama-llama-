import { motion } from "framer-motion";
import type { CSSProperties } from "react";
import { CARD_IMAGES, CARD_NAMES, EXTRA_IMAGES } from "../../game/deck";
import type { Letter } from "../../game/types";

export function preloadCardImages() {
  [...Object.values(CARD_IMAGES), ...EXTRA_IMAGES.PASS, EXTRA_IMAGES.back, EXTRA_IMAGES.helpFront, EXTRA_IMAGES.helpBack].forEach(
    (src) => {
      const i = new Image();
      i.src = src;
    },
  );
}

const base = (width: number | string): CSSProperties => ({
  width,
  aspectRatio: "840 / 1232",
  borderRadius: typeof width === "number" ? Math.max(4, width * 0.07) : "7%",
  overflow: "hidden",
  flex: "none",
  position: "relative",
  userSelect: "none",
});

/** Imagem fornecida, sem cortes nem distorção. */
export function CardImage({
  src,
  alt,
  width,
  className = "",
  style,
}: {
  src: string;
  alt: string;
  width: number | string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div className={`card-shadow ${className}`} style={{ ...base(width), ...style }}>
      <img
        src={src}
        alt={alt}
        draggable={false}
        style={{ width: "100%", height: "100%", objectFit: "contain", display: "block", pointerEvents: "none" }}
      />
    </div>
  );
}

export function CardFace({ letter, width, className, style }: { letter: Letter; width: number | string; className?: string; style?: CSSProperties }) {
  return <CardImage src={CARD_IMAGES[letter]} alt={`Carta ${letter} — ${CARD_NAMES[letter]}`} width={width} className={className} style={style} />;
}

export function CardBack({ width, className, style }: { width: number | string; className?: string; style?: CSSProperties }) {
  return <CardImage src={EXTRA_IMAGES.back} alt="Carta virada para baixo" width={width} className={className} style={style} />;
}

/** Carta que gira 180° para revelar a face. */
export function FlipCard({
  letter,
  revealed,
  width,
  instant,
}: {
  letter: Letter | null;
  revealed: boolean;
  width: number;
  instant?: boolean;
}) {
  return (
    <div style={{ width, aspectRatio: "840 / 1232", perspective: width * 5 }}>
      <motion.div
        initial={false}
        animate={{ rotateY: revealed ? 180 : 0 }}
        transition={instant ? { duration: 0 } : { duration: 0.7, ease: [0.3, 0.7, 0.2, 1] }}
        style={{ width: "100%", height: "100%", position: "relative", transformStyle: "preserve-3d" }}
      >
        <div style={{ position: "absolute", inset: 0, backfaceVisibility: "hidden" }}>
          <CardBack width="100%" />
        </div>
        <div style={{ position: "absolute", inset: 0, backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}>
          {letter && <CardFace letter={letter} width="100%" />}
        </div>
      </motion.div>
    </div>
  );
}
