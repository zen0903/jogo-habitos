# CHAOS: Gaia

RPG de aventura e mistério ambientado em **Gaia, a Nação do Oeste**, do mundo de *CHAOS*.
A história se passa três anos antes do primeiro livro, com **Zennycky "Zenny" Glyphon** (12 anos) como protagonista.

## Versão 1: Ato 1, "A Cerimônia"

- **Castelo de Etérea** explorável em 3D (dia e noite).
- **Conversas com escolhas** que revelam as aptidões de Zenny (coragem, sabedoria, lealdade, curiosidade, gentileza, ambição) e mudam as relações.
- **Teste de Potencial** e **Cerimônia de Escolha** com contrato mútuo: a criatura também precisa querer o aspirante, e tentar pode falhar.
- **Criaturas divinas** (nome provisório) em quatro ranques: comum, rara, mítica e lendária.
- **Batalha tática** em grade: duplas de personagem e criatura, tipos, golpes com alcances diferentes.
- **Códice** com filtros e ordenação, **ficha de personagens**, **diário de investigação** e **mapa de Gaia**.
- **Arquivo do Autor**: lista tudo o que ainda é provisório. Dá para **enviar os seus desenhos** de criaturas e personagens, que substituem a arte provisória (ficam salvos no navegador).

## Como jogar

Abra `index.html` por um servidor web (por exemplo, o GitHub Pages).
Por usar módulos JavaScript, o jogo não abre com duplo clique no arquivo.

- **Andar:** WASD, setas ou tocar no chão
- **Interagir:** E, ou o botão que aparece na tela
- **Diário:** J · **Menu:** Esc
- O progresso é salvo no próprio navegador.

## Onde mexer

| O quê | Arquivo |
|---|---|
| Criaturas, golpes, ranques e regra do contrato | `js/data/creatures.js` |
| Tipos e vantagens | `js/data/types.js` |
| Personagens | `js/data/characters.js` |
| Cidades do mapa | `js/data/cities.js` |
| Roteiro e diálogos do Ato 1 | `js/story.js` |
| Batalha | `js/scenes/battle.js` |

Tudo o que está marcado como provisório (criaturas, tipos, aparências, o Mestre da Cerimônia, as três cidades sem nome) existe para o autor substituir.

Usa [three.js](https://threejs.org) (licença MIT, em `vendor/`).
