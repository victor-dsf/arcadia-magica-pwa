# Checklist de Assets — Pinball Diamantes (Nano Banana)

> **Regra do projeto:** Todos os elementos visuais (SVGs e desenhos procedurais) devem ser imagens geradas com **Nano Banana** seguindo a estética **Veludo Real & Ouro Esculpido**, **exceto** as cartas colecionáveis (`cards.js`) e as skins extras da Loja (`SKINS` 1..9 em `meta.js`).
>
> **Progresso atual:** **87 / 87 assets (100% CONCLUÍDO)** — todos gerados com Nano Banana, recortados sem fundo branco, integrados no código, pré-cacheados no Service Worker (`pinball-diamantes-9`) e verificados visualmente no navegador.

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

## Grupo C — Estrelas, Bolas & Ícones do HUD/Telas (18 / 18) — substituiu TODOS os `<svg>` de `index.html`, `scene.js`, `screens.js`
- [x] `assets/star-off.png` — Estrela apagada (cristal lavanda com borda dourada)
- [x] `assets/star-on.png` — Estrela acesa (ouro esculpido 3D, também usada no passo final de `.way`)
- [x] `assets/star-blaze.png` — Estrela em chamas (Modo Difícil)
- [x] `assets/ball-chrome.png` — Bola principal em aço cromado 3D (mesa + HUD `.balls` + Loja slot 0)
- [x] `assets/ball-fire.png` — Bola em chamas (modo Turbo / Cometa)
- [x] `assets/icon-pause.png` — Botão medalhão dourado de pausa (`#btn-pause`)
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

## Grupo D — Blocos, Poderes & Hardware Principal da Mesa (17 / 17)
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
- [x] `assets/spinner-bar.png` — Barra giratória cobre-ouro com rebites (`c`)
- [x] `assets/cannon-gold.png` — Canhão roxo real e ouro 3D (`drawCannon`)
- [x] `assets/flipper-gold.png` — Flipper cônico 3D roxo e ouro (`drawFlipper`)
- [x] `assets/arrow-gold.png` — Setas douradas 3D de disparo nos cantos (`corner`)
- [x] `assets/socket-now.png` — Soquetes 1-2-3 do medalhão central (`props`)

## Grupo E — Mecânicas da Mesa, Móveis Temáticos & Baldes de Bônus (16 / 16)
- [x] `assets/mover-tram.png` — Bonde clássico laranja/ouro (Estágio 0 Cidade)
- [x] `assets/mover-boat.png` — Lancha/Iate branco e safira (Estágio 1 Iate)
- [x] `assets/mover-cart.png` — Carrinho/vitrine de joias (Estágio 2 Joias)
- [x] `assets/mover-limo.png` — Limusine VIP roxa e dourada (Estágio 3 Noite)
- [x] `assets/mover-gold.png` — Lingote/barra de ouro maciço (Estágio 4 Banco)
- [x] `assets/table-island.png` — Ilha tropical com palmeira (`I`, Estágio Iate)
- [x] `assets/table-vortex.png` — Portal/buraco mágico giratório (`H`)
- [x] `assets/table-slingshot.png` — Rebatedor triangular slingshot roxo e ouro (`S`)
- [x] `assets/table-gate.png` — Placa giratória dourada (`G`)
- [x] `assets/table-target.png` — Alvo rebatível rubi/ouro (`T`)
- [x] `assets/table-door.png` — Barreira/tranca de aço e ouro (`D`)
- [x] `assets/table-lane-on.png` — Luz de piso/faixa acesa (`L`, `U`)
- [x] `assets/table-lane-off.png` — Luz de piso/faixa apagada (`L`, `U`)
- [x] `assets/bucket-purple.png` — Balde de bônus 2 mil roxo e ouro (`final.js`)
- [x] `assets/bucket-blue.png` — Balde de bônus 5 mil safira e ouro (`final.js`)
- [x] `assets/bucket-gold.png` — Balde Jackpot 20 mil ouro esculpido (`final.js`)

## Grupo F — Emblemas, Lâmpadas, Peça `?` & Aro do Medalhão (9 / 9)
- [x] `assets/badge-city.png` — Medalhão Cidade (`badge 0`)
- [x] `assets/badge-yacht.png` — Medalhão Iate / Âncora (`badge 1`)
- [x] `assets/badge-jewels.png` — Medalhão Joias (`badge 2`)
- [x] `assets/badge-night.png` — Medalhão Noite VIP / Lua (`badge 3`)
- [x] `assets/badge-bank.png` — Medalhão Banco Real `$` (`badge 4`)
- [x] `assets/bulb-on.png` — Lâmpada dourada acesa com halo
- [x] `assets/bulb-off.png` — Lâmpada dourada apagada
- [x] `assets/prize-q.png` — Peça dourada `?` da barra de estrelas (`#prize`)
- [x] `assets/vault-ring.png` — Aro metálico ornamentado com diamantes do medalhão central

## Grupo G — Vitrines & Quadros dos 5 Estágios (20 / 20)
- [x] Estágio 0 (Cidade): `scene-0-0.jpg` (Terreno), `scene-0-1.jpg` (Bairro), `scene-0-2.jpg` (Centro), `scene-0-3.jpg` (Metrópole)
- [x] Estágio 1 (Iate): `scene-1-0.jpg` (Canoa), `scene-1-1.jpg` (Veleiro), `scene-1-2.jpg` (Lancha), `scene-1-3.jpg` (Iate)
- [x] Estágio 2 (Joias): `scene-2-0.jpg` (Banquinha), `scene-2-1.jpg` (Lojinha), `scene-2-2.jpg` (Joalheria), `scene-2-3.jpg` (Tesouro real)
- [x] Estágio 3 (Noite): `scene-3-0.jpg` (Carrinho), `scene-3-1.jpg` (Carrão), `scene-3-2.jpg` (Limusine), `scene-3-3.jpg` (Jatinho)
- [x] Estágio 4 (Banco): `scene-4-0.jpg` (Cofrinho), `scene-4-1.jpg` (Agência), `scene-4-2.jpg` (Banco), `scene-4-3.jpg` (Banco Real)

---

### Exclusões mantidas intencionalmente (conforme pedido)
- Cartas colecionáveis (`cards.js`): mantidas em SVG.
- Skins extras de bolas da Loja (`meta.js` `SKINS` 1..9): mantidas como estão.
- Traçado curvo da trilha no Mapa (`screens.js` `.zone > svg path`): curva vetorial responsiva de layout (não é ícone/arte).
