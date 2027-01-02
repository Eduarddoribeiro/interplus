import { BRAND } from "./brand";

/*
 * Textos e fotos da página inicial. O que pode ou não ser dito está
 * em docs/regras-negocio/site-publico.md.
 *
 * As fotos têm alunos, então NÃO entram no repositório (que é
 * público): ficam no bucket público "site" do Supabase. Para testar
 * com outra pasta, usar VITE_SITE_PHOTOS.
 */
const PHOTOS_URL =
  import.meta.env.VITE_SITE_PHOTOS ||
  `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/site/`;

export const photoUrl = (name) => `${PHOTOS_URL}${name}.webp`;

export const MIN_AGE = 4;
export const MAX_AGE = 17;
export const INITIAL_AGE = 8;

/*
 * Cenas do mergulho, na ordem. Medidas em fração da foto:
 *   size    largura e altura do arquivo
 *   crest   escudo por onde a câmera entra (x, y, raio)
 *   focusX  ponto que fica no centro na horizontal
 *   steps   quantas telas de rolagem cada passo ocupa
 *   camera  enquadramento de cada passo (x, y, zoom)
 */
export const SCENES = [
  { id: "inicio", photo: "hero", size: [1600, 2400], crest: [0.544, 0.398, 0.028], focusX: 0.53, steps: [0.45], alt: "Aluno da escola correndo e sorrindo, com o uniforme vermelho" },
  { id: "coordenacao", photo: "coordenacao", size: [1024, 1536], crest: [0.366, 0.315, 0.029], focusX: 0.4, steps: [0.4], alt: "Aluno conduzindo a bola" },
  { id: "amizade", photo: "amizade", size: [1024, 1536], crest: [0.53, 0.319, 0.036], focusX: 0.45, steps: [0.4], alt: "Três alunos comemorando um gol abraçados" },
  { id: "confianca", photo: "confianca", size: [1024, 1536], crest: [0.695, 0.506, 0.03], focusX: 0.52, steps: [0.4], alt: "Alunos abraçados em quadra, com o professor ao fundo" },
  { id: "disciplina", photo: "equipe", size: [941, 1672], crest: [0.546, 0.5, 0.014], focusX: 0.52, steps: [0.4], alt: "Turma da escola alinhada no campo" },
  // Tecido da camisa: o 1º passo é a idade, os outros são os benefícios
  { id: "camisa", steps: [1.25, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5] },
  { id: "aula", photo: "aula", size: [1024, 1536], crest: [0.604, 0.474, 0.027], focusX: 0.52, steps: [0.65, 0.65, 0.65, 0.6], camera: [[0.52, 0.47, 1], [0.41, 0.8, 1.95], [0.575, 0.315, 2.15], [0.6, 0.47, 1.3]], alt: "Aluno concentrado, correndo em quadra" },
  { id: "pos-jogo", photo: "pos-jogo", size: [1024, 1536], crest: [0.571, 0.369, 0.024], focusX: 0.5, steps: [0.45], alt: "Aluno sorrindo depois do treino, com o colete no ombro" },
  { id: "familia", photo: "familia", size: [1024, 1536], crest: [0.6435, 0.3675, 0.019], focusX: 0.62, steps: [0.5], alt: "Aluno sorrindo em campo, com a família do outro lado da rede" },
  { id: "agendar", photo: "grade", size: [1086, 1448], crest: [0.5, 0.5, 0.05], focusX: 0.47, steps: [0.5], alt: "Alunos de costas, com a camisa da escola, acompanhando o jogo pela grade" },
];

export const GAINS = [
  { scene: "coordenacao", title: "Coordenação", size: "long", text: "Equilíbrio, consciência corporal e controle da bola, no tempo de cada idade." },
  { scene: "amizade", title: "Amizade", text: "Seu filho ou sua filha convive, respeita o colega e comemora junto." },
  { scene: "confianca", title: "Confiança", text: "O professor acompanha de perto. Dessa relação vêm a segurança e a alegria de aprender." },
  { scene: "disciplina", title: "Disciplina", text: "Regra, perseverança e compromisso com o time fazem parte do treino." },
];

// Matrícula grátis: some sozinha do site depois desta data
export const FREE_ENROLLMENT_UNTIL = "2027-02-28";

// `print` é como o texto sai estampado no tecido, linha a linha
export const ENROLLMENT_BENEFITS = [
  { print: ["Seguro", "atleta"], text: "Proteção para quem treina." },
  { print: ["Turma", "da idade"], text: "Seu filho ou sua filha treina com quem está na mesma fase." },
  { print: ["Portal", "da Família"], text: "Treinos, horários e local no seu celular." },
  { print: ["Carteirinha", "com", "descontos"], text: "Parceiros da escola em saúde, compras e esporte." },
  { print: ["Método", "do Inter"], text: "Adaptado das categorias de base do clube." },
  { print: ["Matrícula", "grátis"], text: "Para quem entra até 28 de fevereiro de 2027.", until: FREE_ENROLLMENT_UNTIL },
];

export const LESSON = [
  { title: "Uma aula de 60 minutos", size: "medium", text: "Começa no pré-jogo: o professor recebe e organiza a turma." },
  { title: "Aquecimento", size: "long", text: "O corpo se prepara, já com a bola no pé." },
  { title: "Concentração", size: "longest", text: "Jogos de posse e decisão. O aluno aprende a olhar antes de passar." },
  { title: "Clássico", text: "Prática dirigida de condução, domínio, passe, finalização, finta e drible." },
];

export const WHATSAPP_MESSAGE = `Olá! Vim pelo site e quero saber mais sobre a ${BRAND.shortName}.`;
