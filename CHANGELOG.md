# Changelog

## 1.0.0 — 2026-12-15

- Lançamento do ARA 693 Automações de Estudo: revisões e materiais
  entregues na hora certa, em TypeScript (Node 22+, só stdlib, zero
  dependências), 100% local.
- Revisão espaçada SM-2 simplificada e documentada: EF com mínimo
  1.3, nota < 3 zera repetições, intervalos 1/6/round(intervalo × EF).
- Fila do dia (vencidos mais atrasados primeiro, hoje, novos
  separados), previsão de 7/14 dias, materiais agrupados por tópico,
  progresso (dominado = intervalo ≥ 21d ou repetições ≥ 3), retenção
  observada e plano de sessão em blocos de 25 min com pausas de 5.
- CLI com `demo` determinística (referência 2026-12-15, 12 cartões
  fictícios em 4 tópicos), `fila`, `revisar` (sem gravar salvo
  `--saida`), `previsao`, `grafico`, `serve`, `--version` e `--help`.
- Interface-objeto: mochila escolar aberta com cadernos coloridos por
  tópico, bolso frontal, zíper, etiqueta com nome, régua e lápis;
  fichas de revisão que viram ao clicar, com botões de nota 0–5 que
  recalculam pelo SM-2 via API. Servidor só em `127.0.0.1:6930`, com
  API JSON (`/api/health`, `/api/demo`, `POST /api/fila`,
  `POST /api/revisar`).
