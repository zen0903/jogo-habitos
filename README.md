# CHAOS: Gaia

RPG tático de aventura e mistério em **pixel art 2D**, ambientado em **Gaia, a Nação do Oeste**, do mundo de *CHAOS*.
A história se passa três anos antes do primeiro livro, com **Zennycky "Zenny" Glyphon** (12 anos) como protagonista.

## Versão 2: Ato 1, "A Cerimônia" (três dias)

- **Dia 1:** rotina no castelo, café com Klaus, treino no pátio (você comanda a Hidrovante do Erick), biblioteca e uma conversa no telhado à noite.
- **Dia 2:** o Teste de Potencial, o castelo em alvoroço, o nome raspado na biblioteca e a visita de Klaus à noite.
- **Dia 3:** a Cerimônia de Escolha, a **prova de Umbrelis** (três situações, sem sorteio: o resultado depende das escolhas e aptidões de Zenny), o escândalo e o duelo.

### Sistemas

- **Batalha tática isométrica**: duplas de personagem e criatura, terrenos com altura, água e rochas, golpes com alcances diferentes, **prévia do dano** antes de confirmar.
- **Vínculo** (%) entre personagem e criatura, que melhora os atributos.
- **Habilidade do guerreiro** (uma vez por batalha, sem gastar a vez).
- **11 tipos** definidos pelo autor, com vantagens, reduções e imunidades. Dano em **amarelo** (normal), **cinza** (reduzido) e **vermelho** (super eficaz). Tabela completa no jogo.
- **Diálogos** com retratos expressivos e a criatura parceira atrás do personagem.
- **Trilha sonora chiptune** original, gerada em tempo real.
- **Códice**, fichas de personagens, **diário de investigação**, mapa de Gaia e **Arquivo do Autor** (envie seus desenhos para substituir a arte provisória).

## Arte

Toda a arte provisória (retratos, criaturas, cenários, tabuleiro) é **desenhada por código** em `js/art/`:
formas suaves em baixa resolução, depois convertidas em pixel art com paleta limitada e contorno.
Qualquer peça pode ser substituída por um desenho do autor pelo próprio jogo.

## Como jogar

Abra pelo GitHub Pages (ou qualquer servidor web). Por usar módulos JavaScript, não abre com duplo clique no arquivo.
Funciona com mouse, toque e teclado (Enter avança o texto; 1, 2, 3 escolhem opções). O progresso fica salvo no navegador.

## Onde mexer

| O quê | Arquivo |
|---|---|
| Criaturas, golpes, ranques e regra do contrato | `js/data/creatures.js` |
| Tipos e vantagens | `js/data/types.js` |
| Personagens, aparência e habilidades | `js/data/characters.js` |
| Cidades do mapa | `js/data/cities.js` |
| Roteiro e diálogos do Ato 1 | `js/story.js` |
| Batalha | `js/scenes/battle.js` |
| Arte (retratos, criaturas, cenários) | `js/art/` |
| Música e sons | `js/audio.js` |

Fonte: Pixelify Sans (SIL Open Font License, em `vendor/fonts/`).
