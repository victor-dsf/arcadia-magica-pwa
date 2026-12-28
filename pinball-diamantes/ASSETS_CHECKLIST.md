# Checklist de Assets — Pinball Diamantes (Nano Banana)

> **Regra do projeto:** Todos os elementos visuais (SVGs e desenhos procedurais) devem ser imagens geradas com **Nano Banana** seguindo a estética **Veludo Real & Ouro Esculpido**, **exceto** as cartas colecionáveis (`cards.js`) e as skins extras da Loja (`SKINS` 1..9 em `meta.js`).
>
> **Progresso atual:** **39 / 67 assets gerados, recortados, integrados e testados** (100% dos ícones SVG de HUD/telas, diamantes, estrelas, bola principal, blocos, poderes, bumpers e lâmpadas já estão em Nano Banana!).
>
> **Status:** `[x]` gerado e integrado · `[ ]` pendente (aguardando liberação de cota da API Nano Banana)

---

## Grupo A — Personagem & Destaques Principais (3 / 3)
- [x] `assets/coelho.jpg` — Retrato do Coelho Mágico (medalhão central + avatar no mapa)
- [x] `assets/cofrinho.jpg` — Cofrinho de porcelana com coroa dourada (Loja)
- [x] `assets/cofre.jpg` — Cofre Secreto roxo/ouro (Cofre Secreto)

## Grupo B — Diamantes / Gemas (4 / 4) — substituiu `Gems.svg` e `Gems.draw`
- [x] `assets/gem-blue.png` — Diamante Safira Azul lapidado 3D
- [x] `assets/gem-gold.png` — Diamante Topázio Amarelo/Ouro lapidado 3D
- [x] `assets/gem-green.png` — Diamante Esmeralda Verde lapidado 3D
- [x] `assets/gem-pink.png` — Diamante Rubi Rosa/Magenta lapidado 3D

## Grupo C — Estrelas, Bola & Ícones do HUD/Telas (16 / 16) — substituiu TODOS os `<svg>` de `index.html`, `scene.js`, `screens.js`
- [x] `assets/star-off.png` — Estrela apagada (cristal lavanda com borda dourada)
- [x] `assets/star-on.png` — Estrela acesa (ouro esculpido 3D)
- [x] `assets/star-blaze.png` — Estrela em chamas (Modo Difícil)
- [x] `assets/ball-chrome.png` — Bola principal em aço cromado 3D (mesa + HUD `.balls` + Loja slot 0)
- [x] `assets/icon-coin.png` — Moeda de ouro 3D com `$` (`COIN` + partículas `coinSpr`)
- [x] `assets/icon-fire.png` — Chama de sequência (`FIRE`)
- [x] `assets/icon-safe.png` — Mini cofre roxo/ouro (`SAFE`)
- [x] `assets/icon-lock.png` — Cadeado dourado/roxo 3D (`LOCK` + cadeados na mesa)
- [x] `assets/vault-bronze.png` — Símbolo Moeda Bronze do Cofre Secreto
- [x] `assets/vault-silver.png` — Símbolo Diamante Prata do Cofre Secreto
- [x] `assets/vault-gold.png` — Símbolo Coroa de Ouro do Cofre Secreto
- [x] `assets/nav-play.png` — Ícone aba Jogar
- [x] `assets/nav-trophy.png` — Ícone aba Desafios
- [x] `assets/nav-cards.png` — Ícone aba Cartas
- [x] `assets/nav-shop.png` — Ícone aba Loja
- [x] `assets/nav-lab.png` — Ícone aba Teste

## Grupo D — Blocos, Poderes & Hardware da Mesa (12 / 15)
- [x] `assets/block-wood.png` — Bloco de montar madeira/terracota 3D
- [x] `assets/block-bubble.png` — Bolha iridescente azul-pérola 3D
- [x] `assets/block-stone.png` — Pedra esculpida 3D
- [x] `assets/block-glass.png` — Bloco de vidro cristal ametista 3D
- [x] `assets/block-piggy.png` — Bloco Cofrinho porcelana rosa 3D
- [x] `assets/block-steel.png` — Bloco de aço blindado com rebites
- [x] `assets/power-bomb.png` — Ícone Bomba mágica (`bomb`)
- [x] `assets/power-bolt.png` — Ícone Raio / Poder (`star`)
- [x] `assets/power-key.png` — Ícone Chave dourada (`key`)
- [x] `assets/power-respawn.png` — Ícone Recarga/Retorno (`re`)
- [x] `assets/bumper-gold.png` — Bumper/Pino luminoso laranja-ouro 3D (`M`, `p`)
- [x] `assets/bumper-big.png` — Rebatedor grande dourado/roxo 3D (`B`)
- [ ] `assets/spinner-bar.png` — Barra giratória cobre-ouro com rebites (`c`) *(folha pendente `sheet_hardware`)*
- [ ] `assets/cannon-gold.png` — Canhão roxo real e ouro 3D (`drawCannon`) *(folha pendente `sheet_hardware`)*
- [ ] `assets/flipper-gold.png` — Flipper cônico 3D roxo e ouro (`drawFlipper`) *(folha pendente `sheet_hardware`)*

## Grupo E — Emblemas, Lâmpadas, Peça `?` & Aro do Medalhão (4 / 9)
- [x] `assets/badge-bank.png` — Medalhão Banco Real `$` (`badge 4`)
- [x] `assets/bulb-on.png` — Lâmpada dourada acesa com halo
- [x] `assets/bulb-off.png` — Lâmpada dourada apagada
- [x] `assets/prize-q.png` — Peça dourada `?` da barra de estrelas (`#prize`)
- [ ] `assets/vault-ring.png` — Aro metálico ornamentado do medalhão central *(folha pendente `sheet_hardware`)*
- [ ] `assets/badge-city.png` — Medalhão Cidade (`badge 0`) *(folha pendente `sheet_badges1`)*
- [ ] `assets/badge-yacht.png` — Medalhão Iate / Âncora (`badge 1`) *(folha pendente `sheet_badges1`)*
- [ ] `assets/badge-jewels.png` — Medalhão Joias (`badge 2`) *(folha pendente `sheet_badges1`)*
- [ ] `assets/badge-night.png` — Medalhão Noite VIP / Lua (`badge 3`) *(folha pendente `sheet_badges1`)*

## Grupo F — Vitrines dos 5 Estágios (0 / 20 — 5 folhas 2×2 pendentes)
- [ ] `sheet_scene_0` — Estágio 0 (Cidade): `scene-0-0.jpg` (Terreno), `scene-0-1.jpg` (Bairro), `scene-0-2.jpg` (Centro), `scene-0-3.jpg` (Metrópole)
- [ ] `sheet_scene_1` — Estágio 1 (Iate): `scene-1-0.jpg` (Canoa), `scene-1-1.jpg` (Veleiro), `scene-1-2.jpg` (Lancha), `scene-1-3.jpg` (Iate)
- [ ] `sheet_scene_2` — Estágio 2 (Joias): `scene-2-0.jpg` (Banquinha), `scene-2-1.jpg` (Lojinha), `scene-2-2.jpg` (Joalheria), `scene-2-3.jpg` (Tesouro real)
- [ ] `sheet_scene_3` — Estágio 3 (Noite): `scene-3-0.jpg` (Carrinho), `scene-3-1.jpg` (Carrão), `scene-3-2.jpg` (Limusine), `scene-3-3.jpg` (Jatinho)
- [ ] `sheet_scene_4` — Estágio 4 (Banco): `scene-4-0.jpg` (Cofrinho), `scene-4-1.jpg` (Agência), `scene-4-2.jpg` (Banco), `scene-4-3.jpg` (Banco Real)

---

## Como retomar após liberação da cota do Nano Banana

A API de geração atingiu o limite de cota temporário (`gemini-nano-banana-3`, cooldown de ~4h33m registrado em 2026-12-28 00:38 UTC). Restam apenas **7 chamadas em grade 2×2** para completar **100%** desta lista:

1. `sheet_hardware` (2×2 fundo branco → recortar PNG transparente): `spinner-bar.png`, `cannon-gold.png`, `flipper-gold.png`, `vault-ring.png`
2. `sheet_badges1` (2×2 fundo branco → recortar PNG transparente): `badge-city.png`, `badge-yacht.png`, `badge-jewels.png`, `badge-night.png`
3. `sheet_scene_0` .. `sheet_scene_4` (5 grades 2×2 → recortar em JPGs quadrados): os 20 dioramas de vitrine/mapa (`scene-{stage}-{lv}.jpg`)

Ao retomar, basta pedir: **"Continua a geração dos assets pendentes do `ASSETS_CHECKLIST.md`"** (ou usar `/goal` se quiser deixar rodando até finalizar todas as 7 folhas, integrar em `table.js`/`scene.js`/`game.js`/`sprites.js`/`sw.js`, testar no navegador e subir na `main`).

---

### Exclusões mantidas intencionalmente (conforme pedido)
- Cartas colecionáveis (`cards.js`): mantidas em SVG.
- Skins extras de bolas da Loja (`meta.js` `SKINS` 1..9): mantidas como estão.
- Traçado curvo da trilha no Mapa (`screens.js` `.zone > svg path`): curva vetorial responsiva de layout (não é ícone/arte).
