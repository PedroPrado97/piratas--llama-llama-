# PIRATAS

Jogo de cartas de piratas para o navegador (React + TypeScript + Vite).

## Jogar no seu computador

1. Instale o Node.js (versão 22 ou mais nova): https://nodejs.org
2. Abra o terminal dentro desta pasta e rode:

```bash
npm install
npm run dev
```

3. Abra o endereço que aparecer (normalmente http://localhost:5173).

## Outros comandos

- `npm test` — roda os testes automáticos das regras e da pontuação.
- `npm run build` — gera a versão final na pasta `dist/` (é o que a Vercel publica).

## Estrutura

- `src/game/` — motor do jogo (regras, pontuação, bots), independente da tela.
- `src/tests/` — testes automáticos (Vitest).
- `src/components/`, `src/pages/` — telas e componentes visuais.
- `public/assets/cards/` — as 14 artes originais das cartas.
