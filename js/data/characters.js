// Personagens nativos de Gaia, 3 anos antes do Capítulo 1 (ano 4550).
// Aparências marcadas como "provisória" quando o livro não descreve.

export const CHARACTERS = {
  zenny: {
    nome: 'Zennycky Glyphon', apelido: 'Zenny', idade: 12,
    familia: 'Glyphon', papel: 'Servo real do castelo de Etérea',
    potencial: 3, parceiro: null,
    descricao: 'Glyphon, servo real e o servo mais eficiente do castelo. Estudante da Academia Gaia.',
    aparencia: { pele: '#f3e2d3', cabelo: '#141418', roupa: '#2f3d66', roupa2: '#d9d4c7', altura: 0.88, cabeloForma: 'liso' },
  },
  klaus: {
    nome: 'Klaus Teonis', apelido: 'Klaus', idade: 12,
    familia: 'Teonis', papel: 'Príncipe-herdeiro do trono Aeris',
    potencial: 3, parceiro: 'zefirante',
    descricao: 'Herdeiro do trono Aeris e melhor amigo de Zenny no castelo.',
    aparencia: { pele: '#f1d6bf', cabelo: '#d9b25a', roupa: '#e9eef8', roupa2: '#6ea8e8', altura: 0.92, cabeloForma: 'bagunçado', provisoria: true },
  },
  erick: {
    nome: 'Erick Teonis', apelido: 'Erick', idade: 14,
    familia: 'Teonis', papel: 'Príncipe-herdeiro do trono Hidrus',
    potencial: 3, parceiro: 'hidrovante',
    descricao: 'Herdeiro do trono Hidrus, filho único. Alto e forte. Dizem que será o próximo Poseidon.',
    aparencia: { pele: '#e8c3a0', cabelo: '#2a3550', roupa: '#1f5fa8', roupa2: '#e8eef6', altura: 1.08, cabeloForma: 'curto', provisoria: true },
  },
  rory: {
    nome: 'Rory Glyphon', apelido: 'Rory', idade: 14,
    familia: 'Glyphon', papel: 'Glyphon de Erick Teonis',
    potencial: 1, parceiro: 'corvelio',
    descricao: 'Uma das grandes promessas da família Glyphon. Orgulhoso e invejoso.',
    aparencia: { pele: '#f0d9c4', cabelo: '#7a3b22', roupa: '#3d2f55', roupa2: '#c9b68a', altura: 1.02, cabeloForma: 'penteado', provisoria: true },
  },
  benjamin: {
    nome: 'Benjamin Sólen', apelido: 'Benjamin', idade: 13,
    familia: 'Sólen', papel: 'Filho dos senhores de Delphin',
    potencial: 2, parceiro: 'solarion',
    descricao: 'Da família Sólen, de Delphin, linhagem de Apolo. Talentoso em Botânica.',
    aparencia: { pele: '#e9c9a4', cabelo: '#f2d27a', roupa: '#f5efe0', roupa2: '#e0a53a', altura: 0.98, cabeloForma: 'cachos', provisoria: true },
  },
  alice: {
    nome: 'Alice Glyphon', apelido: 'Alice', idade: null,
    familia: 'Glyphon', papel: 'Glyphon da corte de Etérea',
    potencial: 1, parceiro: null,
    descricao: 'Glyphon da corte real. Idade e parceiro a definir pelo autor.',
    aparencia: { pele: '#f2dccb', cabelo: '#3b2a24', roupa: '#5a4a7a', roupa2: '#e8e0d0', altura: 1.0, cabeloForma: 'longo', provisoria: true },
  },
  vicente: {
    nome: 'Vicente Glyphon', apelido: 'Vicente', idade: null,
    familia: 'Glyphon', papel: 'Primo de Rory',
    potencial: 0, parceiro: 'pedrisco',
    descricao: 'Glyphon. Costuma andar com Rory. Idade a definir pelo autor.',
    aparencia: { pele: '#efd5bd', cabelo: '#5a3020', roupa: '#4a4a5a', roupa2: '#b8a888', altura: 0.98, cabeloForma: 'curto', provisoria: true },
  },
  arauto: {
    nome: 'Arauto Real', apelido: 'Arauto', idade: null,
    familia: '—', papel: 'Responsável pelos anúncios da casa real',
    potencial: null, parceiro: null,
    descricao: 'Muito alto e magro, pele clara quase cinzenta, barbicha pontuda bem cuidada.',
    aparencia: { pele: '#d8d4d0', cabelo: '#555560', roupa: '#6b1f2f', roupa2: '#e8c86a', altura: 1.25, cabeloForma: 'curto', magro: true },
  },
  mestre: {
    nome: 'Mestre da Cerimônia', apelido: 'Mestre', idade: null,
    familia: '—', papel: 'Conduz o Teste de Potencial e a Cerimônia de Escolha (provisório)',
    potencial: null, parceiro: null,
    descricao: 'Personagem provisório criado para o jogo. O autor pode substituí-lo.',
    aparencia: { pele: '#e3c7a8', cabelo: '#e8e8e8', roupa: '#f2f0e6', roupa2: '#5cc95c', altura: 1.05, cabeloForma: 'longo', provisoria: true },
  },
};
