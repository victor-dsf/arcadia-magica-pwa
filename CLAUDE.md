# Arcádia Mágica

## pinball-diamantes: regras de design do dono do projeto

- **O Coelho é a mecânica raiz e nunca muda.** Ele está em toda fase, mesa e andar, sempre pontua e sempre enche e paga o jackpot, seja qual for a mecânica da fase. Mecânica nova pode dar a ele um papel a mais, nunca tirá-lo. O jogador pode trocar o rosto dele por outro personagem; a regra é a mesma.
- **Andares são telas separadas.** Chegar ao topo troca a tela inteira pela do andar de cima, com outros flippers; cair volta para a tela de baixo. Não usar dois níveis na mesma tela.
- **Salas ao lado** seguem a mesma ideia na horizontal: a bola atravessa a parede e a tela inteira desliza para o lado.
- **Bola dupla:** cada bola que cai desconta uma vida. Sem vidas, ela não volta; quando a última cai, a fase acaba.
- **Evitar mecânica que depende de sorte**, como exigir duas bolas batendo ao mesmo tempo.
- **Cartas** são a coleção das fases, só cosméticas. O estágio é o naipe: 14 cartas, uma por fase. **Comum:** vencer no Normal. **Foil:** vencer a mesma fase no Difícil. Carta não libera móvel. O poder da peça com raio é do estágio, não da carta.
- **Coringa** é a carta da fase final (chefe) de cada estágio, e cada um é um personagem diferente, no estilo Peggle. Por enquanto ele só troca o rosto do centro da mesa, sem poder. O Coelho é o personagem inicial, não o único.
- **Quadros** é onde o jogador gasta moedas (antes se chamava Fortuna). Ele pinta quadros por partes, e o objetivo é **colecionar os quadros**. Cada estágio tem 4 quadros e cada quadro, 5 partes, pintadas em ordem: um botão, um preço, uma mudança na tela. O conceito é pintura, nunca obra ou construção.
- **O que falta pintar fica escuro**, sem dar pista da imagem. A expectativa é o prêmio. Nome do quadro e das partes só aparecem depois de pintados, e nenhuma outra tela (mapa, mesa, fim de fase) pode mostrar a arte antes.
- **Título e nível são do estágio**, não do jogador, para nunca acabarem: estágio novo traz cenários, títulos e um prêmio novos. O número do jogador é o total de quadros da coleção.
- **Mesa personalizada** (bola, rastro, flippers, luzes, festa do jackpot): só aparência, preço fixo em moedas. Um item exclusivo por estágio vem de completar os quadros dele.
- **Sem caixa de recompensa**: nenhum prêmio sorteado, nem com moeda ganha. Todo prêmio e preço aparece antes (ECA Digital, Lei 15.211/2025, art. 20).
- **Álbum** é o das próprias cartas das fases, dentro da mecânica das cartas.
- **Estágio 1 (Cidade) é o mais importante do jogo.** Começa simples; a fase 2 traz a primeira mecânica, a 3 outra, a 4 e a 5 evoluem, a 6 traz mais uma; depois combinam. Não pode frustrar nem entediar, e tem que deixar vontade de ver o que vem, sem mostrar tudo. Os estágios seguintes trazem mecânicas novas aos poucos.
- **O começo tem que ser muito fácil e muito divertido.** Recompensa constante (explosões, várias bolas, bola em chamas) antes de dificuldade. Taxa de vitória não basta: meça também o tempo preso no último alvo e o tempo sem progresso.
- **Nenhuma batida pode ser em vão.** Acertar um alvo, um bicho ou o Coelho sempre adianta alguma coisa. Bicho desce um degrau a cada batida, de qualquer lado.
- **Ninguém fica preso no último alvo.** Nas fases 1 a 13 da Cidade, quando falta um, acertar o Coelho resolve: raio no diamante ou bicho, bola para o andar certo, chute no gol.
- **Bichos (resgate) não servem como primeira mecânica.** A ordem da Cidade: várias bolas, dinamite, gelo, segundo andar, gol, bichos, portais, chefe. Chave e rampa ficam para os próximos estágios.
- **Equilíbrio entre as fases:** nenhuma pode acabar rápido demais nem se arrastar. Nas fases 1 a 13 da Cidade, a mira é de 20 a 45 s de jogo (mediana dos robôs, sem contar a festa do jackpot); o chefe passa disso. Fase com várias bolas pede mais diamantes ou gelo, não dificuldade de mira.
- **A bola tem que circular pela mesa inteira**, sem ficar presa embaixo. Por isso as mesas da Cidade têm trilhos laterais que jogam a bola para o alto.
- **Gelo** é bloqueador: cada batida tira uma camada, nunca congela de novo, e a bola em chamas derrete. O reprovado em teste foi o que recongelava.
- **Ritmo das fases:** uma mecânica nova por fase, de preferência com a seguinte sem novidade; pico seguido de alívio. Na estreia não dá para vencer sem usar a mecânica. Texto de até 8 palavras por fase.
- Mudança de fases ou progressão passa pelo agente `revisor-game-design` (`.claude/agents/`), que pesquisa na internet.
- Meta de lançamento: pelo menos 200 fases, com mais em atualizações.
- Reprovadas em teste: pintura do chão, gelo que recongela, bomba-relógio, mezanino na mesma tela, casa com móveis (e a casa que vira mesa).
- Estrutura de fases no estilo Candy Crush, sem evolução roguelike.

## pinball-diamantes: técnica

- **Publicação:** o dono autorizou subir o pinball-diamantes direto na `main` quando a mudança estiver pronta e testada, sem perguntar.
- Mecânicas em teste ficam em `mecanicas.js`, fora do mapa (`?mecanicas` ou aba Teste). Só sobem para as fases depois da validação do dono. No mapa hoje: multibola do Coelho, gelo, andares, gol, resgate, portais e chefe (só na Cidade).
- Fases da Cidade: lista `CITY` em `levels.js`. Cada uma tem nome, frase, mesas (`t`; mais de uma são andares) e mecânica (`x`, mesmos campos de `Mecs.L`). Campos próprios da fase: `fill` (jackpot inicial), `ray` (raio do Coelho), `safe` (proteção da bola), `loose` e `more` (ajuda no último); no jogo, leia em `S.P`, não em `S.lv`. Nos códigos de mesa, `i` é gelo e `j` é gelo de duas camadas (só da fase 11 em diante). Toda mesa `c_` ganha o trilho lateral (peça `E`, `lift` em `game.js`). `STAR3` são os pontos da terceira estrela, medidos com robôs: refaça ao mudar uma fase. Os outros estágios ainda usam os códigos antigos.
- Nas 9 primeiras fases, a primeira derrota vira bola de graça (`GIFT` em `game.js`), sem oferta nem anúncio.
- A colisão tem que ser igual ao desenho. Ao mudar arte ou medida de uma peça, confira com "Ver colisão" na aba Teste (`Table.shapes`, `MEC.shapes`).
- Quadros: `quadros.js` (partes, preços, títulos e a pintura; progresso em `save.fort[estágio]`, de 0 a 20). Cada parte é uma elipse sobre a arte `scene-<estágio>-<cenário>.jpg`: estágio novo pede 4 artes e uma linha em `STAGES`. Os cantos da mesa mostram o último quadro pronto. `?quadros` abre a aba.
- Mesa personalizada: `mesa.js` (itens, preços e efeitos; `save.m.mesa` e `save.m.look`). Bola em chamas ignora o rastro comprado: é aviso de jogo.
- Cartas: só a Cidade usa o naipe de 14 (`Cards.DECK`, `save.deck`). Os outros estágios continuam com 6 cartas (`Cards.LIST`) até o dono aprovar o formato. Personagens em `Cards.HEROES`.
- `?teste` expõe `window.__pj` para rodar a mesa passo a passo, sem animação.
- Ao mudar arquivos, suba a versão em `index.html` (`?v=`) e em `sw.js` (`CACHE`).
