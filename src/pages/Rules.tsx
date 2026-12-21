import { ArrowLeft } from "lucide-react";
import { CardFace, CardImage } from "../components/cards/Card";
import { EXTRA_IMAGES } from "../game/deck";
import { useUI } from "../stores/uiStore";

const STEPS = [
  {
    t: "1. Prepare a rodada",
    d: "As 32 cartas são embaralhadas e cada pirata recebe 8. Em segredo, cada um escolhe 1 carta da mão para ser um objetivo. Os 4 objetivos vão para o centro, virados para baixo, sobre as cartas PASS. Todos ficam com 7 cartas.",
  },
  {
    t: "2. Revele e passe",
    d: "O 1º objetivo é revelado e todos passam, ao mesmo tempo, 4 cartas para o jogador da esquerda. Depois: 2º objetivo e 3 cartas, 3º objetivo e 2 cartas, 4º objetivo e 1 carta. A quantidade depende só da posição da PASS, nunca da letra revelada.",
  },
  {
    t: "3. Conte os pontos",
    d: "Com as 7 cartas finais, cada pirata soma os pontos de TODOS os objetivos revelados. Um objetivo repetido conta duas vezes. Uma mesma carta pode valer em condições diferentes, mas não duas vezes na mesma condição.",
  },
  {
    t: "4. Próximas rodadas",
    d: "Na 2ª rodada em diante, quem está liderando tem seu objetivo revelado primeiro (PASS 1) e o último colocado, por último (PASS 4). Empates são sorteados só entre os empatados.",
  },
  {
    t: "5. Fim da partida",
    d: "A partida acaba depois da 4ª rodada ou quando alguém chega a 100 pontos ao fim de uma rodada. Vence quem tiver mais pontos. Empate: vence quem fez mais na última rodada; se continuar empatado, a vitória é compartilhada.",
  },
];

export function Rules() {
  const go = useUI((s) => s.go);
  return (
    <div className="wood-table safe app-h overflow-y-auto">
      <div className="mx-auto max-w-3xl px-4 py-5">
        <button className="btn" onClick={() => go("home")}>
          <ArrowLeft size={18} /> Voltar
        </button>
        <h1 className="mt-4 font-pirate text-6xl gold-text">Como jogar</h1>
        <p className="font-serif text-xl text-parchment">Escolha objetivos secretos, troque cartas com os vizinhos e monte as combinações que valem mais tesouro.</p>
        <div className="mt-5 flex flex-col gap-3">
          {STEPS.map((s) => (
            <section key={s.t} className="parchment rounded-2xl p-4">
              <h2 className="font-serif text-2xl">{s.t}</h2>
              <p className="mt-1 text-[16px] leading-relaxed">{s.d}</p>
            </section>
          ))}
        </div>
        <section className="parchment mt-3 rounded-2xl p-4">
          <h2 className="font-serif text-2xl">Na mesa</h2>
          <div className="mt-3 flex flex-wrap items-end gap-4">
            <div className="relative" style={{ width: 110, height: 110 * 1.47 * 1.25 }}>
              <CardImage src={EXTRA_IMAGES.PASS[0]} alt="PASS 1" width={110} style={{ position: "absolute", top: 0 }} />
              <CardImage src={EXTRA_IMAGES.back} alt="Objetivo oculto" width={110} style={{ position: "absolute", top: 110 * 1.47 * 0.25 }} />
            </div>
            <p className="max-w-sm flex-1">
              Cada objetivo fica sobre uma carta PASS. A parte de cima da PASS continua visível e mostra quantas cartas passar naquela etapa.
            </p>
            <CardFace letter="G" width={110} />
          </div>
        </section>
      </div>
    </div>
  );
}
