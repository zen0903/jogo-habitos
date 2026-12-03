// ATO 1: A CERIMÔNIA
// Formato dos roteiros (lista de passos executada por ui.run):
//   { q: 'klaus', t: 'fala' }           fala (q = quem; sem q = narração; 'c:id' = criatura)
//   { q, t, escolha: [ { t, fx, ir } ] } escolha; fx = efeitos; ir = passos seguintes
//   { fx: {...} }                        efeitos: valores, rel, reputacao, flag, pista, ver
//   { se: s => bool, entao: [], senao: [] }
//   { call: async () => {} }             ação de jogo (câmera, cena, batalha…)
import * as ui from './ui.js';
import { setScene, sleep } from './engine.js';
import { createHub } from './scenes/hub.js';
import { createStage } from './scenes/ceremony.js';
import { createBattle } from './scenes/battle.js';
import { state, save, applyEffects } from './state.js';
import { CREATURES, RANKS, VALORES, affinity, contractChance } from './data/creatures.js';
import { CHARACTERS } from './data/characters.js';
import { TYPES } from './data/types.js';

let backToTitle = () => {};
export function setTitleHandler(fn) { backToTitle = fn; }
const nomeParceiro = () => state.parceiro ? CREATURES[state.parceiro].nome : '';

// ───────────────────────── INÍCIO ─────────────────────────
export async function startNewGame() {
  ui.setHud(false);
  await ui.fade(true, 10);
  await ui.titleCard('CHAOS: Gaia', 'Etérea, capital do reino de Gaia · Ano 4550 · Véspera da primavera');
  setScene(createStage('teste')); // fundo neutro enquanto a narração acontece
  await ui.fade(false, 600);
  await ui.run([
    { t: 'Gaia, a nação do Oeste. Há quase três milênios, a dinastia Teonis governa o reino a partir de quatro tronos: Aeris, Hidrus, Floris e Litus.' },
    { t: 'Todo ano, no início da primavera, os jovens nobres que completaram doze anos passam pelo Teste de Potencial e pela Cerimônia de Escolha, quando podem firmar contrato com uma criatura divina.' },
    { t: 'O teste revela até que ranque de criatura cada um pode alcançar: comum, rara, mítica ou lendária. Os Teonis sempre alcançam o lendário. Os Glyphons, servos da família real, quase nunca passam do comum.' },
    { t: 'Mas uma criatura não é capturada. Ela escolhe também. E o contrato só existe se os dois se quiserem.' },
    { t: 'Zennycky Glyphon, servo real do castelo de Etérea, completa doze anos nesta primavera.' },
  ]);
  state.capitulo = 'vespera';
  save();
  await ui.fade(true, 400);
  goHub();
  await ui.fade(false, 600);
}

export async function continueGame() {
  ui.setHud(false);
  await ui.fade(true, 10);
  if (['cerimonia', 'escandalo'].includes(state.capitulo)) state.capitulo = 'noite';
  if (state.capitulo === 'duelo') state.capitulo = 'escandalo_fim';
  goHub();
  await ui.fade(false, 500);
}

// ───────────────────────── HUB ─────────────────────────
function goHub() {
  const cap = state.capitulo;
  ui.setHud(true);
  if (cap === 'vespera') return hubVespera();
  if (cap === 'noite') return hubNoite();
  if (cap === 'escandalo_fim' || cap === 'fim_ato1') return hubFimAto();
  return hubVespera();
}

function talkedAll() { return ['klaus', 'erick', 'rory', 'alice'].every(k => state.flags['falou_' + k]); }

function hubVespera() {
  const marks = id => !state.flags['falou_' + id];
  let hub;
  const npcs = [
    { id: 'klaus', pos: [-15, 2], rot: 0.6, marca: marks('klaus'), acao: () => talkKlausVespera().then(refresh) },
    { id: 'erick', pos: [15, 5.5], rot: -0.4, parceiro: 'hidrovante', marca: marks('erick'), acao: () => talkErickVespera().then(refresh) },
    { id: 'rory', pos: [3, 19], rot: Math.PI, parceiro: 'corvelio', marca: marks('rory'), acao: () => talkRoryVespera().then(refresh) },
    { id: 'alice', pos: [4.5, 4.2], rot: 0.3, marca: marks('alice'), acao: () => talkAliceVespera().then(refresh) },
  ];
  const spots = [
    { id: 'sala', nome: '🏛️ Sala de Anúncios', pos: [0, -13.3], marca: true, acao: enterSala },
    { id: 'biblio', nome: '📚 Biblioteca', pos: [-9, -13.6], acao: () => { ui.openCodex(); } },
    { id: 'quarto', nome: '🛏️ Aposentos dos servos', pos: [9, -13.6], acao: () => ui.run([{ t: 'O quartinho de Zenny: pequeno, arrumado e silencioso. Ainda não é hora de dormir.' }, { fx: {}, call: async () => { ui.toast(save() ? 'Jogo salvo.' : 'Não foi possível salvar.'); } }]) },
    { id: 'portao', nome: '🚪 Portão do castelo', pos: [0, 24.5], acao: () => ui.run([{ q: 'zenny', t: 'Hoje não dá para sair. Ainda tenho tarefas, e amanhã é o Teste.' }]) },
  ];
  hub = createHub({ hora: 'dia', npcs, spots, spawn: state.pos && state.capitulo === 'vespera' ? state.pos : [0, 12] });
  setScene(hub);
  function refresh() {
    npcs.forEach(n => hub.setMark(n.id, marks(n.id)));
    ui.setObjective(talkedAll() ? 'Vá à Sala de Anúncios para o Teste de Potencial.' : 'Converse com Klaus, Erick, Rory e Alice. Depois vá à Sala de Anúncios.');
    save();
  }
  refresh();
  if (!state.flags.intro_hub) {
    state.flags.intro_hub = true;
    setTimeout(() => ui.run([
      { t: 'Use WASD ou as setas para andar, ou toque no chão. Aproxime-se de alguém e aperte E (ou o botão) para conversar.' },
      { t: 'O menu ☰, no canto, tem o Códice das criaturas, o Diário de investigação, o Mapa e o Arquivo do Autor.' },
    ]), 700);
  }
}

// ── Conversas da véspera ──
function talkKlausVespera() {
  if (state.flags.falou_klaus) return ui.run([{ q: 'klaus', t: 'Amanhã às dez na Sala de Anúncios. Não vá se atrasar arrumando a cama de alguém, hein.' }]);
  return ui.run([
    { q: 'klaus', t: 'Zenny! Finalmente. Estou escondido aqui desde o café. Se mais uma pessoa me disser que "um herdeiro do trono Aeris deve demonstrar serenidade", eu me jogo na fonte.' },
    { q: 'zenny', t: 'Você está nervoso com o Teste.' },
    { q: 'klaus', t: 'Nervoso? Eu? Todo Teonis tem potencial lendário. O cristal vai brilhar dourado, todo mundo vai aplaudir, e Zefirante vai aparecer porque é o que acontece com os herdeiros de Aeris desde sempre.' },
    { q: 'klaus', t: '…E se ele não me quiser? Ninguém fala disso. Uma criatura pode recusar. Até um príncipe.' },
    {
      q: 'zenny', t: 'O que Zenny responde?', escolha: [
        { t: 'Se recusar, é porque não te conhece como eu conheço.', fx: { valores: { lealdade: 2, gentileza: 1 }, rel: { klaus: 8 } } },
        { t: 'Então descubra o que ele procura num parceiro. Deve haver registros.', fx: { valores: { sabedoria: 2, curiosidade: 1 }, rel: { klaus: 4 } } },
        { t: 'Você vai até ele de cabeça erguida. É assim que se ganha respeito.', fx: { valores: { coragem: 2, ambicao: 1 }, rel: { klaus: 5 } } },
      ],
    },
    { q: 'klaus', t: 'Hm. É por isso que você é o meu Glyphon e não outro. "Um Glyphon para um Teonis", não é o que dizem?' },
    { q: 'klaus', t: 'E você? Também faz doze anos. Também vai passar pelo Teste.' },
    { q: 'zenny', t: 'Glyphons quase sempre tiram potencial comum. Vou ficar feliz com qualquer criatura que me aceite.' },
    { q: 'klaus', t: 'Então somos dois nervosos. Vamos juntos amanhã.' },
    { fx: { flag: 'falou_klaus', pista: { id: 'p_klaus', cat: 'pessoa', titulo: 'Klaus Teonis', texto: 'Herdeiro do trono Aeris. Por tradição, Zefirante responde aos herdeiros de Aeris. Klaus tem medo de ser recusado.' } } },
  ]);
}

function talkErickVespera() {
  if (state.flags.falou_erick) return ui.run([{ q: 'erick', t: 'Hidrovante já está com saudade de você. Brincadeira. Ela só quer o seu lanche.' }]);
  return ui.run([
    { q: 'erick', t: 'Zenny! Vem cá!' },
    { t: 'Antes que Zenny pudesse reagir, Erick o envolveu num abraço que tirou todo o ar dos seus pulmões. Hidrovante borrifou água nos dois, satisfeita.' },
    { q: 'erick', t: 'Amanhã é o seu dia! Eu lembro do meu Teste. Achei que ia desmaiar quando o cristal acendeu.' },
    { q: 'erick', t: 'Quer uma dica? A cerimônia não é sobre força. Hidrovante me escolheu porque eu fiquei parado esperando, quando todo mundo corria até as criaturas.' },
    {
      q: 'zenny', t: 'O que Zenny pergunta?', escolha: [
        { t: 'Como é sentir o vínculo de um contrato?', fx: { valores: { curiosidade: 2, gentileza: 1 }, rel: { erick: 5 } }, ir: [{ q: 'erick', t: 'É como ter alguém sempre do seu lado, mesmo quando você não fala nada. Às vezes eu sei o que ela sente antes dela mesma.' }] },
        { t: 'Quem decide qual criatura vai para quem?', fx: { valores: { sabedoria: 2, ambicao: 1 }, rel: { erick: 3 } }, ir: [{ q: 'erick', t: 'Na teoria, ninguém. As criaturas vêm, os aspirantes tentam. Na prática… a tradição decide muita coisa. Ninguém gosta de ver um Glyphon tentando uma criatura "de cima".' }] },
        { t: 'Me ensina a lutar com uma criatura?', fx: { valores: { coragem: 2, lealdade: 1 }, rel: { erick: 6 } }, ir: [{ q: 'erick', t: 'Depois que você tiver a sua, eu te ensino tudo. Prometo.' }] },
      ],
    },
    { fx: { flag: 'falou_erick', ver: 'hidrovante', pista: { id: 'p_erick', cat: 'pessoa', titulo: 'Erick Teonis', texto: 'Herdeiro do trono Hidrus, 14 anos. Parceiro: Hidrovante (lendária). Diz que a tradição pesa contra Glyphons que tentam criaturas de ranque alto.' } } },
  ]);
}

function talkRoryVespera() {
  if (state.flags.falou_rory) return ui.run([{ q: 'rory', t: 'Ainda aqui? Vai polir alguma coisa.' }]);
  return ui.run([
    { q: 'rory', t: 'Olha só. O servo favorito do castelo. Veio pedir conselhos para amanhã?' },
    { q: 'c:corvelio', t: 'Crá.' },
    { q: 'rory', t: 'Vou te poupar o trabalho: Glyphons tiram comum. Eu tirei raro, e isso já foi um milagre. Corvélio é o melhor que um de nós pode sonhar.' },
    {
      q: 'zenny', t: 'Como Zenny responde?', escolha: [
        { t: 'Corvélio é incrível. Você deve ter se esforçado muito.', fx: { valores: { gentileza: 2, sabedoria: 1 }, rel: { rory: 6 } }, ir: [{ q: 'rory', t: '…É claro que me esforcei. Não pense que um elogio vai te ajudar amanhã.' }] },
        { t: 'Talvez o "melhor que um de nós pode sonhar" seja só o que nos disseram.', fx: { valores: { curiosidade: 2, coragem: 1 }, rel: { rory: -6 } }, ir: [{ q: 'rory', t: 'Cuidado com essas ideias, Zennycky. Gente que esquece o seu lugar costuma ser lembrada dele.' }] },
        { t: 'Eu vou tirar o que tiver que tirar. Não é da sua conta.', fx: { valores: { ambicao: 2, coragem: 1 }, rel: { rory: -3 } }, ir: [{ q: 'rory', t: 'Ha! Veremos.' }] },
      ],
    },
    { fx: { flag: 'falou_rory', ver: 'corvelio', pista: { id: 'p_rory', cat: 'pessoa', titulo: 'Rory Glyphon', texto: 'Glyphon de Erick, 14 anos. Potencial raro, algo incomum entre os Glyphons. Parceiro: Corvélio. Orgulhoso, e parece incomodado com Zenny.' } } },
  ]);
}

function talkAliceVespera() {
  if (state.flags.falou_alice) return ui.run([{ q: 'alice', t: 'Boa sorte amanhã, Zenny. De verdade.' }]);
  return ui.run([
    { q: 'alice', t: 'Zenny, você viu as mariposas de luz ontem à noite? As Lumíneas. Elas sempre aparecem nos jardins na véspera da cerimônia.' },
    { q: 'alice', t: 'A minha avó dizia que as criaturas sentem quem vai passar pelo Teste. Que algumas vêm de muito longe só para olhar.' },
    {
      q: 'zenny', t: 'O que Zenny diz?', escolha: [
        { t: 'Você acredita nisso?', fx: { valores: { curiosidade: 1, sabedoria: 1 }, rel: { alice: 4 } }, ir: [{ q: 'alice', t: 'Acredito que ninguém sabe de onde as criaturas vêm. E isso já diz muita coisa.' }] },
        { t: 'Então hoje à noite eu vou deixar a janela aberta.', fx: { valores: { gentileza: 2 }, rel: { alice: 6 } }, ir: [{ q: 'alice', t: 'Ha! Vai pegar um resfriado antes da cerimônia.' }] },
        { t: 'Preciso terminar as tarefas da ala leste antes do jantar.', fx: { valores: { lealdade: 2 }, rel: { alice: 2 } }, ir: [{ q: 'alice', t: 'Sempre trabalhando. O castelo ia desmoronar sem você.' }] },
      ],
    },
    { fx: { flag: 'falou_alice', ver: 'luminea', pista: { id: 'p_alice', cat: 'pessoa', titulo: 'Alice Glyphon', texto: 'Glyphon da corte. Contou a crença de que algumas criaturas vêm de muito longe para observar os aspirantes.' } } },
  ]);
}

// ───────────────────────── TESTE DE POTENCIAL ─────────────────────────
async function enterSala() {
  if (!state.flags.falou_klaus) return ui.run([{ q: 'zenny', t: 'Combinei de ir com o Klaus. Melhor encontrar ele primeiro. Acho que está no jardim.' }]);
  if (!talkedAll()) {
    let go = false;
    await ui.run([{ t: 'Ainda há gente com quem Zenny não conversou. Ir para o Teste agora?', escolha: [{ t: 'Ir para o Teste', ir: [{ call: async () => { go = true; } }] }, { t: 'Ainda não' }] }]);
    if (!go) return;
  }
  await ui.fade(true, 500);
  ui.setHud(false);
  state.capitulo = 'teste';
  const st = createStage('teste', {
    publico: [
      { id: 'mestre', pos: [0, -8.2], rot: 0 },
      { id: 'arauto', pos: [-3.2, -7.5], rot: 0.4 },
      { id: 'klaus', pos: [-1.2, -2.8], rot: Math.PI },
      { id: 'zenny', pos: [1.2, -2.8], rot: Math.PI },
      { id: 'erick', pos: [-5.5, 0.5], rot: 2.6, parceiro: 'hidrovante' },
      { id: 'rory', pos: [5.5, 0.5], rot: -2.6, parceiro: 'corvelio' },
      { id: 'alice', pos: [4, 2.5], rot: -2.8 },
    ],
  });
  setScene(st);
  st.shot([0, 4.2, 6], [0, 1.6, -5]);
  await ui.titleCard('Teste de Potencial', 'Sala de Anúncios do castelo de Etérea');
  await ui.fade(false, 500);
  await ui.run([
    { call: async () => st.focus('arauto', 3.5) },
    { q: 'arauto', t: 'Por ordem de suas majestades, os reis de Gaia, abre-se o Teste de Potencial da primavera do ano de 4550.' },
    { call: async () => st.focus('mestre', 3.5) },
    { q: 'mestre', t: 'Antes do cristal, as perguntas. O cristal mede o que vocês podem alcançar. As perguntas mostram quem vocês são. As criaturas se importam mais com a segunda coisa.' },
    { q: 'mestre', t: 'Zennycky Glyphon. Responda com sinceridade.' },
    { call: async () => st.focus('zenny', 3) },
    {
      q: 'mestre', t: 'Uma tempestade se aproxima de uma vila. Você tem um único dia. O que faz?', escolha: [
        { t: 'Estudo o céu e os ventos para entender de onde ela vem.', fx: { valores: { sabedoria: 2, curiosidade: 1 } } },
        { t: 'Ajudo as famílias mais frágeis a se abrigarem.', fx: { valores: { gentileza: 2, lealdade: 1 } } },
        { t: 'Lidero os moradores para reforçar as casas.', fx: { valores: { coragem: 2, ambicao: 1 } } },
      ],
    },
    {
      q: 'mestre', t: 'Você encontra um livro trancado na biblioteca, com o selo real. O que faz?', escolha: [
        { t: 'Procuro um jeito de abrir. Livros existem para ser lidos.', fx: { valores: { curiosidade: 2, coragem: 1 } } },
        { t: 'Entrego a quem tem a chave. Não é meu.', fx: { valores: { lealdade: 2, sabedoria: 1 } } },
        { t: 'Guardo comigo até descobrir por que foi trancado.', fx: { valores: { ambicao: 2, sabedoria: 1 } } },
      ],
    },
    {
      q: 'mestre', t: 'Última. O que você mais teme perder?', escolha: [
        { t: 'As pessoas que eu amo.', fx: { valores: { lealdade: 2, gentileza: 1 } } },
        { t: 'A chance de saber a verdade.', fx: { valores: { curiosidade: 1, sabedoria: 2 } } },
        { t: 'O meu próprio caminho.', fx: { valores: { ambicao: 2, coragem: 1 } } },
      ],
    },
    { q: 'mestre', t: 'Obrigado. Agora, o cristal. Príncipe Klaus Teonis, do trono Aeris, primeiro.' },
    { call: async () => { st.moveTo('klaus', -0.6, -4.8); await sleep(900); st.shot([2.5, 3.2, -1], [0, 2.2, -6]); await sleep(700); st.crystalColor(RANKS[3].cor); await sleep(1800); } },
    { t: 'O cristal se acende num dourado intenso. Aplausos educados enchem o salão. Ninguém está surpreso.' },
    { q: 'mestre', t: 'Potencial lendário. Como sempre foi com os Teonis.' },
    { call: async () => { st.crystalReset(); st.moveTo('klaus', -1.2, -2.8); await sleep(800); } },
    { q: 'mestre', t: 'Zennycky Glyphon.' },
    { call: async () => { st.moveTo('zenny', 0.6, -4.8); st.focus('zenny', 3); await sleep(1100); st.shot([2.5, 3.2, -1], [0, 2.2, -6]); await sleep(700); } },
    { t: 'Zenny encosta a mão no cristal. Por um instante, nada acontece.' },
    { call: async () => { st.crystalColor('#9aa5b1'); await sleep(900); st.crystalColor('#4fa3e0'); await sleep(900); st.crystalColor('#b06be0'); await sleep(900); st.crystalColor(RANKS[3].cor); await sleep(1600); } },
    { t: 'Cinza. Azul. Violeta. E então, um dourado tão forte quanto o do príncipe.' },
    { t: 'O salão fica em silêncio absoluto.' },
    { call: async () => st.focus('rory', 3.5) },
    { q: 'rory', t: 'Isso… isso é impossível. O cristal está com defeito.' },
    { call: async () => st.focus('mestre', 3.2) },
    { q: 'mestre', t: 'O cristal não tem defeito há trezentos anos, jovem Glyphon. Potencial… lendário.' },
    { call: async () => st.focus('zenny', 2.6) },
    {
      q: 'zenny', t: 'Todos olham para Zenny. O que ele faz?', escolha: [
        { t: 'Olhar para Klaus, buscando apoio.', fx: { valores: { lealdade: 2 }, rel: { klaus: 4 } }, ir: [{ call: async () => st.focus('klaus', 3) }, { q: 'klaus', t: '…Zenny. Isso é… incrível. Eu acho. Não sei o que é.' }] },
        { t: 'Perguntar ao Mestre o que isso significa.', fx: { valores: { curiosidade: 2, sabedoria: 1 } }, ir: [{ q: 'mestre', t: 'Significa que você pode tentar. Não que vai conseguir. E significa que muitas pessoas vão querer saber por quê.' }] },
        { t: 'Abaixar a cabeça e voltar ao seu lugar em silêncio.', fx: { valores: { sabedoria: 1, gentileza: 1 }, reputacao: 3 }, ir: [{ t: 'Os cochichos começam antes mesmo de Zenny chegar ao lugar.' }] },
      ],
    },
    { call: async () => st.focus('arauto', 3.5) },
    { q: 'arauto', t: 'O resultado será… registrado. A Cerimônia de Escolha acontecerá amanhã, ao amanhecer, no Jardim da Primavera.' },
    {
      fx: {
        pista: { id: 'm_potencial', cat: 'misterio', titulo: 'Um Glyphon com potencial lendário', texto: 'O cristal mostrou potencial lendário para Zenny, algo nunca visto num Glyphon. O Mestre disse que o cristal não falha há 300 anos. Por que Zenny?' },
      },
    },
    { fx: { pista: { id: 'l_sala', cat: 'lugar', titulo: 'Sala de Anúncios', texto: 'Onde o arauto real faz os anúncios da casa real. Lá fica o cristal do Teste de Potencial.' } } },
  ]);
  await ui.fade(true, 600);
  state.capitulo = 'noite';
  state.pos = null;
  save();
  goHub();
  await ui.fade(false, 600);
}

// ───────────────────────── NOITE ─────────────────────────
function hubNoite() {
  let hub;
  const npcs = [
    { id: 'klaus', pos: [-12, -3], rot: 0.4, marca: !state.flags.noite_klaus, acao: () => talkKlausNoite().then(refresh) },
    { id: 'rory', pos: [-3.6, 5.5], rot: 2.5, parceiro: 'corvelio', marca: !state.flags.noite_rory, acao: () => talkRoryNoite().then(refresh) },
    { id: 'erick', pos: [14, 3], rot: -0.6, parceiro: 'hidrovante', acao: () => ui.run([{ q: 'erick', t: 'Não liga para o que estão dizendo. Amanhã, faça o que achar certo. Eu estarei lá.' }, { fx: { rel: { erick: 1 } } }]) },
    { id: 'alice', pos: [6, 11], rot: -0.4, acao: () => ui.run([{ q: 'alice', t: 'Olha, Zenny… as Lumíneas não vieram hoje. Os jardins estão quietos demais.' }, { fx: { pista: { id: 'm_jardins', cat: 'misterio', titulo: 'Jardins silenciosos', texto: 'Na noite antes da cerimônia, as Lumíneas não apareceram nos jardins, ao contrário do que sempre acontece.' } } }]) },
  ];
  const spots = [
    { id: 'quarto', nome: '🛏️ Dormir (ir para a Cerimônia)', pos: [9, -13.6], marca: true, acao: goSleep },
    { id: 'biblio', nome: '📚 Biblioteca', pos: [-9, -13.6], acao: biblioNoite },
    { id: 'portao', nome: '🚪 Portão do castelo', pos: [0, 24.5], acao: () => ui.run([{ t: 'Os guardas da noite estão no portão. Melhor não chamar ainda mais atenção.' }]) },
  ];
  hub = createHub({ hora: 'noite', npcs, spots, spawn: [2, 7] });
  setScene(hub);
  function refresh() {
    hub.setMark('klaus', !state.flags.noite_klaus);
    hub.setMark('rory', !state.flags.noite_rory);
    ui.setObjective(state.flags.noite_klaus ? 'Durma nos aposentos dos servos. A cerimônia é ao amanhecer.' : 'O castelo todo comenta o resultado. Procure Klaus.');
    save();
  }
  refresh();
}

function biblioNoite() {
  if (state.flags.biblio_noite) return ui.openCodex();
  return ui.run([
    { t: 'A biblioteca está vazia. Zenny procura qualquer registro de um Glyphon com potencial acima do comum.' },
    { t: 'Encontra listas de cerimônias antigas. Muitos Glyphons comuns, alguns raros, um único mítico, há mais de um século. Nenhum lendário.' },
    { t: 'Num canto, um registro chama a atenção: uma criatura lendária que "não responde a cerimônias há séculos". O nome foi raspado da página.' },
    { fx: { flag: 'biblio_noite', pista: { id: 'm_raspado', cat: 'misterio', titulo: 'O nome raspado', texto: 'Um registro antigo na biblioteca fala de uma criatura lendária que não aparece em cerimônias há séculos. O nome foi raspado da página. Quem raspou? Por quê?' } } },
  ]);
}

function talkKlausNoite() {
  if (state.flags.noite_klaus) return ui.run([{ q: 'klaus', t: 'Vai dormir, Zenny. Amanhã a gente enfrenta isso juntos.' }]);
  return ui.run([
    { q: 'klaus', t: 'Aí está você. Meu pai passou a tarde inteira perguntando de você. Os outros reis também. Até o arauto veio "conversar".' },
    { q: 'klaus', t: 'Zenny… você vai tentar uma lendária amanhã?' },
    {
      q: 'zenny', t: 'O que Zenny responde?', escolha: [
        { t: 'Não sei. Só quero uma criatura que me queira de verdade.', fx: { valores: { gentileza: 2, sabedoria: 1 }, rel: { klaus: 5 } }, ir: [{ q: 'klaus', t: 'É a resposta mais Zenny possível. Ninguém pode reclamar disso.' }] },
        { t: 'Se eu tenho o direito, por que não?', fx: { valores: { ambicao: 2, coragem: 1 }, rel: { klaus: -2 } }, ir: [{ q: 'klaus', t: '…É. Por que não. Só… vai ser estranho. Vão comparar a gente.' }] },
        { t: 'Não vou fazer nada que te deixe numa posição ruim.', fx: { valores: { lealdade: 3 }, rel: { klaus: 7 } }, ir: [{ q: 'klaus', t: 'Ei. Você não precisa se diminuir por mim. Nunca. Entendeu?' }] },
      ],
    },
    { q: 'klaus', t: 'Seja qual for, eu estou do seu lado. Mesmo que o Zefirante resolva morder você.' },
    { fx: { flag: 'noite_klaus' } },
  ]);
}

function talkRoryNoite() {
  if (state.flags.noite_rory) return ui.run([{ q: 'rory', t: 'Some daqui.' }]);
  return ui.run([
    { q: 'rory', t: 'Lendário. Você. Eu treinei a vida inteira para tirar um raro e todos disseram que foi um milagre.' },
    { q: 'rory', t: 'Você limpa o chão dos Teonis e o cristal acende dourado. Me diz, Zennycky, de quem você é filho de verdade?' },
    {
      q: 'zenny', t: 'Como Zenny reage?', escolha: [
        { t: 'Eu não sei por que aconteceu. Também quero entender.', fx: { valores: { curiosidade: 1, gentileza: 1 }, rel: { rory: 3 } }, ir: [{ q: 'rory', t: '…Então descubra. Porque, se for trapaça, eu vou descobrir antes.' }] },
        { t: 'Não fale da minha família.', fx: { valores: { coragem: 2 }, rel: { rory: -5 } }, ir: [{ q: 'rory', t: 'Ou o quê? Vai mandar a sua lendária imaginária me morder?' }] },
        { t: 'Ir embora sem responder.', fx: { valores: { sabedoria: 2 }, rel: { rory: -2 } }, ir: [{ q: 'rory', t: 'Isso, foge! Amanhã todo mundo vai ver o que você é.' }] },
      ],
    },
    { fx: { flag: 'noite_rory', pista: { id: 'm_filho', cat: 'misterio', titulo: '"De quem você é filho?"', texto: 'Rory insinuou que o potencial de Zenny vem de alguma origem escondida da sua família.' } } },
  ]);
}

async function goSleep() {
  if (!state.flags.noite_klaus) return ui.run([{ q: 'zenny', t: 'Não vou conseguir dormir sem falar com o Klaus antes.' }]);
  let go = false;
  await ui.run([{ t: 'Dormir e seguir para a Cerimônia de Escolha?', escolha: [{ t: 'Dormir', ir: [{ call: async () => { go = true; } }] }, { t: 'Ainda não' }] }]);
  if (go) await ceremony();
}

// ───────────────────────── CERIMÔNIA ─────────────────────────
const POOL = ['musgalho', 'brasinho', 'brisote', 'gotelo', 'lontrina', 'luminea', 'brumacervo', 'escamorra', 'zefirante', 'umbrelis'];

async function ceremony() {
  await ui.fade(true, 700);
  ui.setHud(false);
  state.capitulo = 'cerimonia';
  save();
  const st = createStage('cerimonia', {
    criaturas: POOL,
    publico: [
      { id: 'mestre', pos: [0, -0.5], rot: 0 },
      { id: 'klaus', pos: [-1.4, 3.2], rot: Math.PI },
      { id: 'zenny', pos: [1.4, 3.2], rot: Math.PI },
      { id: 'erick', pos: [-6, 8], rot: 2.6, parceiro: 'hidrovante' },
      { id: 'rory', pos: [6, 8.5], rot: -2.6, parceiro: 'corvelio' },
      { id: 'benjamin', pos: [3.5, 9.5], rot: -2.9, parceiro: 'solarion' },
      { id: 'alice', pos: [-3.5, 9.5], rot: 2.9 },
      { id: 'arauto', pos: [-8.5, 5], rot: 2.2 },
    ],
  });
  setScene(st);
  st.hide('umbrelis');
  POOL.forEach(id => applyEffects({ ver: id === 'umbrelis' ? [] : id }));
  await ui.titleCard('A Cerimônia de Escolha', 'Jardim da Primavera · Primeiro dia da primavera de 4550');
  await ui.fade(false, 700);
  await ui.run([
    { t: 'O sol nasce sobre o Jardim da Primavera. Pétalas caem das árvores enquanto as criaturas divinas ocupam os pedestais, uma a uma, vindas ninguém sabe de onde.' },
    { call: async () => st.focus('benjamin', 3.5) },
    { q: 'benjamin', t: 'Você deve ser o Zenny. Benjamin Sólen, de Delphin. Viemos assistir. Solárion insistiu.' },
    { q: 'benjamin', t: 'Eu sonhei com esta manhã, sabia? Sonhei com asas escuras sobre um jardim florido. Não sei o que significa. Quase nunca sei.' },
    { fx: { pista: { id: 'p_benjamin', cat: 'pessoa', titulo: 'Benjamin Sólen', texto: 'De Delphin, 13 anos, linhagem de Apolo. Parceiro: Solárion (mítica). Disse ter sonhado com "asas escuras sobre um jardim florido".' }, ver: 'solarion' } },
    { call: async () => st.focus('mestre', 3.5) },
    { q: 'mestre', t: 'Aspirantes. Lembrem-se: vocês não escolhem sozinhos. Aproximem-se, e a criatura decidirá se aceita. Quem for recusado pode tentar outra.' },
    { q: 'mestre', t: 'Príncipe Klaus Teonis, do trono Aeris.' },
    { call: async () => { st.moveTo('klaus', -2.2, -1.5); st.focus('zefirante', 5); await sleep(1500); } },
    { t: 'Klaus caminha até Zefirante. O cervo celeste o encara por um longo momento…' },
    { call: async () => { st.setState('zefirante', 'aceita'); st.burst('zefirante', '#ffd84a'); await sleep(1300); st.setState('zefirante', 'idle'); } },
    { t: '…e abaixa os chifres em forma de asas. O contrato está feito. O jardim explode em aplausos.' },
    { call: async () => st.focus('klaus', 3) },
    {
      se: s => s.rel.klaus >= 55,
      entao: [{ q: 'klaus', t: 'Zenny! Ele me quis! Ele me quis de verdade!' }],
      senao: [{ q: 'klaus', t: 'Ele me aceitou. …Sua vez, Zenny.' }],
    },
    { call: async () => { st.hide('zefirante'); st.addPartner('klaus', 'zefirante'); } },
    { fx: { pista: { id: 'c_zef', cat: 'criatura', titulo: 'Zefirante aceita Klaus', texto: 'Como manda a tradição, Zefirante firmou contrato com o herdeiro do trono Aeris.' } } },
    { q: 'mestre', t: 'Zennycky Glyphon. Potencial… lendário.' },
    { call: async () => { st.moveTo('zenny', 1.2, 0.8); st.focus('zenny', 3.2); await sleep(1100); } },
    { t: 'Quando Zenny dá o primeiro passo, uma sombra atravessa o jardim. As pétalas param no ar por um instante.' },
    { call: async () => { st.show('umbrelis'); st.focus('umbrelis', 5); st.burst('umbrelis', '#e05cc8'); applyEffects({ ver: 'umbrelis' }); await sleep(1600); } },
    { t: 'No pedestal vazio, uma criatura que ninguém ali jamais tinha visto: um lince coroado, com asas de mariposa e constelações acesas na pelagem.' },
    { call: async () => st.focus('mestre', 3.2) },
    { q: 'mestre', t: 'Umbrelis… Isso não estava previsto. Não aparecia numa cerimônia desde… desde antes dos registros que eu conheço.' },
    { fx: { pista: { id: 'm_umbrelis', cat: 'misterio', titulo: 'O retorno de Umbrelis', texto: 'Uma criatura lendária que ninguém via em cerimônias há séculos surgiu quando Zenny deu o primeiro passo. Seria a criatura do nome raspado na biblioteca?' } } },
    { call: async () => st.wide() },
  ]);
  await chooseCreature(st);
  await scandal(st);
}

function chanceLabel(p) {
  if (p >= 0.8) return ['Muito alta', '#3fbf6f'];
  if (p >= 0.6) return ['Alta', '#8fcf3f'];
  if (p >= 0.4) return ['Média', '#e0b52b'];
  if (p >= 0.15) return ['Baixa', '#e07a3d'];
  return ['Quase impossível', '#e04a4a'];
}

async function chooseCreature(st) {
  const pot = CHARACTERS.zenny.potencial;
  while (!state.parceiro) {
    const disponiveis = POOL.filter(id => id !== 'zefirante' && !state.tentativas.includes(id));
    if (!disponiveis.length) {
      // ninguém sobrou: Umbrelis volta
      await ui.run([{ t: 'Todas as criaturas se afastaram. Zenny fica sozinho no centro do jardim… até que Umbrelis desce do pedestal e caminha até ele, devagar.' }]);
      await contractSuccess(st, 'umbrelis');
      return;
    }
    const pick = await pickPanel(st, disponiveis, pot);
    const c = CREATURES[pick];
    const chance = contractChance(pot, c.rank, affinity(state.valores, c));
    await ui.run([
      { call: async () => { st.moveTo('zenny', st.actors[pick].obj.position.x * 0.55, st.actors[pick].obj.position.z * 0.55 + 1.6); st.focus(pick, 4); await sleep(1200); } },
      { t: `Zenny se aproxima de ${c.nome} e estende a mão.` },
    ]);
    const ok = Math.random() < chance;
    if (ok) { await contractSuccess(st, pick); return; }
    st.setState(pick, 'recusa');
    state.tentativas.push(pick);
    applyEffects({ reputacao: -3 });
    await ui.run([
      { t: `${c.nome} observa Zenny… e vira o rosto. Recusou.` },
      { call: async () => st.focus('rory', 3.5) },
      { q: 'rory', t: state.tentativas.length === 1 ? 'Ha! Nem o potencial lendário salva um servo.' : 'Mais uma! Alguém conta quantas faltam?' },
      { call: async () => { st.moveTo('zenny', 1.2, 0.8); st.wide(); } },
      { t: 'Zenny pode tentar outra criatura.' },
    ]);
  }
}

function pickPanel(st, ids, pot) {
  return new Promise(resolve => {
    const wrap = document.createElement('div');
    wrap.className = 'pick';
    wrap.innerHTML = `<p class="muted">Potencial de Zenny: <b style="color:${RANKS[pot].cor}">${RANKS[pot].nome}</b>. Tentar abaixo do potencial é mais fácil. A afinidade depende do que a criatura procura e do que as escolhas de Zenny revelaram.</p>`;
    const grid = document.createElement('div');
    grid.className = 'pick-grid';
    ids.forEach(id => {
      const c = CREATURES[id];
      const af = affinity(state.valores, c);
      const [lab, cor] = chanceLabel(contractChance(pot, c.rank, af));
      const card = document.createElement('div');
      card.className = 'pick-card';
      card.style.borderColor = RANKS[c.rank].cor;
      card.innerHTML = `
        <div class="pc-rank" style="background:${RANKS[c.rank].cor}">${'★'.repeat(RANKS[c.rank].estrelas)} ${RANKS[c.rank].nome}</div>
        <b>${c.nome}</b>
        <small>${c.tipos.map(t => TYPES[t].icone + ' ' + TYPES[t].nome).join(' · ')}</small>
        <small>Procura: ${c.valores.map(v => VALORES[v]).join(', ')}</small>
        <div>Afinidade ${'★'.repeat(Math.round(af * 5))}${'☆'.repeat(5 - Math.round(af * 5))}</div>
        <div class="pc-chance" style="color:${cor}">Chance: ${lab}</div>
        <div class="pc-btns"><button class="btn small ghost ver">Ver</button><button class="btn small tentar">Tentar contrato</button></div>`;
      card.querySelector('.ver').onclick = () => { st.focus(id, 4); };
      card.querySelector('.tentar').onclick = () => { ui.closePanel(); resolve(id); };
      card.onmouseenter = () => st.focus(id, 4.5);
      grid.appendChild(card);
    });
    wrap.appendChild(grid);
    const ficha = document.createElement('button');
    ficha.className = 'btn ghost';
    ficha.textContent = '📖 Abrir o Códice para comparar status';
    ficha.onclick = () => { ui.closePanel(); ui.openCodex(); waitClose().then(() => pickPanel(st, ids, pot).then(resolve)); };
    wrap.appendChild(ficha);
    ui.openPanel('Escolha uma criatura para tentar o contrato', wrap, { wide: true, onClose: () => pickPanel(st, ids, pot).then(resolve) });
  });
}
function waitClose() {
  return new Promise(r => { const iv = setInterval(() => { if (!ui.isPanelOpen()) { clearInterval(iv); r(); } }, 200); });
}

async function contractSuccess(st, id) {
  const c = CREATURES[id];
  state.parceiro = id;
  state.vinculo = 10;
  st.setState(id, 'aceita');
  st.burst(id, RANKS[c.rank].cor);
  await sleep(1300);
  st.setState(id, 'idle');
  st.hide(id);
  st.addPartner('zenny', id);
  st.focus('zenny', 3.2);
  await ui.run([
    { t: `${c.nome} abaixa a cabeça diante de Zenny. Uma luz ${c.rank >= 3 ? 'dourada' : 'suave'} une os dois. O contrato está feito.` },
    { q: `c:${id}`, t: '…' },
    { t: `Zenny sente, pela primeira vez, uma presença que não é a sua: curiosa, atenta, aliviada. ${c.nome} também o queria.` },
    { fx: { pista: { id: 'c_parceiro', cat: 'criatura', titulo: `${c.nome}, parceira de Zenny`, texto: `${c.nome} (${RANKS[c.rank].nome}) aceitou Zenny na Cerimônia de Escolha de 4550.${state.tentativas.length ? ` Antes, ${state.tentativas.length} criatura(s) o recusaram.` : ''}` } } },
  ]);
  save();
}

// ───────────────────────── ESCÂNDALO E DUELO ─────────────────────────
async function scandal(st) {
  state.capitulo = 'escandalo';
  const c = CREATURES[state.parceiro];
  const alto = c.rank >= 2;
  await ui.run([
    { call: async () => st.wide() },
    { se: c.rank === 3, entao: [{ t: 'O aplauso não vem. O que vem é um murmúrio que cresce até virar barulho. Um servo Glyphon com uma lendária. No mesmo dia que o príncipe.' }] },
    { se: c.rank === 2, entao: [{ t: 'Alguns aplaudem. Outros cruzam os braços. Um Glyphon com uma criatura mítica não acontecia há mais de um século.' }] },
    { se: c.rank < 2, entao: [{ t: 'Os aplausos são educados, e um pouco aliviados. A ordem das coisas parece preservada.' }] },
    { call: async () => st.focus('rory', 3.5) },
    {
      se: alto,
      entao: [{ q: 'rory', t: 'Isso é uma afronta! Uma criatura desse ranque com um servo! Vocês vão mesmo deixar?' }],
      senao: [{ q: 'rory', t: 'Potencial lendário… e escolhe isso? Que desperdício. Ou será que você sabia que não aguentaria mais?' }],
    },
    { call: async () => st.focus('arauto', 3.5) },
    { se: alto, entao: [{ q: 'arauto', t: 'O contrato é válido pelas leis da cerimônia. Porém… suas majestades certamente vão querer discutir o assunto.' }] },
    { call: async () => st.focus('erick', 3.5) },
    { q: 'erick', t: 'Chega, Rory. A criatura escolheu. Isso é a única coisa que importa numa cerimônia.' },
    { call: async () => st.focus('rory', 3.5) },
    { q: 'rory', t: 'Então que ele prove. Um duelo, aqui e agora. Eu e Vicente contra ele. Vamos ver se esse contrato vale alguma coisa.' },
    { call: async () => st.focus('zenny', 3) },
    {
      q: 'zenny', t: 'O que Zenny faz?', escolha: [
        { t: 'Aceitar o duelo.', fx: { valores: { coragem: 2 }, reputacao: 4 } },
        { t: '"Não quero brigar com ninguém."', fx: { valores: { gentileza: 2 }, reputacao: -2 }, ir: [{ q: 'rory', t: 'Claro que não quer. Porque sabe que vai perder.' }] },
        { t: 'Olhar para Klaus.', fx: { valores: { lealdade: 2 }, rel: { klaus: 3 } } },
      ],
    },
    { call: async () => st.focus('klaus', 3) },
    { q: 'klaus', t: 'Dois contra um não é duelo, Rory. Eu luto com o Zenny. Zefirante e eu acabamos de nos conhecer. Que melhor jeito de começar?' },
    { call: async () => st.focus('erick', 3.5) },
    { q: 'erick', t: 'Então será um duelo amistoso, dois contra dois, no pátio de treino. Eu sou o juiz. Ninguém se machuca de verdade, entenderam?' },
    { fx: { pista: { id: 'p_vicente', cat: 'pessoa', titulo: 'Vicente Glyphon', texto: 'Glyphon que acompanha Rory. Parceiro: Pedrisco (comum).' }, ver: 'pedrisco' } },
  ]);
  state.capitulo = 'duelo';
  save();
  await ui.fade(true, 600);
  await duel();
}

async function duel() {
  ui.setHud(false);
  const battle = createBattle({
    titulo: 'Duelo no pátio',
    forcaInimiga: 0.7, // primeiro duelo: adversários mais brandos
    aliados: [
      { personagem: 'zenny', criatura: state.parceiro, x: 3, y: 6 },
      { personagem: 'klaus', criatura: 'zefirante', x: 6, y: 6 },
    ],
    inimigos: [
      { personagem: 'rory', criatura: 'corvelio', x: 4, y: 0 },
      { personagem: 'vicente', criatura: 'pedrisco', x: 6, y: 1 },
    ],
    onEnd: res => afterDuel(res),
  });
  setScene(battle);
  await ui.fade(false, 600);
  if (!state.flags.tut_batalha) {
    state.flags.tut_batalha = true;
    await ui.run([
      { q: 'erick', t: 'Regras: cada dupla se move e usa um golpe por turno. Toque na sua dupla, escolha para onde ir e depois o golpe.' },
      { q: 'erick', t: 'Prestem atenção nos tipos! Um golpe forte contra o tipo do adversário causa muito mais dano. Quem render as duas duplas do outro lado vence.' },
    ]);
  }
}

async function afterDuel(res) {
  await ui.fade(true, 600);
  state.flags.duelo = res;
  if (res === 'vitoria') {
    applyEffects({ reputacao: 8, rel: { klaus: 5, rory: -4 } });
    state.vinculo += 15;
  } else {
    applyEffects({ reputacao: -2, rel: { klaus: 3 } });
    state.vinculo += 8;
  }
  state.capitulo = 'fim_ato1';
  state.pos = null;
  save();
  goHub();
  await ui.fade(false, 600);
  await ui.run(res === 'vitoria' ? [
    { q: 'erick', t: 'E a vitória é de Zenny e Klaus! Rory, aperte a mão deles.' },
    { q: 'rory', t: '…Sorte de principiante. Isso não muda o que você é, Zennycky.' },
    { t: `${nomeParceiro()} encosta a cabeça no ombro de Zenny. O vínculo entre os dois ficou mais forte.` },
  ] : [
    { q: 'erick', t: 'Vitória de Rory e Vicente. Mas, sinceramente? Para quem firmou contrato hoje de manhã, vocês foram muito bem.' },
    { q: 'rory', t: 'Viram? Um contrato não transforma um servo em nobre.' },
    { q: 'klaus', t: 'Da próxima vez, Rory. Da próxima vez.' },
    { t: `${nomeParceiro()} não sai do lado de Zenny. Perder juntos também aproxima.` },
  ]);
}

// ───────────────────────── FIM DO ATO 1 ─────────────────────────
function hubFimAto() {
  let hub;
  const npcs = [
    { id: 'klaus', pos: [-4, 8], rot: Math.PI, parceiro: 'zefirante', marca: !state.flags.fim_klaus, acao: () => talkKlausFim().then(refresh) },
    { id: 'mestre', pos: [5, 2.5], rot: -0.6, marca: !state.flags.fim_mestre, acao: () => talkMestreFim().then(refresh) },
    { id: 'erick', pos: [15, 5.5], rot: -0.4, parceiro: 'hidrovante', acao: () => ui.run([{ q: 'erick', t: 'Promessa é promessa: quando quiser treinar, é só vir. Você e ' + nomeParceiro() + ' têm muito o que descobrir.' }]) },
    { id: 'alice', pos: [-14, 2], rot: 0.5, acao: () => ui.run([{ q: 'alice', t: 'As Lumíneas voltaram ontem à noite. Acho que elas só estavam com medo de alguma coisa.' }]) },
    { id: 'rory', pos: [3, 19], rot: Math.PI, parceiro: 'corvelio', acao: () => ui.run([{ q: 'rory', t: 'Não pense que acabou.' }]) },
  ];
  const spots = [
    { id: 'portao', nome: '🚪 Partir para explorar Gaia', pos: [0, 24.5], marca: true, acao: endAct },
    { id: 'biblio', nome: '📚 Biblioteca', pos: [-9, -13.6], acao: () => ui.openCodex() },
    { id: 'quarto', nome: '🛏️ Aposentos dos servos (salvar)', pos: [9, -13.6], acao: () => ui.toast(save() ? 'Jogo salvo.' : 'Não foi possível salvar.') },
  ];
  hub = createHub({ hora: 'dia', npcs, spots, spawn: state.pos || [0, 12] });
  setScene(hub);
  function refresh() {
    hub.setMark('klaus', !state.flags.fim_klaus);
    hub.setMark('mestre', !state.flags.fim_mestre);
    ui.setObjective(state.flags.fim_mestre ? 'Quando estiver pronto, vá ao portão do castelo.' : 'Converse com o Mestre da Cerimônia, perto da fonte.');
    save();
  }
  refresh();
}

function talkKlausFim() {
  return ui.run([
    { q: 'klaus', t: 'O conselho dos quatro tronos vai se reunir por sua causa. Meu pai disse que "não há precedentes". Ele fala assim quando não sabe o que fazer.' },
    { q: 'klaus', t: 'Zefirante não para de olhar para ' + nomeParceiro() + '. Acho que eles também têm coisas para conversar.' },
    { q: 'klaus', t: 'Se você for procurar respostas fora do castelo… eu vou junto. Nem tenta discutir.' },
    { fx: { flag: 'fim_klaus', rel: { klaus: 3 } } },
  ]);
}

function talkMestreFim() {
  return ui.run([
    { q: 'mestre', t: 'Zennycky. Eu devia estar preparando o relatório para os reis. Em vez disso, estou aqui fazendo perguntas a mim mesmo.' },
    { q: 'mestre', t: 'O cristal não mede sangue nem título. Mede o que a pessoa pode sustentar. A tradição é que transformou isso em ranque de família.' },
    { q: 'mestre', t: 'Os registros de Etérea não vão te dar respostas. Alguém cuidou disso, como você deve ter percebido na biblioteca.' },
    {
      se: s => s.flags.biblio_noite,
      entao: [{ q: 'zenny', t: 'O nome raspado…' }, { q: 'mestre', t: 'Exato.' }],
    },
    { q: 'mestre', t: 'As dez cidades de Gaia guardam as suas próprias memórias. Cada grande família tem arquivos, lendas, testemunhas. Se eu quisesse a verdade, começaria por elas.' },
    {
      fx: {
        flag: 'fim_mestre',
        pista: { id: 'm_cidades', cat: 'misterio', titulo: 'As memórias das dez cidades', texto: 'O Mestre sugeriu que as respostas sobre o potencial de Zenny e sobre os registros apagados estão nas dez cidades de Gaia, nos arquivos e lendas das grandes famílias.' },
      },
    },
    { fx: { pista: { id: 'm_tradicao', cat: 'misterio', titulo: 'Quem inventou os ranques por família?', texto: 'Segundo o Mestre, o cristal mede o que a pessoa pode sustentar, não o sangue. A ligação entre ranques e famílias seria só tradição. Desde quando?' } } },
  ]);
}

async function endAct() {
  if (!state.flags.fim_mestre) return ui.run([{ q: 'zenny', t: 'Antes de sair, quero falar com o Mestre da Cerimônia.' }]);
  let go = false;
  await ui.run([{ t: 'Encerrar o Ato 1?', escolha: [{ t: 'Sim, partir', ir: [{ call: async () => { go = true; } }] }, { t: 'Ainda não' }] }]);
  if (!go) return;
  state.flags.ato1_completo = true;
  save();
  await ui.fade(true, 700);
  ui.setHud(false);
  ui.setObjective('');
  await ui.titleCard('Fim do Ato 1', 'A Cerimônia');
  await ui.fade(false, 400);
  await ui.run([
    { t: `Zenny e ${nomeParceiro()} atravessam o portão de Etérea, com Klaus e Zefirante logo atrás.` },
    { t: 'Dez cidades. Dez famílias. Um nome raspado de um livro. E uma pergunta que agora pertence ao reino inteiro: por que um Glyphon?' },
    { t: 'O Ato 2, "As Dez Cidades", será escrito a partir daqui, e as três cidades sem nome esperam pelo autor.' },
  ]);
  ui.openMap();
  await waitClose();
  backToTitle();
}

// Atalhos para testes (ativos só com ?debug na URL).
export const debug = { enterSala, ceremony, duel, goHub, talkKlausVespera, talkErickVespera, talkRoryVespera, talkAliceVespera, talkKlausNoite, talkMestreFim, endAct };
