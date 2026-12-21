import { ArrowLeft } from "lucide-react";
import { CardImage } from "../components/cards/Card";
import { CARD_DISTRIBUTION, CARD_IMAGES, CARD_NAMES, EXTRA_IMAGES } from "../game/deck";
import { LETTERS } from "../game/types";
import { useUI } from "../stores/uiStore";

export function Cards() {
  const go = useUI((s) => s.go);
  const set = useUI((s) => s.set);
  const zoom = (src: string, alt: string) => set({ zoom: { kind: "image", src, alt } });
  const extras = [
    ...EXTRA_IMAGES.PASS.map((src, i) => ({ src, label: `PASS ${i + 1}`, sub: `passe ${4 - i} carta${i < 3 ? "s" : ""}` })),
    { src: EXTRA_IMAGES.helpFront, label: "Ajuda (frente)", sub: "objetivos A, B e C" },
    { src: EXTRA_IMAGES.helpBack, label: "Ajuda (verso)", sub: "objetivos D, E, F e G" },
    { src: EXTRA_IMAGES.back, label: "Verso", sub: "comum às cartas A a G" },
  ];
  return (
    <div className="wood-table safe app-h overflow-y-auto">
      <div className="mx-auto max-w-5xl px-4 py-5">
        <button className="btn" onClick={() => go("home")}>
          <ArrowLeft size={18} /> Voltar
        </button>
        <h1 className="mt-4 font-pirate text-6xl gold-text">Conhecer as cartas</h1>
        <p className="font-serif text-xl text-parchment">O baralho principal tem 32 cartas. Toque numa carta para ampliar.</p>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
          {LETTERS.map((l) => (
            <button key={l} className="flex flex-col items-center text-center" onClick={() => zoom(CARD_IMAGES[l], `Carta ${l}`)}>
              <CardImage src={CARD_IMAGES[l]} alt={`Carta ${l} — ${CARD_NAMES[l]}`} width="100%" />
              <span className="mt-1.5 font-extrabold text-cream">{CARD_NAMES[l]}</span>
              <span className="text-sm text-gold">{CARD_DISTRIBUTION[l]} no baralho</span>
            </button>
          ))}
        </div>
        <h2 className="mt-8 font-serif text-3xl text-parchment">Cartas de apoio (fora das 32)</h2>
        <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
          {extras.map((e) => (
            <button key={e.label} className="flex flex-col items-center text-center" onClick={() => zoom(e.src, e.label)}>
              <CardImage src={e.src} alt={e.label} width="100%" />
              <span className="mt-1.5 font-extrabold text-cream">{e.label}</span>
              <span className="text-sm text-parchment/75">{e.sub}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
