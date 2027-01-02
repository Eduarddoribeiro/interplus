# Site público (landing)

O que o site pode e não pode dizer, e como a página inicial funciona.

**Código:** `src/pages/Landing.jsx`, `src/components/public/landing/`, `src/constants/landing.js`, `src/helpers/landing.js`, `src/services/landing.js`

## O que pode ser dito

- Público: pais de crianças e adolescentes de 4 a 17 anos, quase sempre no celular.
- Assuntos: metodologia da rede Escola do Inter, turma da idade, benefícios da matrícula e a família por perto.
- Não pode:
  - citar nomes de professores ou de alunos;
  - mostrar preços (só pelo WhatsApp);
  - inventar números ou depoimentos;
  - prometer carreira ou vaga na base;
  - usar frase de efeito.
- "Matrícula grátis" some sozinha depois de `FREE_ENROLLMENT_UNTIL`. Para prorrogar, mudar a data e o texto em `constants/landing.js`.

## Turmas e locais

- Categorias, horários, modalidade e local vêm do banco, com a mesma regra do formulário de agendamento (`getTrialOptions`): só aparece turma aberta.
- Categoria sem turma aberta mostra "turma completa" e leva à lista de interesse pelo WhatsApp.
- Se o banco não responder, a página continua de pé e manda para o agendamento.
- A idade perguntada é a que o aluno completa no ano corrente.
- O `?origem=` do link acompanha a família até o formulário.

## Fotos

- **Foto de aluno nunca entra no repositório**, que é público. As fotos ficam no bucket público `site` do Supabase Storage, com os nomes usados em `SCENES` (`hero.webp`, `coordenacao.webp`, `amizade.webp`, `confianca.webp`, `equipe.webp`, `aula.webp`, `pos-jogo.webp`, `familia.webp`, `grade.webp`).
- Só entra foto com autorização de imagem que cubra o site. Não alterar rosto, corpo, roupa ou lugar: só corte, cor e desfoque.
- Trocar uma foto exige conferir `size` e `crest` (posição do escudo) em `SCENES`, senão o mergulho erra o escudo.
- Para testar com outra pasta: `VITE_SITE_PHOTOS`. Sem a foto, a cena fica vinho e o texto continua legível.

## Visual

- Um mergulho só: a rolagem entra no escudo de cada foto e sai na cena seguinte. No meio, o tecido da camisa mostra a idade e os benefícios.
- Sem fundo branco, sem bloco vermelho chapado, sem objeto 3D e sem lista com linhas: tudo isso já foi reprovado.
- Quem quer achar algo rápido usa o **Menu**, sempre à vista no topo, e o botão **Agendar**.
- Com "reduzir movimento" ligado no aparelho, não há zoom nem ondulação.
