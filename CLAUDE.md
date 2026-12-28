# Arcádia Mágica

## pinball-diamantes: regras de design do dono do projeto

- **O Coelho é a mecânica raiz e nunca muda.** Ele está em toda fase, mesa e andar, sempre pontua e sempre enche e paga o jackpot, seja qual for a mecânica da fase. Mecânica nova pode dar a ele um papel a mais, nunca tirá-lo.
- **Andares são telas separadas.** Chegar ao topo troca a tela inteira pela do andar de cima, com outros flippers; cair volta para a tela de baixo. Não usar dois níveis na mesma tela.
- **Salas ao lado** seguem a mesma ideia na horizontal: a bola atravessa a parede e a tela inteira desliza para o lado.
- **Bola dupla:** cada bola que cai desconta uma vida. Sem vidas, ela não volta; quando a última cai, a fase acaba.
- **Evitar mecânica que depende de sorte**, como exigir duas bolas batendo ao mesmo tempo.
- **Cartas são só cosméticas**, sem efeito na partida. O estágio é o naipe: 14 cartas, e a última é o Coringa, que é o Coelho. O poder da peça com raio é do estágio, não da carta.
- **Carta comum:** vencer a fase no Normal; libera o móvel. **Carta foil:** vencer a mesma fase no Difícil; libera a versão dourada. A carta libera, o ouro constrói.
- **Casa do Coelho** é a progressão: cômodo com todos os móveis vira mesa de pinball, com cada móvel no lugar que o jogador escolheu.
- Meta de lançamento: pelo menos 200 fases, com mais em atualizações.
- Reprovadas em teste: pintura do chão, gelo, bomba-relógio, mezanino na mesma tela.
- Estrutura de fases no estilo Candy Crush, sem evolução roguelike.

## pinball-diamantes: técnica

- Mecânicas em teste ficam em `mecanicas.js`, fora do mapa (`?mecanicas` ou aba Teste). Só sobem para as fases depois da validação do dono.
- A colisão tem que ser igual ao desenho. Ao mudar arte ou medida de uma peça, confira com "Ver colisão" na aba Teste (`Table.shapes`, `MEC.shapes`).
- A Casa do Coelho é um protótipo fora do mapa (`?casa` ou aba Teste): `casa.js` tem baralho, móveis, gerador da mesa e regras; `casa-telas.js`, as telas. O progresso fica em `save.casa`, separado do mapa. Cômodo e mesa usam as mesmas coordenadas (400 x 720).
- `?teste` expõe `window.__pj` para rodar a mesa passo a passo, sem animação.
- Ao mudar arquivos, suba a versão em `index.html` (`?v=`) e em `sw.js` (`CACHE`).
