// Personagens nativos de Gaia, 3 anos antes do Capítulo 1 (ano 4550).
// Aparências marcadas como "provisória" quando o livro não descreve.

export const CHARACTERS = {
  zenny: {
    habilidade: { nome: 'Olhar Atento', desc: 'O próximo golpe ignora resistências e causa +25% de dano.', efeito: 'foco' },
    nome: 'Zennycky Glyphon', apelido: 'Zenny', idade: 12,
    familia: 'Glyphon', papel: 'Servo real do castelo de Etérea',
    potencial: 3, parceiro: null,
    descricao: 'Glyphon, servo real e o servo mais eficiente do castelo. Estudante da Academia Gaia.',
    aparencia: { pele: '#f6e6d8', cabelo: '#1a1824', olhos: '#2a2236', olhosForma: 'fino', rosto: 'fino', roupa: '#2c3760', roupa2: '#d9d4c7', roupaEstilo: 'servo', ombro: 0.9, altura: 0.88, cabeloForma: 'liso' },
  },
  klaus: {
    habilidade: { nome: 'Vento do Herdeiro', desc: 'Todos os aliados ganham +1 de movimento por 2 turnos.', efeito: 'vento' },
    nome: 'Klaus Teonis', apelido: 'Klaus', idade: 12,
    familia: 'Teonis', papel: 'Príncipe-herdeiro do trono Aeris',
    potencial: 3, parceiro: 'zefirante',
    descricao: 'Herdeiro do trono Aeris e melhor amigo de Zenny no castelo.',
    aparencia: { pele: '#f4dcc6', cabelo: '#e2bd5e', olhos: '#3a8ad0', roupa: '#eef1f8', roupa2: '#7ab8ee', roupaEstilo: 'principe', acessorio: ['diadema', 'capa'], gema: '#9fd8ff', altura: 0.92, cabeloForma: 'bagunçado', provisoria: true },
  },
  erick: {
    habilidade: { nome: 'Maré Protetora', desc: 'Recupera 30% dos PV próprios e dos aliados vizinhos.', efeito: 'mare' },
    nome: 'Erick Teonis', apelido: 'Erick', idade: 14,
    familia: 'Teonis', papel: 'Príncipe-herdeiro do trono Hidrus',
    potencial: 3, parceiro: 'hidrovante',
    descricao: 'Herdeiro do trono Hidrus, filho único. Alto e forte. Dizem que será o próximo Poseidon.',
    aparencia: { pele: '#e8c3a0', cabelo: '#24304e', olhos: '#2f6fb0', rosto: 'largo', roupa: '#1f5fa8', roupa2: '#e8eef6', roupaEstilo: 'principe', acessorio: ['capa'], ombro: 1.18, altura: 1.08, cabeloForma: 'curto', provisoria: true },
  },
  rory: {
    habilidade: { nome: 'Orgulho Ferido', desc: 'Ataque +30% por 2 turnos.', efeito: 'orgulho' },
    nome: 'Rory Glyphon', apelido: 'Rory', idade: 14,
    familia: 'Glyphon', papel: 'Glyphon de Erick Teonis',
    potencial: 1, parceiro: 'corvelio',
    descricao: 'Uma das grandes promessas da família Glyphon. Orgulhoso e invejoso.',
    aparencia: { pele: '#f0d9c4', cabelo: '#8a3f22', olhos: '#5a8a3a', olhosForma: 'afiado', roupa: '#3d2f55', roupa2: '#c9b68a', roupaEstilo: 'jaqueta', altura: 1.02, cabeloForma: 'penteado', provisoria: true },
  },
  benjamin: {
    habilidade: { nome: 'Aurora', desc: 'Recupera 25% dos PV de um aliado vizinho.', efeito: 'mare' },
    nome: 'Benjamin Sólen', apelido: 'Benjamin', idade: 13,
    familia: 'Sólen', papel: 'Filho dos senhores de Delphin',
    potencial: 2, parceiro: 'solarion',
    descricao: 'Da família Sólen, de Delphin, linhagem de Apolo. Talentoso em Botânica.',
    aparencia: { pele: '#e9c9a4', cabelo: '#f0cc6a', olhos: '#d08a2a', roupa: '#f5efe0', roupa2: '#e0a53a', roupaEstilo: 'manto', corado: true, altura: 0.98, cabeloForma: 'cachos', provisoria: true },
  },
  alice: {
    nome: 'Alice Glyphon', apelido: 'Alice', idade: null,
    familia: 'Glyphon', papel: 'Glyphon da corte de Etérea',
    potencial: 1, parceiro: null,
    descricao: 'Glyphon da corte real. Idade e parceiro a definir pelo autor.',
    aparencia: { pele: '#f2dccb', cabelo: '#4a2e26', olhos: '#7a4a9a', roupa: '#5a4a7a', roupa2: '#e8e0d0', roupaEstilo: 'vestido', altura: 1.0, cabeloForma: 'longo', provisoria: true },
  },
  vicente: {
    habilidade: { nome: 'Teimosia', desc: 'Defesa e Resistência +50% por 2 turnos.', efeito: 'teimosia' },
    nome: 'Vicente Glyphon', apelido: 'Vicente', idade: null,
    familia: 'Glyphon', papel: 'Primo de Rory',
    potencial: 0, parceiro: 'pedrisco',
    descricao: 'Glyphon. Costuma andar com Rory. Idade a definir pelo autor.',
    aparencia: { pele: '#efd5bd', cabelo: '#5a3020', olhos: '#5a4a3a', roupa: '#4a4a5a', roupa2: '#b8a888', roupaEstilo: 'jaqueta', altura: 0.98, cabeloForma: 'curto', provisoria: true },
  },
  arauto: {
    nome: 'Arauto Real', apelido: 'Arauto', idade: null,
    familia: '—', papel: 'Responsável pelos anúncios da casa real',
    potencial: null, parceiro: null,
    descricao: 'Muito alto e magro, pele clara quase cinzenta, barbicha pontuda bem cuidada.',
    aparencia: { pele: '#dcd8d4', cabelo: '#4a4a56', olhos: '#4a4a5a', olhosForma: 'calmo', rosto: 'fino', barbicha: true, roupa: '#6b1f2f', roupa2: '#e8c86a', roupaEstilo: 'manto', ombro: 0.85, altura: 1.25, cabeloForma: 'penteado', magro: true },
  },
  mestre: {
    nome: 'Mestre da Cerimônia', apelido: 'Mestre', idade: null,
    familia: '—', papel: 'Conduz o Teste de Potencial e a Cerimônia de Escolha (provisório)',
    potencial: null, parceiro: null,
    descricao: 'Personagem provisório criado para o jogo. O autor pode substituí-lo.',
    aparencia: { pele: '#e3c7a8', cabelo: '#ecebf0', olhos: '#4a7a5a', olhosForma: 'calmo', barba: true, rugas: true, roupa: '#f2f0e6', roupa2: '#5cc95c', roupaEstilo: 'manto', altura: 1.05, cabeloForma: 'longo', provisoria: true },
  },
};
