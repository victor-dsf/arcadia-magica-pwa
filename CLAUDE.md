# Arcádia Mágica

## pinball-diamantes: regras de design do dono do projeto

- **O Coelho é a mecânica raiz e nunca muda.** Ele está em toda fase, mesa e andar, sempre pontua e sempre enche e paga o jackpot, seja qual for a mecânica da fase. Mecânica nova pode dar a ele um papel a mais, nunca tirá-lo. O jogador pode trocar o rosto dele por outro personagem; a regra é a mesma.
- **Andares são telas separadas.** Chegar ao topo troca a tela inteira pela do andar de cima, com outros flippers; cair volta para a tela de baixo. Não usar dois níveis na mesma tela.
- **Salas ao lado** seguem a mesma ideia na horizontal: a bola atravessa a parede e a tela inteira desliza para o lado.
- **Bola dupla:** cada bola que cai desconta uma vida. Sem vidas, ela não volta; quando a última cai, a fase acaba.
- **Evitar mecânica que depende de sorte**, como exigir duas bolas batendo ao mesmo tempo.
- **Cartas** são a coleção das fases, só cosméticas. O estágio é o naipe: 14 cartas, uma por fase. **Comum:** vencer no Normal. **Foil:** vencer a mesma fase no Difícil. Carta não libera móvel. O poder da peça com raio é do estágio, não da carta.
- **Coringa** é a carta da fase final (chefe) de cada estágio, e cada um é um personagem diferente, no estilo Peggle. Por enquanto ele só troca o rosto do centro da mesa, sem poder. O Coelho é o personagem inicial, não o único.
- **Casa é um módulo separado das fases**, com aba própria no menu, e não se mistura com as cartas. Cada estágio tem a sua casa (não chamar de cômodo): o jogador compra a casa e os móveis só com moedas, sem precisar de carta.
- **Casa com todos os móveis vira mesa** sem fim, jogada por recorde. A planta da mesa é fixa, desenhada por nós. O que o jogador muda é só aparência (móveis, parede, piso, janela), na casa ou na pausa da partida, e nunca afeta o level design. A partida na casa também paga moedas (3 por diamante, até 90, mais 50 por recorde): decisão do dono. O que liga casa e fases são as moedas e a linha "Faltam X moedas" no fim da fase.
- Meta de lançamento: pelo menos 200 fases, com mais em atualizações.
- Reprovadas em teste: pintura do chão, gelo, bomba-relógio, mezanino na mesma tela.
- Estrutura de fases no estilo Candy Crush, sem evolução roguelike.

## pinball-diamantes: técnica

- Mecânicas em teste ficam em `mecanicas.js`, fora do mapa (`?mecanicas` ou aba Teste). Só sobem para as fases depois da validação do dono.
- A colisão tem que ser igual ao desenho. Ao mudar arte ou medida de uma peça, confira com "Ver colisão" na aba Teste (`Table.shapes`, `MEC.shapes`).
- Casas: `casa.js` tem casas, móveis, preços, gerador da mesa e regras; `casa-telas.js`, as telas. O progresso fica em `save.casa`; as moedas são as do jogo (`save.m.coins`). Casa e mesa usam as mesmas coordenadas (400 x 720). `h_0` a `h_4` são as casas do jogador; `t_0` a `t_4`, as mesmas mesas prontas pela aba Teste. `?casa` abre a aba.
- `casa-planta.js`: casas com planta fixa (planta, decoração, pedidos, festa e rotas). Só a Cidade usa, em validação pelo dono; as outras quatro seguem o formato antigo, com móveis trocando de lugar, até ele aprovar. O recorde do formato novo fica em `save.casa.best.p0`.
- Cartas: só a Cidade usa o naipe de 14 (`Cards.DECK`, `save.deck`). Os outros estágios continuam com 6 cartas (`Cards.LIST`) até o dono aprovar o formato. Personagens em `Cards.HEROES`.
- `?teste` expõe `window.__pj` para rodar a mesa passo a passo, sem animação.
- Ao mudar arquivos, suba a versão em `index.html` (`?v=`) e em `sw.js` (`CACHE`).
