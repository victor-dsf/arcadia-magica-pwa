# Arcádia Mágica

## pinball-diamantes: regras de design do dono do projeto

- **O Coelho é a mecânica raiz e nunca muda.** Ele está em toda fase, mesa e andar, sempre pontua e sempre enche e paga o jackpot, seja qual for a mecânica da fase. Mecânica nova pode dar a ele um papel a mais, nunca tirá-lo.
- **Andares são telas separadas.** Chegar ao topo troca a tela inteira pela do andar de cima, com outros flippers; cair volta para a tela de baixo. Não usar dois níveis na mesma tela.
- **Salas ao lado** seguem a mesma ideia na horizontal: a bola atravessa a parede e a tela inteira desliza para o lado.
- **Bola dupla:** cada bola que cai desconta uma vida. Sem vidas, ela não volta; quando a última cai, a fase acaba.
- **Evitar mecânica que depende de sorte**, como exigir duas bolas batendo ao mesmo tempo.
- Reprovadas em teste: pintura do chão, gelo, bomba-relógio, mezanino na mesma tela.
- Estrutura de fases no estilo Candy Crush, sem evolução roguelike.

## pinball-diamantes: técnica

- Mecânicas em teste ficam em `mecanicas.js`, fora do mapa (`?mecanicas` ou aba Teste). Só sobem para as fases depois da validação do dono.
- A colisão tem que ser igual ao desenho. Ao mudar arte ou medida de uma peça, confira com "Ver colisão" na aba Teste (`Table.shapes`, `MEC.shapes`).
- `?teste` expõe `window.__pj` para rodar a mesa passo a passo, sem animação.
- Ao mudar arquivos, suba a versão em `index.html` (`?v=`) e em `sw.js` (`CACHE`).
