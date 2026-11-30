# Folga Fácil

Sistema simples para cadastrar funcionários e organizar as folgas da equipe, com calendário mensal e escala semanal.

## Funcionalidades

- Cadastro de funcionários com nome e setor (Caixa, Salão, Carnes, Estoque e Limpeza)
- Lista de cadastrados em ordem alfabética, com total no topo
- Calendário mensal com a escala de folgas
- Painel do dia, mostrando quem folga naquele dia
- Edição das folgas de qualquer dia, com seleção por caixinha
- Regras automáticas:
  - Domingo é folga fixa para todos
  - Cada pessoa tem uma folga por semana
  - No Caixa, Carnes e Estoque, só uma pessoa de cada setor folga por dia
  - No Salão, no máximo duas pessoas por dia
  - Até quatro pessoas de folga por dia, e isso só pode acontecer em um ou dois dias da semana
- Pessoas cadastradas que ainda não foram encaixadas na escala aparecem como "Fora da escala"

## Escala

A escala começa em **14 de dezembro de 2026**. Antes dessa data, não há folgas.

## Tecnologias

- HTML, CSS e JavaScript
- [Supabase](https://supabase.com) como banco de dados
- GitHub Pages para publicação

## Acesse o site

🔗 **https://apolinariojuliana.github.io/folga-facil/**


1. Na aba **Cadastro**, adicione os funcionários.
2. Na aba **Calendário**, clique em um dia para ver quem folga.
3. Para mudar as folgas de um dia, clique em **Editar folgas deste dia**, marque ou desmarque os nomes e salve.

## Estrutura dos arquivos

- `index.html`: estrutura da página
- `style.css`: aparência
- `script.js`: regras da escala e conexão com o banco

## Configuração do banco

No arquivo `script.js`, as constantes `SUPABASE_URL` e `SUPABASE_KEY` devem ser preenchidas com os dados do projeto no Supabase. A chave usada no site é a pública (publishable). Nunca coloque a chave `service_role` no código.

As tabelas necessárias são:

- `funcionarios` (`id`, `nome`, `setor`)
- `alteracoes` (`data`, `nomes`)

## Autora

Juliana
