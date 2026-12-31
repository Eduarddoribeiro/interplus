# Regras

- Funções puras, com teste ao lado (`arquivo.test.js`). Sem rede e sem React.
- Data em dois tipos, que não se misturam: **dia** ("AAAA-MM-DD", escolhido num campo de data) se compara como texto; **instante** (`timestamptz`, carimbado pelo banco) usa `new Date()`. "Hoje" vem de `toLocalISO()`, nunca de `toISOString()`.
- Regra que também existe no banco muda nos dois lugares; a regra do módulo diz qual é o par.
