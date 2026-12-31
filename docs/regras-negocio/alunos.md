# Alunos (pós-matrícula)

Ficha do aluno, responsáveis, matrícula, pendências, saúde e número da camisa.

**Código:** `src/services/students.js`, `src/constants/studentTasks.js`, `src/helpers/{shirtNumbers,studentImport}.js`, `src/admin/components/students/`

## Regras

- SQL: `supabase/migrations/20261030120000_pos_matricula.sql`. Só cria tabelas e a função `create_student_enrollment`; não altera nada que já existe. Acesso só da equipe (`is_staff()`), nada para o público.
- Matricular um contato (ficha do contato, resultado da experimental ou Retornos) cria a ficha do aluno pela função `create_student_enrollment`, numa transação: aluno, responsáveis, matrícula da temporada e as pendências. O painel mostra 5 (Sogni, comunidade, contrato assinado, taxa de matrícula, uniforme), de `STUDENT_TASKS`; a 1ª mensalidade, paga direto no Sogni, ainda é criada pela função, mas o painel a ignora em tudo, inclusive nos atrasados. Se falhar, a matrícula do contato vale e a página do contato mostra "Criar ficha do aluno".
- Pendências e prazos (dias depois do início): `constants/studentTasks.js`, iguais aos da função no banco. Mudar um exige mudar o outro.
- Responsável é tabela própria, ligada ao aluno por `student_guardians` (irmãos dividem o responsável; o parentesco fica na ligação).
- Uma matrícula por aluno e temporada (`enrollments`); rematrícula = linha nova.
- Saúde em `student_health`. Na ficha só carrega ao clicar em "Mostrar". Ler, editar e apagar só para quem tem `staff_users.can_view_health` (RLS com `can_view_health()`); gravar continua para toda a equipe, porque a matrícula e a importação gravam a saúde junto. O painel pergunta a `my_staff_access()` e, para quem não foi liberado, troca o botão por "Só quem a coordenação liberou vê os dados de saúde." Se a função não existir no banco, o botão aparece e o RLS decide. Liberar alguém: `update staff_users set can_view_health = true` (SQL `20261107120000_saude_coordenacao.sql`).
- Copiar dados: botão no topo da ficha do aluno abre `SogniCopyDialog` ("Copiar dados da ficha") com aluno, responsáveis e matrícula campo a campo (endereço separado em rua, complemento, bairro, cidade e UF), só leitura; um toque na linha copia o valor. Saúde fica de fora. Com a pendência "Cadastrado no Sogni" aberta, o rodapé guarda o código (`sogni_id`, opcional) e dá baixa na pendência.
- Dono de cada dado: o Sogni é a base oficial de cadastro e mensalidade. O CRM guarda o que o Sogni não controla: contrato, taxas, rodadas, uniforme, comunidade. O CPF e os documentos ficam nos dois, porque são passados ao Sogni.
- Importação da planilha (`helpers/studentImport.js`, com testes): lê o CSV no navegador, reconhece as colunas pelo cabeçalho e avisa quem já existe como contato (mesmo telefone e primeiro nome, ou mesmo nome e nascimento) ou já foi importado. Pagamento com "—" vira "Não se aplica"; "Ativo: Não" entra como aluno que saiu.
- Número da camisa (`students.shirt_number`, único na escola toda, inclusive com quem saiu) e goleiro (`students.goalkeeper`). Linha recebe o próximo número depois do maior da linha; goleiro usa 1, 12, 23, 34... (de 11 em 11), e esses números nunca vão para a linha. A regra fica em `helpers/shirtNumbers.js` (com testes). O número aparece na ficha, na lista de alunos, na tabela do evento (com ordem por número) e na lista copiada.
- Visão geral e menu: "Matrículas atrasadas" = alunos ativos com alguma pendência vencida (aba "Atrasadas" em Alunos).
- Na aba Atrasadas, as 5 pendências viram uma grade com uma coluna fixa para cada uma (cabeçalho no computador, nome curto embaixo da caixa no celular; `short` em `STUDENT_TASKS`): vermelha = vencida, cinza = no prazo, verde = feita, traço = não se aplica. Tocar dá baixa (com Desfazer); a feita só desmarca se foi marcada nesta visita. A ordem da aba é fixada ao carregar, e o aluno que ficou em dia continua na lista até recarregar, para nada pular debaixo do dedo.
