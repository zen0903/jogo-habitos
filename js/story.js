// ATO 1: A CERIMÔNIA (três dias)
// Passos dos roteiros (executados por ui.run):
//   { q: 'klaus', e: 'sorriso', t: 'fala' }   fala; q = quem (sem q = narração; 'c:id' = criatura); e = expressão
//   { q, t, escolha: [ { t, fx, ir } ] }      escolha; fx = efeitos; ir = passos seguintes
//   { fx }  { musica }  { sfx }  { pausa: ms }  { call: async () => {} }  { se, entao, senao }
import * as ui from './ui.js';
import * as stage from './stage.js';
import * as audio from './audio.js';
import * as screens from './screens.js';
import { createBattle } from './scenes/battle.js';
import { state, save, applyEffects } from './state.js';
import { CREATURES, RANKS, VALORES, affinity, contractChance } from './data/creatures.js';
import { CHARACTERS } from './data/characters.js';
import { TYPES } from './data/types.js';
import { bustURL } from './art/portraits.js';
import { creatureURL } from './art/creatures.js';
import { ceremonySlots, crystalURL } from './art/scenes.js';

let toTitle = () => {};
export function setTitleHandler(fn) { toTitle = fn; }
const menu = () => ui.openMenu(toTitle);
const nomeParceiro = () => state.parceiro ? CREATURES[state.parceiro].nome : '';
const wait = ms => new Promise(r => setTimeout(r, ms));

function checkpoint(cena) { state.cena = cena; save(); }

// ───────────────────────── INÍCIO ─────────────────────────
export async function startNewGame() {
  await ui.fade(true, 300);
  screens.clearScreen();
  stage.clearActors();
  await abertura();
}

export async function continueGame() {
  await ui.fade(true, 300);
  const go = {
    abertura, dia1_livre: dia1Livre, dia1_noite: dia1Noite, dia2_teste: dia2Teste, dia2_livre: dia2Livre,
    dia2_noite: dia2Noite, dia3_cerimonia: dia3Cerimonia, dia3_pos: dia3Pos, fim: dia3Pos,
  }[state.cena] || abertura;
  await go();
}

// ───────────────────────── DIA 1 ─────────────────────────
async function abertura() {
  checkpoint('abertura');
  state.dia = 1; state.periodo = 'manha';
  stage.setBg('castelo', 'noite', { fade: 0 });
  audio.music('noite');
  await ui.fade(false, 900);
  await ui.run([
    { t: 'Gaia, a nação do Oeste. Há quase três milênios, a dinastia Teonis governa o reino a partir de quatro tronos: Aeris, Hidrus, Floris e Litus.' },
    { t: 'Todo início de primavera, os jovens nobres que completaram doze anos passam pelo Teste de Potencial. Um cristal revela até onde cada um pode chegar: comum, rara, mítica ou lendária.' },
    { t: 'Depois vem a Cerimônia de Escolha. Criaturas divinas descem aos jardins de Etérea, e cada aspirante tenta firmar um contrato.' },
    { t: 'Mas uma criatura não é capturada. Ela também escolhe. E o contrato só existe quando os dois se querem.' },
  ]);
  await ui.fade(true, 700);
  await ui.titleCard('CHAOS: Gaia', 'Ato 1 · A Cerimônia');
  stage.setBg('aposentos', 'amanhecer', { fade: 0 });
  audio.music('castelo');
  await ui.fade(false, 900);
  await ui.run([
    { t: 'Dois dias antes da Cerimônia.' },
    { t: 'Zennycky Glyphon acorda antes do sino, como sempre. Servo real do castelo de Etérea, doze anos completos nesta primavera.' },
    { t: 'Os Glyphons servem a família real há gerações. Todo mundo em Gaia conhece o ditado: "Um Glyphon para um Teonis".' },
    { q: 'zenny', t: 'Café do príncipe, cortinas da ala leste, recados do arauto... e a lista de criaturas da biblioteca, se sobrar tempo.' },
    {
      q: 'zenny', t: 'Antes de sair, Zenny olha para...', escolha: [
        { t: 'O quadro de tarefas. Primeiro o trabalho.', fx: { valores: { lealdade: 2 } } },
        { t: 'O livro de criaturas escondido debaixo do travesseiro.', fx: { valores: { curiosidade: 2 } } },
        { t: 'A janela. O céu de primavera está bonito hoje.', fx: { valores: { gentileza: 1, sabedoria: 1 } } },
      ],
    },
  ]);
  stage.setBg('quarto_klaus', 'dia');
  await ui.run([
    { t: 'O quarto do príncipe Klaus Teonis é grande o bastante para três famílias. Ele vive reclamando disso.' },
    { q: 'zenny', t: 'Alteza, o café.' },
    { q: 'klaus', e: 'serio', t: '...Zenny. Se você me chamar de "alteza" mais uma vez antes do meio-dia, eu te nomeio Conselheiro Real das Cortinas.' },
    { q: 'zenny', e: 'sorriso', t: 'Seria uma promoção.' },
    { q: 'klaus', e: 'riso', t: 'Ha! Viu? É por isso que você é o meu Glyphon e não outro.' },
    { q: 'klaus', e: 'serio', t: 'Dois dias. Você também está pensando na cerimônia, né?' },
    { q: 'zenny', t: 'Um pouco.' },
    { q: 'klaus', e: 'triste', t: 'Todo mundo diz que o Zefirante sempre aceita o herdeiro de Aeris. "Sempre." Ninguém fala o que acontece se ele não aceitar.' },
    {
      q: 'zenny', t: 'O que Zenny responde?', escolha: [
        { t: 'Se ele não aceitar, é porque não te conhece como eu conheço.', fx: { valores: { lealdade: 2, gentileza: 1 }, rel: { klaus: 8 } }, ir: [{ q: 'klaus', e: 'sorriso', t: '...Você fala umas coisas, às vezes.' }] },
        { t: 'Então vamos descobrir o que ele procura num parceiro. Deve haver algo na biblioteca.', fx: { valores: { sabedoria: 2, curiosidade: 1 }, rel: { klaus: 5 }, flag: 'promessa_biblio' }, ir: [{ q: 'klaus', e: 'sorriso', t: 'Você e seus livros. ...Tá. Me conta se achar alguma coisa.' }] },
        { t: 'Você vai até ele de cabeça erguida. Um príncipe não pede licença.', fx: { valores: { coragem: 2, ambicao: 1 }, rel: { klaus: 4 } }, ir: [{ q: 'klaus', e: 'riso', t: 'Falou igualzinho ao meu pai. Que medo.' }] },
      ],
    },
    { q: 'klaus', t: 'E você? Também faz doze anos. Também vai para o Teste.' },
    { q: 'zenny', t: 'Glyphons quase sempre tiram potencial comum. Uma criatura comum que me aceite já seria... muito.' },
    { q: 'klaus', e: 'bravo', t: '"Já seria muito." Odeio quando você fala assim.' },
    { q: 'klaus', e: 'sorriso', t: 'Combinado: a gente vai junto ao Teste. E à cerimônia. E se alguém rir de você, eu rio mais alto dele.' },
    { fx: { flag: 'cafe_klaus', pista: { id: 'p_klaus', cat: 'pessoa', titulo: 'Klaus Teonis', texto: 'Herdeiro do trono Aeris, 12 anos, melhor amigo de Zenny. Por tradição, Zefirante responde aos herdeiros de Aeris, mas Klaus tem medo de ser recusado.' } } },
  ]);
  state.periodo = 'tarde';
  await dia1Livre();
}

async function dia1Livre() {
  checkpoint('dia1_livre');
  state.dia = 1; state.periodo = 'tarde';
  audio.music('castelo');
  ui.hideDialog();
  const f = state.flags;
  screens.castle({
    hora: 'dia', equipe: ['zenny', 'klaus'], onMenu: menu,
    objetivo: f.treino ? 'Explore o castelo. Quando quiser, encerre o dia nos aposentos.' : 'Erick está no pátio de treino. Depois, explore o castelo ou descanse.',
    lugares: [
      { nome: 'Pátio de treino', cena: 'patio', marca: !f.treino, acao: visitPatio1 },
      { nome: 'Jardim', cena: 'jardim', marca: !f.alice1, acao: visitJardim1 },
      { nome: 'Biblioteca', cena: 'biblioteca', marca: !f.biblio1, acao: visitBiblio1 },
      { nome: 'Aposentos', cena: 'aposentos', hora: 'noite', acao: encerrarDia1 },
    ],
  });
  await ui.fade(false, 500);
}

function visitPatio1() {
  screens.visit({
    nome: 'Pátio de treino', cena: 'patio', onMenu: menu, voltar: dia1Livre,
    pessoas: [
      { id: 'erick', marca: !state.flags.treino, acao: () => state.flags.treino ? ui.run([{ q: 'erick', e: 'sorriso', t: 'Quando tiver o seu parceiro, a gente treina de verdade. Prometo.' }]) : treino() },
      { id: 'rory', acao: () => ui.run([{ q: 'rory', e: 'serio', t: state.flags.treino ? 'Não se acostume a dar ordens, servo.' : 'Veio limpar o pátio?' }]) },
    ],
  });
}

async function treino() {
  await ui.run([
    { q: 'erick', e: 'riso', t: 'Zenny! Vem cá!' },
    { t: 'Antes que Zenny pudesse reagir, Erick o envolveu num abraço que tirou todo o ar dos seus pulmões. Hidrovante aproveitou para borrifar água nos dois.' },
    { q: 'erick', e: 'sorriso', t: 'Chegou na hora certa. Rory e eu vamos treinar, e eu preciso de alguém que me diga onde estou errando.' },
    { q: 'rory', e: 'serio', t: 'Ele precisa de um servo para pensar por ele. Que novidade.' },
    { q: 'erick', e: 'sorriso', t: 'Preciso de alguém que leu todos os livros de estratégia da biblioteca. Zenny, hoje você comanda a Hidrovante. Eu só repito as suas ordens.' },
    {
      q: 'zenny', t: 'O que Zenny diz?', escolha: [
        { t: 'Eu? Mas eu nunca...', fx: { valores: { gentileza: 1 }, rel: { erick: 3 } }, ir: [{ q: 'erick', t: 'Por isso mesmo. Melhor errar aqui do que na cerimônia.' }] },
        { t: 'Pode deixar. O Rory não vai nem ver a maré chegando.', fx: { valores: { coragem: 2 }, rel: { erick: 4, rory: -4 } }, ir: [{ q: 'rory', e: 'bravo', t: 'Veremos.' }] },
        { t: 'Posso ver os status do Corvélio antes?', fx: { valores: { sabedoria: 2 }, rel: { erick: 5 }, ver: 'corvelio' }, ir: [{ q: 'erick', e: 'riso', t: 'Esse é o espírito!' }] },
      ],
    },
    { q: 'erick', t: 'Regras rápidas: toque na Hidrovante, escolha para onde ela anda e depois o golpe. Cada golpe tem um alcance diferente, as casas vermelhas mostram onde ele acerta.' },
    { q: 'erick', t: 'Antes de confirmar, aparece o dano previsto. Número amarelo é dano normal, cinza é reduzido, vermelho é super eficaz.' },
    { q: 'erick', e: 'sorriso', t: 'E eu tenho uma habilidade, a Maré Protetora. Uma vez por batalha, sem gastar a vez. Use quando precisar.' },
  ]);
  await battle({
    mapa: 'treino', titulo: 'Treino no pátio', objetivo: 'Vença o Corvélio de Rory.', cena: 'patio', forcaInimiga: 0.75, turnosMax: 10,
    aliados: [{ personagem: 'erick', criatura: 'hidrovante', x: 3, y: 5, vinculo: 70 }],
    inimigos: [{ personagem: 'rory', criatura: 'corvelio', x: 4, y: 1, vinculo: 55 }],
    dicas: { selecionar: 'Toque na Hidrovante (marca azul).', mover: 'As casas azuis mostram até onde ela anda. Toque numa delas (ou nela mesma).', golpe: 'Escolha um golpe. Passe o mouse para ver o alcance.' },
  }, async res => {
    state.flags.treino = res;
    await ui.run(res === 'vitoria' ? [
      { q: 'erick', e: 'riso', t: 'Viu, Rory? Ele leu a sua jogada antes de você fazer!' },
      { q: 'rory', e: 'bravo', t: 'Foi sorte. E a Hidrovante é lendária. Qualquer um ganharia com ela.' },
    ] : [
      { q: 'rory', e: 'sorriso', t: 'Livro não ensina tudo, servo.' },
      { q: 'erick', t: 'Ele quase te pegou, Rory, e você sabe disso.' },
    ]);
    await ui.run([
      { t: 'Rory se afasta com o Corvélio no ombro. Erick espera ele sumir antes de falar.' },
      { q: 'erick', e: 'serio', t: 'Não liga para o Rory. Ele tirou potencial raro e todo mundo chamou de milagre. Desde então, vive com medo de que alguém tire o milagre dele.' },
      { fx: { flag: 'treino_ok', pista: { id: 'p_rory', cat: 'pessoa', titulo: 'Rory Glyphon', texto: 'Glyphon de Erick, 14 anos. Potencial raro, algo incomum entre os Glyphons. Parceiro: Corvélio. Segundo Erick, vive com medo de perder o "milagre".' } } },
      { fx: { pista: { id: 'p_erick', cat: 'pessoa', titulo: 'Erick Teonis', texto: 'Herdeiro do trono Hidrus, 14 anos. Parceira: Hidrovante (lendária). Deixou Zenny comandar no treino.' } } },
    ]);
    await dia1Livre();
  });
}

function visitJardim1() {
  screens.visit({
    nome: 'Jardim', cena: 'jardim', onMenu: menu, voltar: dia1Livre,
    pessoas: [{ id: 'alice', marca: !state.flags.alice1, acao: async () => {
      if (state.flags.alice1) return ui.run([{ q: 'alice', e: 'sorriso', t: 'Boa sorte no Teste, Zenny. De verdade.' }]);
      await ui.run([
        { q: 'alice', e: 'sorriso', t: 'Zenny! Você viu as mariposas de luz ontem à noite? As Lumíneas. Elas sempre aparecem nos jardins nas noites antes da cerimônia.' },
        { q: 'alice', t: 'A minha avó dizia que as criaturas sentem quem vai passar pelo Teste. Que algumas vêm de muito longe só para olhar.' },
        {
          q: 'zenny', t: 'O que Zenny diz?', escolha: [
            { t: 'Você acredita nisso?', fx: { valores: { curiosidade: 1, sabedoria: 1 }, rel: { alice: 4 } }, ir: [{ q: 'alice', t: 'Acredito que ninguém sabe de onde as criaturas vêm. E isso já diz muita coisa.' }] },
            { t: 'Então hoje à noite eu deixo a janela aberta.', fx: { valores: { gentileza: 2 }, rel: { alice: 6 } }, ir: [{ q: 'alice', e: 'riso', t: 'Ha! Vai pegar um resfriado antes da cerimônia.' }] },
            { t: 'Preciso terminar as tarefas da ala leste antes do jantar.', fx: { valores: { lealdade: 2 }, rel: { alice: 2 } }, ir: [{ q: 'alice', t: 'Sempre trabalhando. O castelo desmoronava sem você.' }] },
          ],
        },
        { fx: { flag: 'alice1', ver: 'luminea', pista: { id: 'p_alice', cat: 'pessoa', titulo: 'Alice Glyphon', texto: 'Glyphon da corte. Contou a crença de que algumas criaturas vêm de muito longe para observar os aspirantes.' } } },
      ]);
      visitJardim1();
    } }],
  });
}

function visitBiblio1() {
  screens.visit({
    nome: 'Biblioteca', cena: 'biblioteca', onMenu: menu, voltar: dia1Livre,
    acoes: [{ nome: state.flags.biblio1 ? 'Folhear o Códice' : 'Pesquisar sobre as criaturas', marca: !state.flags.biblio1, acao: async () => {
      if (state.flags.biblio1) return ui.openCodex();
      await ui.run([
        { t: 'A biblioteca do castelo cheira a papel velho e cera de vela. Zenny conhece cada estante.' },
        { q: 'zenny', t: 'Registros de cerimônias... aqui. "O que as criaturas procuram."' },
        { t: 'Segundo o livro, cada criatura divina busca qualidades num parceiro: coragem, sabedoria, lealdade, curiosidade, gentileza ou ambição. Força e título vêm depois.' },
        { se: s => s.flags.promessa_biblio, entao: [
          { q: 'zenny', e: 'sorriso', t: 'Zefirante: coragem, ambição e lealdade, nessa ordem. ...O Klaus vai gostar de saber.' },
          { fx: { rel: { klaus: 4 }, pista: { id: 'c_zef', cat: 'criatura', titulo: 'O que Zefirante procura', texto: 'Coragem, ambição e lealdade. Zenny prometeu contar a Klaus.' } } },
        ] },
        { q: 'zenny', t: 'E se uma criatura olhasse para mim... o que ela veria?' },
        { fx: { flag: 'biblio1', pista: { id: 'm_valores', cat: 'misterio', titulo: 'O que as criaturas veem', texto: 'As criaturas escolhem pelas qualidades do aspirante. As escolhas de Zenny revelam as aptidões dele (veja abaixo, no Diário).' } } },
      ]);
      visitBiblio1();
    } }],
  });
}

async function encerrarDia1() {
  if (!state.flags.treino_ok) return ui.run([{ q: 'zenny', t: 'Ainda não. O Erick pediu ajuda no pátio de treino.' }]);
  let go = false;
  await ui.run([{ t: 'Encerrar o dia?', escolha: [{ t: 'Sim, a noite chegou', ir: [{ call: async () => { go = true; } }] }, { t: 'Ainda não' }] }]);
  if (!go) return;
  await ui.fade(true, 700);
  await dia1Noite();
}

async function dia1Noite() {
  checkpoint('dia1_noite');
  state.periodo = 'noite';
  screens.clearScreen();
  stage.clearActors();
  stage.setBg('telhado', 'dia', { fade: 0 });
  audio.music('noite');
  await ui.fade(false, 900);
  await ui.run([
    { t: 'À noite, Zenny sobe ao telhado da ala leste, o único lugar do castelo onde ninguém dá ordens a ele.' },
    { t: 'Klaus já está lá.' },
    { q: 'klaus', e: 'sorriso', t: 'Sabia que você vinha. Você sempre vem quando não consegue dormir.' },
    { q: 'zenny', t: 'E você sempre chega antes.' },
    { q: 'klaus', t: 'Lembra quando a gente era pequeno e você jurou que ia contar todas as estrelas de Gaia?' },
    { q: 'zenny', e: 'sorriso', t: 'Cheguei a trezentas e doze.' },
    { q: 'klaus', e: 'riso', t: 'Trezentas e doze! E depois dormiu no meu ombro.' },
    { pausa: 900 },
    { q: 'klaus', e: 'triste', t: 'Zenny... depois da cerimônia as coisas mudam. Eu vou ter um parceiro lendário, aulas com os reis, conselhos. E você vai continuar sendo...' },
    {
      q: 'zenny', t: 'O que Zenny responde?', escolha: [
        { t: 'O seu Glyphon. E o seu amigo. As duas coisas.', fx: { valores: { lealdade: 2 }, rel: { klaus: 8 }, flag: 'promessa_telhado' }, ir: [{ q: 'klaus', e: 'sorriso', t: 'As duas coisas. Promete?' }, { q: 'zenny', e: 'sorriso', t: 'Prometo.' }] },
        { t: 'Quem eu for. Ainda não sei o que é.', fx: { valores: { curiosidade: 1, sabedoria: 1 }, rel: { klaus: 3 } }, ir: [{ q: 'klaus', e: 'surpreso', t: '...Essa foi a coisa mais estranha e mais verdadeira que você já me disse.' }] },
        { t: 'Talvez as coisas não precisem mudar tanto.', fx: { valores: { gentileza: 2 }, rel: { klaus: 5 } }, ir: [{ q: 'klaus', e: 'sorriso', t: 'Talvez. Se a gente não deixar.' }] },
      ],
    },
    { q: 'klaus', t: 'Amanhã é o Teste. A gente vai junto, combinado?' },
    { t: 'Eles ficam ali até a lua passar por cima da torre central. Ninguém conta estrelas desta vez.' },
  ]);
  await ui.fade(true, 900);
  state.dia = 2; state.periodo = 'manha';
  await dia2Teste();
}

// ───────────────────────── DIA 2 ─────────────────────────
async function dia2Teste() {
  checkpoint('dia2_teste');
  state.dia = 2; state.periodo = 'manha';
  screens.clearScreen(); stage.clearActors();
  await ui.titleCard('Dia 2', 'O Teste de Potencial');
  stage.setBg('sala', 'dia', { fade: 0 });
  audio.music('tensao');
  const crystal = c => stage.addActor('cristal', crystalURL(c), { x: 50, y: 78, h: 30, z: 1, cls: 'crystal' });
  crystal('#dfe8ff');
  await ui.fade(false, 800);
  const rev = async (cor, ms) => { crystal(cor); audio.sfx('crystal'); stage.flash(cor, 500, 0.5); await wait(ms); };
  await ui.run([
    { t: 'A Sala de Anúncios está cheia: nobres, Glyphons, criados. No centro, sobre um pedestal, o cristal do Teste.' },
    { q: 'arauto', t: 'Por ordem de suas majestades, os reis de Gaia, abre-se o Teste de Potencial da primavera do ano de 4550.' },
    { q: 'mestre', t: 'Antes do cristal, as perguntas. O cristal mede o que vocês podem alcançar. As perguntas mostram quem vocês são. As criaturas se importam mais com a segunda coisa.' },
    { q: 'mestre', t: 'Zennycky Glyphon. Responda com sinceridade.' },
    { q: 'mestre', t: 'Uma tempestade se aproxima de uma vila. Você tem um único dia.', escolha: [
      { t: 'Estudo o céu e os ventos para entender de onde ela vem.', fx: { valores: { sabedoria: 2, curiosidade: 1 } } },
      { t: 'Ajudo as famílias mais frágeis a se abrigarem.', fx: { valores: { gentileza: 2, lealdade: 1 } } },
      { t: 'Lidero os moradores para reforçar as casas.', fx: { valores: { coragem: 2, ambicao: 1 } } },
    ] },
    { q: 'mestre', t: 'Você encontra um livro trancado na biblioteca, com o selo real.', escolha: [
      { t: 'Procuro um jeito de abrir. Livros existem para ser lidos.', fx: { valores: { curiosidade: 2, coragem: 1 } } },
      { t: 'Entrego a quem tem a chave. Não é meu.', fx: { valores: { lealdade: 2, sabedoria: 1 } } },
      { t: 'Guardo comigo até descobrir por que foi trancado.', fx: { valores: { ambicao: 2, sabedoria: 1 } } },
    ] },
    { q: 'mestre', t: 'Última. O que você mais teme perder?', escolha: [
      { t: 'As pessoas que eu amo.', fx: { valores: { lealdade: 2, gentileza: 1 } } },
      { t: 'A chance de saber a verdade.', fx: { valores: { curiosidade: 1, sabedoria: 2 } } },
      { t: 'O meu próprio caminho.', fx: { valores: { ambicao: 2, coragem: 1 } } },
    ] },
    { q: 'mestre', t: 'Obrigado. Agora, o cristal. Príncipe Klaus Teonis, do trono Aeris, primeiro.' },
    { t: 'Klaus encosta a mão no cristal.' },
    { call: async () => { await wait(300); await rev(RANKS[3].cor, 1200); } },
    { t: 'Um dourado intenso enche o salão. Aplausos educados. Ninguém está surpreso.' },
    { q: 'mestre', t: 'Potencial lendário. Como sempre foi com os Teonis.' },
    { call: async () => crystal('#dfe8ff') },
    { q: 'klaus', e: 'sorriso', t: '(Sua vez. Estou bem aqui.)' },
    { q: 'mestre', t: 'Zennycky Glyphon.' },
    { musica: null, t: 'Zenny encosta a mão no cristal. Por um instante, nada acontece.' },
    { pausa: 1400 },
    { call: async () => { await rev(RANKS[0].cor, 1300); } },
    { t: 'Cinza. Comum, como todos esperavam.' },
    { call: async () => { await rev(RANKS[1].cor, 1100); await rev(RANKS[2].cor, 1100); audio.sfx('rumble'); stage.shake(700); await rev(RANKS[3].cor, 900); await stage.flash('#fff6c0', 1200, 1); } },
    { t: 'Azul. Violeta. E então um dourado tão forte quanto o do príncipe.' },
    { t: 'O salão fica em silêncio absoluto.' },
    { q: 'rory', e: 'surpreso', t: 'Isso... isso é impossível. O cristal está com defeito.' },
    { q: 'mestre', e: 'serio', t: 'O cristal não tem defeito há trezentos anos, jovem Glyphon. Potencial... lendário.' },
    { musica: 'tensao' },
    { q: 'zenny', e: 'surpreso', t: 'Todos olham para Zenny.', escolha: [
      { t: 'Olhar para Klaus, buscando apoio.', fx: { valores: { lealdade: 2 }, rel: { klaus: 4 } }, ir: [{ q: 'klaus', e: 'surpreso', t: '...Zenny. Isso é... incrível. Eu acho. Não sei o que é.' }] },
      { t: 'Perguntar ao Mestre o que isso significa.', fx: { valores: { curiosidade: 2, sabedoria: 1 } }, ir: [{ q: 'mestre', t: 'Significa que você pode tentar. Não que vai conseguir. E que muita gente vai querer saber por quê.' }] },
      { t: 'Abaixar a cabeça e voltar em silêncio ao seu lugar.', fx: { valores: { sabedoria: 1, gentileza: 1 }, reputacao: 3 }, ir: [{ t: 'Os cochichos começam antes mesmo de Zenny chegar ao lugar.' }] },
    ] },
    { q: 'arauto', e: 'serio', t: 'O resultado será... registrado. A Cerimônia de Escolha acontecerá amanhã, ao amanhecer, no Jardim da Primavera.' },
    { fx: { flag: 'teste_feito', pista: { id: 'm_potencial', cat: 'misterio', titulo: 'Um Glyphon com potencial lendário', texto: 'O cristal mostrou potencial lendário para Zenny, algo nunca visto num Glyphon. O Mestre disse que o cristal não falha há 300 anos. Por que Zenny?' } } },
  ]);
  await ui.fade(true, 700);
  stage.removeActor('cristal');
  state.periodo = 'tarde';
  await dia2Livre();
}

async function dia2Livre() {
  checkpoint('dia2_livre');
  state.dia = 2; state.periodo = 'tarde';
  audio.music('tensao');
  const f = state.flags;
  const feitos = ['alice2', 'patio2', 'biblio2'].filter(k => f[k]).length;
  screens.castle({
    hora: 'dia', equipe: ['zenny', 'klaus'], onMenu: menu,
    objetivo: feitos < 2 ? 'O castelo inteiro comenta o resultado. Converse com as pessoas e investigue.' : 'Quando quiser, volte aos aposentos para a noite.',
    lugares: [
      { nome: 'Jardim', cena: 'jardim', marca: !f.alice2, acao: visitJardim2 },
      { nome: 'Pátio de treino', cena: 'patio', marca: !f.patio2, acao: visitPatio2 },
      { nome: 'Biblioteca', cena: 'biblioteca', marca: !f.biblio2, acao: visitBiblio2 },
      { nome: 'Aposentos', cena: 'aposentos', hora: 'noite', marca: feitos >= 2, acao: encerrarDia2 },
    ],
  });
  await ui.fade(false, 500);
}

function visitJardim2() {
  screens.visit({
    nome: 'Jardim', cena: 'jardim', onMenu: menu, voltar: dia2Livre,
    pessoas: [{ id: 'alice', marca: !state.flags.alice2, acao: async () => {
      if (state.flags.alice2) return ui.run([{ q: 'alice', t: 'Se precisar de mim, estou por aqui.' }]);
      await ui.run([
        { q: 'alice', e: 'surpreso', t: 'Zenny! Metade do castelo está dizendo que você enganou o cristal. A outra metade diz que você é filho perdido de algum rei.' },
        { q: 'alice', t: 'O Klaus foi chamado ao conselho dos tronos. Estão reunidos desde o almoço. Por sua causa, eu acho.' },
        { q: 'alice', e: 'triste', t: 'E as Lumíneas não vieram hoje. Os jardins estão quietos demais. Nunca vi isso numa véspera de cerimônia.' },
        { q: 'zenny', t: 'Algo assustou as criaturas?', escolha: [
          { t: 'Vou ficar atento. Obrigado por me contar.', fx: { valores: { sabedoria: 1, gentileza: 1 }, rel: { alice: 4 } } },
          { t: 'Você também acha que eu enganei o cristal?', fx: { valores: { coragem: 1 }, rel: { alice: 2 } }, ir: [{ q: 'alice', e: 'sorriso', t: 'Você não consegue nem mentir sobre quem comeu o último pão da cozinha.' }] },
        ] },
        { fx: { flag: 'alice2', pista: { id: 'm_jardins', cat: 'misterio', titulo: 'Jardins silenciosos', texto: 'Na véspera da cerimônia, as Lumíneas não apareceram nos jardins, ao contrário do que sempre acontece. Algo as assustou?' } } },
      ]);
      dia2Livre();
    } }],
  });
}

function visitPatio2() {
  screens.visit({
    nome: 'Pátio de treino', cena: 'patio', onMenu: menu, voltar: dia2Livre,
    pessoas: [
      { id: 'erick', acao: () => ui.run([{ q: 'erick', e: 'sorriso', t: 'Lendário! Eu sabia que você tinha alguma coisa. Só não sabia que era isso tudo.' }, { q: 'erick', e: 'serio', t: 'Amanhã, faça o que achar certo. Não o que esperam de você. Eu vou estar lá.' }, { fx: { rel: { erick: 3 } } }]) },
      { id: 'rory', marca: !state.flags.patio2, acao: async () => {
        if (state.flags.patio2) return ui.run([{ q: 'rory', e: 'bravo', t: 'Some daqui.' }]);
        await ui.run([
          { q: 'rory', e: 'bravo', t: 'Lendário. Você. Eu treinei a vida inteira para tirar um raro, e todo mundo disse que foi um milagre.' },
          { q: 'rory', e: 'serio', t: 'Você limpa o chão dos Teonis e o cristal acende dourado. Me diz, Zennycky: de quem você é filho de verdade?' },
          { q: 'zenny', t: 'Como Zenny reage?', escolha: [
            { t: 'Eu não sei por que aconteceu. Também quero entender.', fx: { valores: { curiosidade: 1, gentileza: 1 }, rel: { rory: 3 } }, ir: [{ q: 'rory', e: 'serio', t: '...Então descubra. Porque, se for trapaça, eu descubro antes.' }] },
            { t: 'Não fale da minha família.', fx: { valores: { coragem: 2 }, rel: { rory: -5 } }, ir: [{ q: 'rory', e: 'riso', t: 'Ou o quê? Vai mandar a sua criatura imaginária me morder?' }] },
            { t: 'Ir embora sem responder.', fx: { valores: { sabedoria: 2 }, rel: { rory: -2 } }, ir: [{ q: 'rory', e: 'bravo', t: 'Isso, foge! Amanhã todo mundo vai ver o que você é.' }] },
          ] },
          { fx: { flag: 'patio2', pista: { id: 'm_filho', cat: 'misterio', titulo: '"De quem você é filho?"', texto: 'Rory insinuou que o potencial de Zenny vem de alguma origem escondida da família dele.' } } },
        ]);
        dia2Livre();
      } },
    ],
  });
}

function visitBiblio2() {
  screens.visit({
    nome: 'Biblioteca', cena: 'biblioteca', hora: 'noite', onMenu: menu, voltar: dia2Livre,
    acoes: [{ nome: state.flags.biblio2 ? 'Folhear o Códice' : 'Procurar registros de Glyphons', marca: !state.flags.biblio2, acao: async () => {
      if (state.flags.biblio2) return ui.openCodex();
      await ui.run([
        { t: 'A biblioteca está vazia. Zenny procura qualquer registro de um Glyphon com potencial acima do comum.' },
        { t: 'Listas de cerimônias antigas. Muitos Glyphons comuns, alguns raros, um único mítico, há mais de um século. Nenhum lendário.' },
        { t: 'Num canto, um registro chama a atenção: uma criatura lendária que "não responde a cerimônias há séculos".' },
        { q: 'zenny', e: 'surpreso', t: 'O nome... foi raspado da página.' },
        { t: 'Alguém usou uma lâmina com muito cuidado. Sobrou só a primeira letra, uma runa que Zenny não reconhece.' },
        { fx: { flag: 'biblio2', valores: { curiosidade: 1 }, pista: { id: 'm_raspado', cat: 'misterio', titulo: 'O nome raspado', texto: 'Um registro antigo fala de uma criatura lendária que não aparece em cerimônias há séculos. O nome foi raspado da página; sobrou só uma runa desconhecida. Quem raspou? Por quê?' } } },
      ]);
      dia2Livre();
    } }],
  });
}

async function encerrarDia2() {
  const feitos = ['alice2', 'patio2', 'biblio2'].filter(k => state.flags[k]).length;
  if (feitos < 2) return ui.run([{ q: 'zenny', t: 'Não vou conseguir dormir sem entender um pouco melhor o que está acontecendo.' }]);
  await ui.fade(true, 700);
  await dia2Noite();
}

async function dia2Noite() {
  checkpoint('dia2_noite');
  state.periodo = 'noite';
  screens.clearScreen(); stage.clearActors();
  stage.setBg('aposentos', 'noite', { fade: 0 });
  audio.music('noite');
  await ui.fade(false, 900);
  await ui.run([
    { t: 'À noite, o quartinho de Zenny parece menor do que nunca.' },
    { q: 'zenny', e: 'triste', t: 'Lendário. Eu.' },
    { q: 'zenny', t: 'No silêncio, Zenny pensa...', escolha: [
      { t: '"E se for um erro? E se amanhã todos virem que eu não sou nada demais?"', fx: { valores: { gentileza: 1, sabedoria: 1 } } },
      { t: '"Se for verdade, eu quero entender por quê."', fx: { valores: { curiosidade: 2 } } },
      { t: '"Amanhã eu faço o que tiver que fazer. Por mim."', fx: { valores: { ambicao: 2, coragem: 1 } } },
    ] },
    { sfx: 'select', t: 'Três batidas na porta. Duas rápidas, uma lenta. Só uma pessoa bate assim.' },
    { q: 'klaus', e: 'serio', t: 'Posso entrar? O conselho acabou agora. Meu pai falou de você a reunião inteira.' },
    { q: 'klaus', e: 'triste', t: 'Eles estão com medo, Zenny. Os reis. Um Glyphon com potencial lendário... ninguém sabe o que isso significa.' },
    { q: 'klaus', t: 'Você vai tentar uma lendária amanhã?' },
    { q: 'zenny', t: 'O que Zenny responde?', escolha: [
      { t: 'Não sei. Só quero uma criatura que me queira de verdade.', fx: { valores: { gentileza: 2, sabedoria: 1 }, rel: { klaus: 5 } }, ir: [{ q: 'klaus', e: 'sorriso', t: 'É a resposta mais Zenny possível. Ninguém pode reclamar disso.' }] },
      { t: 'Se eu tenho o direito, por que não?', fx: { valores: { ambicao: 2, coragem: 1 }, rel: { klaus: -2 } }, ir: [{ q: 'klaus', e: 'serio', t: '...É. Por que não. Só vai ser estranho. Vão comparar a gente.' }] },
      { t: 'Não vou fazer nada que te deixe numa posição ruim.', fx: { valores: { lealdade: 3 }, rel: { klaus: 7 } }, ir: [{ q: 'klaus', e: 'bravo', t: 'Ei. Você não precisa se diminuir por mim. Nunca. Entendeu?' }] },
    ] },
    { se: s => s.flags.promessa_telhado, entao: [{ q: 'klaus', e: 'sorriso', t: 'As duas coisas, lembra? O meu Glyphon e o meu amigo. Nenhum cristal muda isso.' }] },
    { q: 'klaus', e: 'sorriso', t: 'Dorme. Amanhã a gente enfrenta aquele jardim inteiro juntos.' },
  ]);
  await ui.fade(true, 900);
  state.dia = 3; state.periodo = 'manha';
  await dia3Cerimonia();
}

// ───────────────────────── DIA 3: CERIMÔNIA ─────────────────────────
const POOL = ['musgalho', 'brasinho', 'brisote', 'gotelo', 'faiscolo', 'lontrina', 'zefirante', 'luminea', 'peconhela', 'zumbrilho', 'brumacervo', 'escamorra'];

function placeCreatures(skip = []) {
  const slots = ceremonySlots(POOL.length);
  POOL.forEach((id, i) => {
    if (skip.includes(id)) return;
    const c = CREATURES[id];
    stage.addActor('cr_' + id, creatureURL(id, 64), { x: slots[i].x, y: slots[i].y, h: 13 * (0.75 + c.modelo.tam * 0.35), z: 2 + Math.round(slots[i].y), cls: 'idle', flip: slots[i].x > 50 });
  });
}

async function dia3Cerimonia() {
  checkpoint('dia3_cerimonia');
  state.dia = 3; state.periodo = 'manha';
  screens.clearScreen(); stage.clearActors();
  POOL.forEach(id => applyEffects({ ver: id }));
  await ui.titleCard('Dia 3', 'A Cerimônia de Escolha');
  stage.setBg('primavera', 'dia', { fade: 0 });
  stage.petals(true);
  audio.music('cerimonia');
  placeCreatures();
  await ui.fade(false, 1000);
  await ui.run([
    { t: 'O sol nasce sobre o Jardim da Primavera. Pétalas caem das árvores enquanto as criaturas divinas ocupam o círculo de pedra, uma a uma, vindas ninguém sabe de onde.' },
    { q: 'benjamin', e: 'sorriso', t: 'Você deve ser o Zenny. Benjamin Sólen, de Delphin. Viemos assistir. O Solárion insistiu.' },
    { q: 'benjamin', t: 'Eu sonhei com esta manhã, sabia? Asas escuras sobre um jardim florido. Não sei o que significa. Quase nunca sei.' },
    { fx: { ver: 'solarion', pista: { id: 'p_benjamin', cat: 'pessoa', titulo: 'Benjamin Sólen', texto: 'De Delphin, 13 anos, linhagem de Apolo. Parceiro: Solárion (mítica). Sonhou com "asas escuras sobre um jardim florido".' } } },
    { q: 'mestre', t: 'Aspirantes. Lembrem-se: vocês não escolhem sozinhos. Aproximem-se, e a criatura decidirá.' },
    { q: 'mestre', t: 'Príncipe Klaus Teonis, do trono Aeris.' },
    { t: 'Klaus atravessa o círculo até Zefirante. O cervo celeste o observa por um longo momento...', call: async () => { await stage.anim('cr_zefirante', 'bounce', 900); } },
    { t: '...e abaixa os chifres em forma de asas.' },
    { call: async () => { await linkScene('klaus', 'zefirante', 20); state.flags.klaus_contrato = true; stage.removeActor('cr_zefirante'); } },
    { se: s => s.rel.klaus >= 55, entao: [{ q: 'klaus', e: 'riso', t: 'Zenny! Ele me quis! Ele me quis de verdade!' }], senao: [{ q: 'klaus', e: 'sorriso', t: 'Ele me aceitou. ...Sua vez, Zenny.' }] },
    { fx: { pista: { id: 'c_zef_ok', cat: 'criatura', titulo: 'Zefirante aceita Klaus', texto: 'Como manda a tradição, Zefirante firmou contrato com o herdeiro do trono Aeris.' } } },
    { q: 'mestre', t: 'Zennycky Glyphon. Potencial... lendário.' },
    { t: 'Zenny dá o primeiro passo.' },
    { call: async () => {
      audio.music('umbrelis'); audio.sfx('rumble');
      stage.freezePetals(true);
      await stage.tint('#1c1440', 0.45, 1200);
      stage.shake(600);
      stage.addActor('umbrelis', creatureURL('umbrelis', 64), { x: 50, y: 80, h: 40, z: 200, cls: 'idle glow-umb', enter: 'materialize' });
      applyEffects({ ver: 'umbrelis' });
      await stage.flash('#e05cc8', 900, 0.6);
    } },
    { t: 'As pétalas param no ar. No centro do círculo, onde não havia nada, surge uma criatura que ninguém ali jamais tinha visto.' },
    { t: 'Um lince coroado, de pelo escuro como a noite, com asas de mariposa e constelações acesas na pelagem.' },
    { q: 'mestre', e: 'surpreso', t: 'Umbrelis... Ela não aparece numa cerimônia desde antes dos registros que eu conheço.' },
    { fx: { pista: { id: 'm_umbrelis', cat: 'misterio', titulo: 'O retorno de Umbrelis', texto: 'Uma criatura lendária que ninguém via em cerimônias há séculos surgiu quando Zenny deu o primeiro passo. Seria a criatura do nome raspado na biblioteca?' } } },
    { t: 'A criatura não olha para mais ninguém. Os olhos dela estão em Zenny.' },
    { q: 'c:umbrelis', t: '...' },
    { t: 'Zenny ouve uma voz que não é voz, como uma lembrança que não é dele: "Mostre-me."' },
  ]);
  await provaUmbrelis();
}

// ── A prova de Umbrelis: três situações, sem sorteio ──
async function provaUmbrelis() {
  let pontos = 0;
  const v = state.valores;
  const total = Object.values(v).reduce((a, b) => a + b, 0) || 1;
  const afinidade = (v.sabedoria + v.curiosidade + v.gentileza) / total;
  await ui.run([
    { t: 'Primeira prova.' },
    { t: 'Umbrelis abre as asas. No ar, surgem letras de luz, runas, formando uma palavra incompleta. Falta a última letra.', call: async () => { await stage.anim('umbrelis', 'pulse', 900); } },
    { q: 'zenny', t: 'O que Zenny faz?', escolha: [
      { t: 'Completar a palavra com a runa que parece certa.', ir: [
        { se: () => v.curiosidade + v.sabedoria >= 6,
          entao: [{ t: 'Zenny reconhece a forma: é uma das runas antigas que ele estudou escondido. A palavra se completa e brilha.' }, { call: async () => { pontos += 2; } }],
          senao: [{ t: 'Zenny arrisca uma runa. A palavra se completa... quase. A última letra tremula, torta.' }, { call: async () => { pontos += 1; } }] },
      ] },
      { t: 'Perguntar em voz alta o que a palavra significa.', ir: [{ t: 'As runas giram devagar ao redor de Zenny, como se a pergunta fosse exatamente a resposta certa.' }, { call: async () => { pontos += 2; } }] },
      { t: 'Dar um passo para trás. Não é seguro mexer no que não se entende.', ir: [{ t: 'As runas se apagam uma a uma.' }, { call: async () => { pontos += 0; } }] },
    ] },
    { t: 'Segunda prova.' },
    { t: 'Assustada pela sombra de Umbrelis, uma Lumínea pequena cai das árvores e se debate no chão, entre Zenny e a criatura.', call: async () => { stage.addActor('lum', creatureURL('luminea', 64), { x: 36, y: 80, h: 11, z: 210, cls: 'shake-loop' }); } },
    { q: 'zenny', t: 'O que Zenny faz?', escolha: [
      { t: 'Ajoelhar e proteger a Lumínea com as mãos.', ir: [{ t: 'A pequena mariposa se acalma nas mãos de Zenny e volta a brilhar. Umbrelis inclina a cabeça.' }, { call: async () => { pontos += 2; stage.removeActor('lum'); } }] },
      { t: 'Manter os olhos em Umbrelis. É isso que importa agora.', ir: [{ t: 'A Lumínea foge sozinha, tropeçando no ar. Umbrelis acompanha a fuga com os olhos, e não com Zenny.' }, { call: async () => { stage.removeActor('lum'); } }] },
      { t: 'Pedir a Klaus que cuide dela, sem sair do lugar.', ir: [{ q: 'klaus', e: 'surpreso', t: 'Eu? Tá, tá, deixa comigo!' }, { t: 'Umbrelis observa Klaus com a Lumínea, e depois Zenny, como se pesasse alguma coisa.' }, { call: async () => { pontos += 1; stage.removeActor('lum'); } }] },
    ] },
    { t: 'Terceira prova.' },
    { t: 'Umbrelis se aproxima até ficar a um passo de Zenny. A voz volta, mais clara: "Por que você?"', call: async () => { await stage.anim('umbrelis', 'pulse', 900); } },
    { q: 'zenny', t: 'O que Zenny responde?', escolha: [
      { t: '"Eu não sei. Mas quero descobrir."', fx: { valores: { curiosidade: 1 } }, ir: [{ call: async () => { pontos += 2; } }] },
      { t: '"Porque eu mereço tanto quanto qualquer nobre."', fx: { valores: { ambicao: 1 } }, ir: [{ call: async () => { pontos += 0; } }] },
      { t: '"Para servir melhor ao meu príncipe."', fx: { valores: { lealdade: 1 } }, ir: [{ call: async () => { pontos += 1; } }] },
    ] },
  ]);
  if (afinidade >= 0.5) pontos += 1;
  const res = pontos >= 5 ? 'plena' : pontos >= 3 ? 'parcial' : 'recusa';
  state.prova = res;
  if (res === 'plena') {
    await ui.run([{ t: 'Umbrelis fecha os olhos e encosta a testa na mão de Zenny. As constelações da pelagem se acendem, uma a uma.' }]);
    await contrato('umbrelis', 30);
  } else if (res === 'parcial') {
    await ui.run([{ t: 'Umbrelis hesita. Então se deita aos pés de Zenny, com as asas ainda meio abertas, como quem pode ir embora a qualquer momento.' }]);
    await contrato('umbrelis', 10);
    applyEffects({ pista: { id: 'c_fragil', cat: 'criatura', titulo: 'Um vínculo frágil', texto: 'Umbrelis aceitou Zenny, mas com reservas. O vínculo entre os dois começou baixo e precisa ser conquistado.' } });
  } else {
    audio.sfx('recusa');
    await ui.run([
      { t: 'Umbrelis recua. Não com raiva, mas com algo parecido com tristeza.', call: async () => { await stage.moveActor('umbrelis', 88, 52, 1400); stage.actor('umbrelis').style.height = '16%'; } },
      { t: 'Ela sobe até o galho mais alto de uma das árvores e fica lá, observando.' },
      { q: 'mestre', e: 'serio', t: 'A prova não foi suficiente... desta vez. Mas você ainda pode tentar outra criatura, Zennycky.' },
      { fx: { pista: { id: 'm_observa', cat: 'misterio', titulo: 'Umbrelis continua observando', texto: 'Umbrelis recusou o contrato depois da prova, mas não foi embora. Ficou no alto de uma árvore, observando Zenny.' } } },
    ]);
    await stage.clearTint(800);
    stage.freezePetals(false);
    audio.music('cerimonia');
    await escolherOutra();
  }
  await escandalo();
}

async function contrato(id, vinculo) {
  state.parceiro = id;
  state.vinculo = vinculo;
  await linkScene('zenny', id, vinculo);
  stage.removeActor(id === 'umbrelis' ? 'umbrelis' : 'cr_' + id);
  await stage.clearTint(800);
  stage.freezePetals(false);
  const c = CREATURES[id];
  await ui.run([
    { q: 'c:' + id, t: '...' },
    { t: `Zenny sente, pela primeira vez, uma presença que não é a dele: atenta, curiosa, aliviada. ${c.nome} também o queria.` },
    { fx: { pista: { id: 'c_parceiro', cat: 'criatura', titulo: `${c.nome}, parceira de Zenny`, texto: `${c.nome} (${RANKS[c.rank].nome}) firmou contrato com Zenny na Cerimônia de 4550. Vínculo inicial: ${vinculo}%.` } } },
  ]);
  save();
}

// Animação do contrato (vínculo): fios de luz e runas entre o aspirante e a criatura.
async function linkScene(pid, cid, pct) {
  const L = document.getElementById('link');
  ui.hideDialog();
  const runes = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
  L.innerHTML = `
    <div class="lk-band">
      <img class="px lk-p" src="${bustURL(pid, 'surpreso')}">
      <div class="lk-thread"><i class="lk-orb"></i>${[...Array(9)].map((_, i) => `<span style="animation-delay:${0.3 + i * 0.12}s">${runes[(i * 7 + cid.length) % runes.length]}</span>`).join('')}</div>
      <img class="px lk-c" src="${creatureURL(cid, 64)}">
    </div>
    <div class="lk-text">${ui.esc(CHARACTERS[pid].apelido)} formou um vínculo com <b>${ui.esc(CREATURES[cid].nome)}</b>!</div>
    <div class="lk-pct">Vínculo <b>0%</b></div>`;
  L.classList.remove('hidden');
  audio.sfx('vinculo');
  await wait(1400);
  const b = L.querySelector('.lk-pct b');
  for (let i = 0; i <= pct; i++) { b.textContent = i + '%'; await wait(28); }
  await wait(1500);
  L.classList.add('out');
  await wait(600);
  L.classList.add('hidden');
  L.classList.remove('out');
}

function chanceLabel(p) {
  if (p >= 0.8) return ['Muito alta', 't-good'];
  if (p >= 0.6) return ['Alta', 't-good'];
  if (p >= 0.4) return ['Média', 't-mid'];
  if (p >= 0.15) return ['Baixa', 't-bad'];
  return ['Quase impossível', 't-bad'];
}

async function escolherOutra() {
  const pot = CHARACTERS.zenny.potencial;
  while (!state.parceiro) {
    const disp = POOL.filter(id => id !== 'zefirante' && !state.tentativas.includes(id));
    if (!disp.length) {
      await ui.run([
        { t: 'Todas as criaturas se afastaram. Zenny fica sozinho no centro do jardim.' },
        { t: 'Então, do alto da árvore, Umbrelis desce. Devagar. Como quem decidiu dar uma segunda chance.', call: async () => { await stage.moveActor('umbrelis', 50, 80, 1400); stage.actor('umbrelis').style.height = '40%'; } },
      ]);
      state.prova = 'segunda_chance';
      await contrato('umbrelis', 5);
      return;
    }
    const pick = await pickPanel(disp, pot);
    const c = CREATURES[pick];
    const chance = contractChance(pot, c.rank, affinity(state.valores, c));
    await ui.run([{ t: `Zenny se aproxima de ${c.nome} e estende a mão.`, call: async () => { await stage.anim('cr_' + pick, 'bounce', 800); } }]);
    if (Math.random() < chance) { await contrato(pick, 20); return; }
    audio.sfx('recusa');
    state.tentativas.push(pick);
    applyEffects({ reputacao: -3 });
    await stage.anim('cr_' + pick, 'refuse', 900);
    await ui.run([
      { t: `${c.nome} observa Zenny... e vira o rosto. Recusou.` },
      { q: 'rory', e: 'riso', t: state.tentativas.length === 1 ? 'Ha! Nem o potencial lendário salva um servo.' : 'Mais uma! Alguém está contando?' },
    ]);
  }
}

function pickPanel(ids, pot) {
  return new Promise(resolve => {
    const wrap = ui.el('div', 'pick');
    wrap.innerHTML = `<p class="muted">Potencial de Zenny: <b>${RANKS[pot].nome}</b>. Tentar abaixo do potencial é mais fácil. A afinidade depende do que a criatura procura e do que as escolhas de Zenny revelaram.</p>`;
    const grid = ui.el('div', 'pick-grid');
    ids.forEach(id => {
      const c = CREATURES[id];
      const af = affinity(state.valores, c);
      const [lab, cls] = chanceLabel(contractChance(pot, c.rank, af));
      const card = ui.el('div', 'pick-card');
      card.style.setProperty('--c', RANKS[c.rank].cor);
      card.innerHTML = `<img class="px" src="${creatureURL(id, 64)}"><div>${ui.rankChip(c.rank)}<b>${ui.esc(c.nome)}</b>
        <small>${c.tipos.map(t => TYPES[t].icone + ' ' + TYPES[t].nome).join(' · ')}</small>
        <small>Procura: ${c.valores.map(v => VALORES[v]).join(', ')}</small>
        <div>Afinidade ${ui.stars(af)}</div><div class="${cls}">Chance: ${lab}</div>
        <button class="btn small">Tentar contrato</button></div>`;
      card.querySelector('button').onclick = () => { ui.closePanel(); resolve(id); };
      grid.appendChild(card);
    });
    wrap.appendChild(grid);
    ui.openPanel('Escolha uma criatura para tentar o contrato', wrap, { wide: true, onClose: () => pickPanel(ids, pot).then(resolve) });
  });
}

// ── Escândalo e duelo ──
async function escandalo() {
  const c = CREATURES[state.parceiro];
  const alto = c.rank >= 2;
  await ui.run([
    { se: c.rank === 3, entao: [{ t: 'O aplauso não vem. O que vem é um murmúrio que cresce até virar barulho. Um servo Glyphon com uma lendária. No mesmo dia que o príncipe.' }] },
    { se: c.rank === 2, entao: [{ t: 'Alguns aplaudem. Outros cruzam os braços. Um Glyphon com uma criatura mítica não acontecia há mais de um século.' }] },
    { se: c.rank < 2, entao: [{ t: 'Os aplausos são educados, e um pouco aliviados. A ordem das coisas parece preservada.' }] },
    { se: alto, entao: [{ q: 'rory', e: 'bravo', t: 'Isso é uma afronta! Uma criatura desse ranque com um servo! Vocês vão mesmo deixar?' }],
      senao: [{ q: 'rory', e: 'riso', t: 'Potencial lendário... e termina com isso? Que desperdício.' }] },
    { se: alto, entao: [{ q: 'arauto', e: 'serio', t: 'O contrato é válido pelas leis da cerimônia. Porém... suas majestades certamente vão querer discutir o assunto.' }] },
    { q: 'erick', e: 'serio', t: 'Chega, Rory. A criatura escolheu. É a única coisa que importa numa cerimônia.' },
    { q: 'rory', e: 'bravo', t: 'Então que ele prove. Um duelo, aqui e agora. Eu e o Vicente contra ele. Vamos ver se esse contrato vale alguma coisa.' },
    { q: 'zenny', t: 'O que Zenny faz?', escolha: [
      { t: 'Aceitar o duelo.', fx: { valores: { coragem: 2 }, reputacao: 4 } },
      { t: '"Não quero brigar com ninguém."', fx: { valores: { gentileza: 2 }, reputacao: -2 }, ir: [{ q: 'rory', e: 'riso', t: 'Claro que não quer. Porque sabe que vai perder.' }] },
      { t: 'Olhar para Klaus.', fx: { valores: { lealdade: 2 }, rel: { klaus: 3 } } },
    ] },
    { q: 'klaus', e: 'serio', t: 'Dois contra um não é duelo, Rory. Eu luto com o Zenny. Zefirante e eu acabamos de nos conhecer. Que jeito melhor de começar?' },
    { q: 'erick', t: 'Então será um duelo amistoso, dois contra dois, no pátio de treino. Eu sou o juiz. Ninguém se machuca de verdade, entenderam?' },
    { fx: { ver: 'pedrisco', pista: { id: 'p_vicente', cat: 'pessoa', titulo: 'Vicente Glyphon', texto: 'Glyphon que acompanha Rory. Parceiro: Pedrisco (comum).' } } },
    { se: s => s.parceiro === 'umbrelis', entao: [{ q: 'erick', t: 'Dica: golpes de Terra não fazem nada contra o Zefirante, que é do tipo Vento. E a Sombra da Umbrelis é forte contra Terra.' }] },
  ]);
  await ui.fade(true, 600);
  stage.petals(false);
  stage.clearActors();
  await battle({
    mapa: 'patio', titulo: 'Duelo no pátio', objetivo: 'Renda as duplas de Rory e Vicente.', cena: 'patio', forcaInimiga: 0.75, turnosMax: 12,
    aliados: [
      { personagem: 'zenny', criatura: state.parceiro, x: 3, y: 6, vinculo: state.vinculo },
      { personagem: 'klaus', criatura: 'zefirante', x: 6, y: 6, vinculo: 20 },
    ],
    inimigos: [
      { personagem: 'rory', criatura: 'corvelio', x: 4, y: 0, vinculo: 55 },
      { personagem: 'vicente', criatura: 'pedrisco', x: 6, y: 1, vinculo: 40 },
    ],
  }, async res => {
    state.flags.duelo = res;
    if (res === 'vitoria') applyEffects({ reputacao: 8, rel: { klaus: 5, rory: -4 }, vinculo: 15 });
    else applyEffects({ reputacao: -2, rel: { klaus: 3 }, vinculo: 8 });
    stage.setBg('patio', 'dia', { fade: 0 });
    await ui.run(res === 'vitoria' ? [
      { q: 'erick', e: 'riso', t: 'E a vitória é de Zenny e Klaus! Rory, aperte a mão deles.' },
      { q: 'rory', e: 'bravo', t: '...Sorte de principiante. Isso não muda o que você é, Zennycky.' },
      { t: `${nomeParceiro()} encosta a cabeça no ombro de Zenny. O vínculo entre os dois ficou mais forte. (Vínculo: ${state.vinculo}%)` },
    ] : [
      { q: 'erick', t: 'Vitória de Rory e Vicente. Mas, sinceramente? Para quem firmou contrato hoje de manhã, vocês foram muito bem.' },
      { q: 'rory', e: 'sorriso', t: 'Viram? Um contrato não transforma um servo em nobre.' },
      { q: 'klaus', e: 'bravo', t: 'Da próxima vez, Rory. Da próxima vez.' },
      { t: `${nomeParceiro()} não sai do lado de Zenny. Perder juntos também aproxima. (Vínculo: ${state.vinculo}%)` },
    ]);
    state.periodo = 'tarde';
    await ui.fade(true, 500);
    await dia3Pos();
  });
}

async function battle(opts, after) {
  screens.clearScreen();
  stage.clearActors();
  stage.setBg(opts.cena || 'patio', 'dia', { fade: 0 });
  stage.tint('#1c1440', 0.35, 10);
  audio.music('batalha');
  let b;
  b = createBattle({ ...opts, onEnd: async res => { b.dispose(); await stage.clearTint(10); await after(res); } });
  await ui.fade(false, 500);
}

// ───────────────────────── PÓS-DUELO / FIM DO ATO ─────────────────────────
async function dia3Pos() {
  checkpoint('dia3_pos');
  state.dia = 3; state.periodo = 'tarde';
  audio.music('castelo');
  const f = state.flags;
  screens.castle({
    hora: 'dia', equipe: ['zenny', 'klaus'], onMenu: menu,
    objetivo: f.fim_mestre ? 'Quando estiver pronto, vá ao portão do castelo.' : 'O Mestre da Cerimônia quer falar com você no jardim.',
    lugares: [
      { nome: 'Jardim', cena: 'jardim', marca: !f.fim_mestre || !f.fim_klaus, acao: visitJardimFim },
      { nome: 'Pátio de treino', cena: 'patio', acao: () => screens.visit({ nome: 'Pátio de treino', cena: 'patio', onMenu: menu, voltar: dia3Pos, pessoas: [
        { id: 'erick', acao: () => ui.run([{ q: 'erick', e: 'sorriso', t: `Promessa é promessa: quando quiser treinar, é só vir. Você e ${nomeParceiro()} têm muito o que descobrir.` }]) },
        { id: 'rory', acao: () => ui.run([{ q: 'rory', e: 'serio', t: 'Não pense que acabou.' }]) },
      ] }) },
      { nome: 'Biblioteca', cena: 'biblioteca', acao: () => ui.openCodex() },
      { nome: 'Portão do castelo', cena: 'castelo', marca: !!f.fim_mestre, acao: fimDoAto },
    ],
  });
  await ui.fade(false, 500);
}

function visitJardimFim() {
  screens.visit({
    nome: 'Jardim', cena: 'jardim', onMenu: menu, voltar: dia3Pos,
    pessoas: [
      { id: 'mestre', marca: !state.flags.fim_mestre, acao: async () => {
        await ui.run([
          { q: 'mestre', t: 'Zennycky. Eu devia estar preparando o relatório para os reis. Em vez disso, estou aqui fazendo perguntas a mim mesmo.' },
          { q: 'mestre', e: 'serio', t: 'O cristal não mede sangue nem título. Mede o que a pessoa pode sustentar. Foi a tradição que transformou isso em ranque de família.' },
          { q: 'mestre', t: 'Os registros de Etérea não vão te dar respostas. Alguém cuidou disso, como você deve ter percebido na biblioteca.' },
          { se: s => s.flags.biblio2, entao: [{ q: 'zenny', t: 'O nome raspado...' }, { q: 'mestre', t: 'Exato.' }] },
          { q: 'mestre', t: 'As dez cidades de Gaia guardam as próprias memórias. Cada grande família tem arquivos, lendas, testemunhas. Se eu quisesse a verdade, começaria por elas.' },
          { fx: { flag: 'fim_mestre', pista: { id: 'm_cidades', cat: 'misterio', titulo: 'As memórias das dez cidades', texto: 'O Mestre sugeriu que as respostas sobre o potencial de Zenny e sobre os registros apagados estão nas dez cidades de Gaia, nos arquivos e lendas das grandes famílias.' } } },
          { fx: { pista: { id: 'm_tradicao', cat: 'misterio', titulo: 'Quem inventou os ranques por família?', texto: 'Segundo o Mestre, o cristal mede o que a pessoa pode sustentar, não o sangue. A ligação entre ranque e família seria só tradição. Desde quando?' } } },
        ]);
        visitJardimFim();
      } },
      { id: 'klaus', marca: !state.flags.fim_klaus, acao: async () => {
        await ui.run([
          { q: 'klaus', t: 'O conselho dos quatro tronos vai se reunir de novo por sua causa. Meu pai disse que "não há precedentes". Ele fala assim quando não sabe o que fazer.' },
          { q: 'klaus', e: 'sorriso', t: `O Zefirante não para de olhar para ${state.parceiro === 'umbrelis' ? 'a Umbrelis' : nomeParceiro()}. Acho que eles também têm coisas para conversar.` },
          { q: 'klaus', e: 'serio', t: 'Se você for procurar respostas fora do castelo... eu vou junto. Nem tenta discutir.' },
          { fx: { flag: 'fim_klaus', rel: { klaus: 3 } } },
        ]);
        visitJardimFim();
      } },
    ],
  });
}

async function fimDoAto() {
  if (!state.flags.fim_mestre) return ui.run([{ q: 'zenny', t: 'Antes de sair, quero falar com o Mestre da Cerimônia.' }]);
  let go = false;
  await ui.run([{ t: 'Encerrar o Ato 1?', escolha: [{ t: 'Sim, partir', ir: [{ call: async () => { go = true; } }] }, { t: 'Ainda não' }] }]);
  if (!go) return;
  checkpoint('fim');
  state.flags.ato1_completo = true;
  save();
  await ui.fade(true, 700);
  screens.clearScreen(); stage.clearActors();
  stage.setBg('castelo', 'dia', { fade: 0 });
  audio.music('cerimonia');
  await ui.titleCard('Fim do Ato 1', 'A Cerimônia');
  await ui.fade(false, 600);
  await ui.run([
    { t: `Zenny e ${nomeParceiro()} atravessam o portão de Etérea, com Klaus e Zefirante logo atrás.` },
    { t: 'Dez cidades. Dez famílias. Um nome raspado de um livro. E uma pergunta que agora pertence ao reino inteiro: por que um Glyphon?' },
    { t: 'O Ato 2, "As Dez Cidades", começa a partir daqui. E três dessas cidades ainda esperam um nome do autor.' },
  ]);
  ui.openMap();
  await ui.waitPanelClose();
  toTitle();
}

// Atalhos para testes (só com ?debug na URL).
export const debug = { abertura, dia1Livre, treino, dia1Noite, dia2Teste, dia2Livre, dia2Noite, dia3Cerimonia, provaUmbrelis, escandalo, dia3Pos, fimDoAto, linkScene };
