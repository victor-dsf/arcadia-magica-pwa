# Arcádia Mágica

## pinball-diamantes: regras de design do dono do projeto

- **O Coelho é a mecânica raiz e nunca muda.** Ele está em toda fase, mesa e andar, sempre pontua e sempre enche e paga o jackpot, seja qual for a mecânica da fase. Mecânica nova pode dar a ele um papel a mais, nunca tirá-lo. O jogador pode trocar o rosto dele por outro personagem; a regra é a mesma.
- **Andares são telas separadas.** Chegar ao topo troca a tela inteira pela do andar de cima, com outros flippers; cair volta para a tela de baixo. Não usar dois níveis na mesma tela.
- **Salas ao lado** seguem a mesma ideia na horizontal: a bola atravessa a parede e a tela inteira desliza para o lado.
- **Bola dupla:** cada bola que cai desconta uma vida. Sem vidas, ela não volta; quando a última cai, a fase acaba.
- **Evitar mecânica que depende de sorte**, como exigir duas bolas batendo ao mesmo tempo.
- **Cartas** são a coleção das fases, só cosméticas. O estágio é o naipe: 14 cartas, uma por fase. **Comum:** vencer no Normal. **Foil:** vencer a mesma fase no Difícil. Carta não libera móvel. O poder da peça com raio é do estágio, não da carta.
- **Coringa** é a carta da fase final (chefe) de cada estágio, e cada um é um personagem diferente, no estilo Peggle. Por enquanto ele só troca o rosto do centro da mesa, sem poder. O Coelho é o personagem inicial, não o único.
- **Fortuna** é onde o jogador gasta moedas e vê o progresso. Cada estágio tem 4 cenários e cada cenário, 5 obras, compradas em ordem: um botão, um preço, uma mudança na tela. Sem escolha de layout, sem regra para aprender, sem segundo modo de jogo.
- **Título e nível são do estágio**, não do jogador, para nunca acabarem: estágio novo traz cenários, títulos e um prêmio novos. O número do jogador é o Patrimônio (soma do que construiu), sem teto.
- **Mesa personalizada** (bola, rastro, flippers, luzes, festa do jackpot): só aparência, preço fixo em moedas. Um item exclusivo por estágio vem de completar a Fortuna dele.
- **Sem caixa de recompensa**: nenhum prêmio sorteado, nem com moeda ganha. Todo prêmio e preço aparece antes (ECA Digital, Lei 15.211/2025, art. 20).
- **Álbum** é o das próprias cartas das fases, dentro da mecânica das cartas.
- Meta de lançamento: pelo menos 200 fases, com mais em atualizações.
- Reprovadas em teste: pintura do chão, gelo, bomba-relógio, mezanino na mesma tela, casa com móveis (e a casa que vira mesa).
- Estrutura de fases no estilo Candy Crush, sem evolução roguelike.

## pinball-diamantes: técnica

- Mecânicas em teste ficam em `mecanicas.js`, fora do mapa (`?mecanicas` ou aba Teste). Só sobem para as fases depois da validação do dono.
- A colisão tem que ser igual ao desenho. Ao mudar arte ou medida de uma peça, confira com "Ver colisão" na aba Teste (`Table.shapes`, `MEC.shapes`).
- Fortuna: `fortuna.js` (obras, preços, títulos e o desenho planta/pintura; progresso em `save.fort[estágio]`, de 0 a 20). Cada obra é uma elipse sobre a arte `scene-<estágio>-<cenário>.jpg`: estágio novo pede 4 artes e uma linha em `STAGES`. A partida começa no cenário já construído (`S.base`). `?fortuna` abre a aba.
- Mesa personalizada: `mesa.js` (itens, preços e efeitos; `save.m.mesa` e `save.m.look`). Bola em chamas ignora o rastro comprado: é aviso de jogo.
- Cartas: só a Cidade usa o naipe de 14 (`Cards.DECK`, `save.deck`). Os outros estágios continuam com 6 cartas (`Cards.LIST`) até o dono aprovar o formato. Personagens em `Cards.HEROES`.
- `?teste` expõe `window.__pj` para rodar a mesa passo a passo, sem animação.
- Ao mudar arquivos, suba a versão em `index.html` (`?v=`) e em `sw.js` (`CACHE`).
