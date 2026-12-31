# F1 Career & AI Overhaul (Fork LibreCorsa)

Guia rápido em **2 passos** para jogar localmente o Modo Carreira F1 (Fases 1–4) em cima do **LibreCorsa**.

> Pré-requisito único: **Node.js 22 LTS** instalado ([nodejs.org](https://nodejs.org/)).

## Como jogar em 2 passos

1. **Baixe o projeto** (ou extraia a release do GitHub):
   ```bash
   git clone -b feat/f1-career-overhaul https://github.com/chicomoedas-eutentei/forzaformula.git
   cd forzaformula
   ```
2. **Execute com 1 clique**:
   - **Windows:** dê duplo clique em **`play.bat`**
   - **Linux / WSL2 / macOS:** rode **`./play.sh`**

Na primeira vez, o script instala as dependências (`npm install`), baixa os assets de desenvolvimento (`npm run fetch-dev-content`), gera o build de produção (`npm run build`) se necessário, sobe o servidor e abre **`http://localhost:3000/f1-career`** no navegador automaticamente.

> **Dica:** mantenha a janela do terminal aberta enquanto estiver jogando.

## O que está incluído (Fases 1–4)

- **Fase 1 — Fundação & Física Desacoplada:** `src/career/` em TypeScript puro, contrato único `CarPhysicsPatch` aplicado ao carregar a sessão e PRNG determinístico com seed.
- **Fase 2 — IA de Corrida em 3 Camadas:** largadas estabilizadas para 20 carros, reação a *dirty air*/pneus, Utility AI com `DriverDNA` + micro-erros sob pressão (`PressErr`) e estratégia de pit (reabastecimento V10/V8 vs. undercut/overcut moderno + prevenção de *double stack*).
- **Fase 3 — P&D Clássico/Híbrido Caótico & Hub `/f1-career`:** fornecedores de PU, filosofia de equipe, infraestrutura de fábrica, correlação CFD vs. pista no TL1 (`JACKPOT / AS_EXPECTED / SIDE_EFFECT / REGRESSION`), rollback, tokens de PU, punições de grid e Diretivas Técnicas.
- **Fase 4 — HUDs Históricos, Melhorias Gráficas & Launcher:**
  - 4 temas de HUD histórico em `src/hud/themes/`: `era_2000_classic`, `era_2007_v8`, `era_2011_kers` e `era_2018_modern` (carregamento automático por era + seletor manual).
  - Tela de **Debrief Pós-Corrida** com gráficos SVG de ritmo por volta, desgaste de pneu e comparação com o companheiro de equipe.
  - Melhorias WebGL2/Three.js escaláveis por preset (`Low / Medium / High`): `ACESFilmicToneMapping` calibrado, exposição dinâmica suave, reflexos `PMREM` e sombras suaves escaladas, *look* de transmissão por era, bloom sutil, FOV dinâmico, faíscas de assoalho, fumaça de travada (`PressErr`) e spray de chuva reforçado (com fallback automático no preset `Low`).

## Comandos úteis (desenvolvimento)

```bash
npm run typecheck
node scripts/verify/run-verify.mjs f1-career-foundation
node scripts/verify/run-verify.mjs f1-career-ai
node scripts/verify/run-verify.mjs f1-career-rnd
node scripts/verify/run-verify.mjs f1-career-phase4
npm run build
npm run start
```

## Licença e Créditos

Powered by **LibreCorsa**. Consulte [`README.md`](./README.md), [`LICENSE`](./LICENSE) (AGPL-3.0), [`ADDITIONAL-TERMS.md`](./ADDITIONAL-TERMS.md), [`CREDITS.md`](./CREDITS.md), [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md) e [`TRADEMARK.md`](./TRADEMARK.md) na raiz do repositório. Assets selados de `public/` e mods de terceiros nunca são incluídos neste repositório.
