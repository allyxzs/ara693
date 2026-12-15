// estudo.ts — núcleo do ARA 693 Automações de Estudo.
//
// Revisão espaçada local com SM-2 simplificado e documentado:
//   EF' = EF + (0.1 − (5−q)·(0.08 + (5−q)·0.02)), mínimo 1.3
//   q < 3  → repetições zeram, intervalo = 1 dia (recomeça)
//   q >= 3 → repetições +1; intervalos 1, 6, depois round(intervalo × EF')
//   próxima revisão = data de referência + intervalo (dias)
// q é a nota de 0 (não lembrou) a 5 (lembrou perfeito). EF é
// arredondado a 2 casas. Nada aqui toca rede nem disco.

export class ErroEstudo extends Error {}

export type Material = { titulo: string; link?: string; texto?: string };

export type Cartao = {
  id: string;
  topico: string;
  frente: string;
  verso: string;
  material?: Material;
  repeticoes: number;
  fator_facilidade: number;
  intervalo_dias: number;
  proxima_revisao: string | null;
  ultima_nota?: number;
};

export type Estudo = {
  referencia: string;
  cartoes: Cartao[];
  historico?: { id: string; nota: number }[];
};

export type ItemFila = Cartao & {
  situacao: "vencido" | "hoje" | "novo";
  dias_atraso: number;
};

const RE_DATA = /^\d{4}-\d{2}-\d{2}$/;

export function parseData(s: unknown, campo: string): Date {
  if (typeof s !== "string" || !RE_DATA.test(s)) {
    throw new ErroEstudo(`${campo} precisa ser data YYYY-MM-DD (recebido: ${JSON.stringify(s)})`);
  }
  const d = new Date(`${s}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || formatarData(d) !== s) {
    throw new ErroEstudo(`${campo} não é uma data válida: ${s}`);
  }
  return d;
}

export function formatarData(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function somarDias(data: string, dias: number): string {
  const d = parseData(data, "data");
  d.setUTCDate(d.getUTCDate() + dias);
  return formatarData(d);
}

export function diferencaDias(de: string, ate: string): number {
  const ms = parseData(ate, "data").getTime() - parseData(de, "data").getTime();
  return Math.round(ms / 86400000);
}

function texto(v: unknown, campo: string): string {
  if (typeof v !== "string" || v.trim() === "") {
    throw new ErroEstudo(`${campo} precisa ser texto não vazio`);
  }
  return v;
}

function inteiro(v: unknown, campo: string, min: number): number {
  if (typeof v !== "number" || !Number.isInteger(v) || v < min) {
    throw new ErroEstudo(`${campo} precisa ser inteiro >= ${min} (recebido: ${JSON.stringify(v)})`);
  }
  return v;
}

export function validarNota(v: unknown, campo = "nota"): number {
  return inteiro(v, campo, 0) <= 5
    ? (v as number)
    : (() => { throw new ErroEstudo(`${campo} precisa estar entre 0 e 5 (recebido: ${JSON.stringify(v)})`); })();
}

function validarMaterial(v: unknown, campo: string): Material | undefined {
  if (v === undefined || v === null) return undefined;
  if (typeof v === "string") return { titulo: texto(v, campo) };
  if (typeof v !== "object" || Array.isArray(v)) {
    throw new ErroEstudo(`${campo} precisa ser texto ou objeto {titulo, link?, texto?}`);
  }
  const o = v as Record<string, unknown>;
  const m: Material = { titulo: texto(o.titulo, `${campo}.titulo`) };
  if (o.link !== undefined) m.link = texto(o.link, `${campo}.link`);
  if (o.texto !== undefined) m.texto = texto(o.texto, `${campo}.texto`);
  return m;
}

export function validarEstudo(dados: unknown): Estudo {
  if (typeof dados !== "object" || dados === null || Array.isArray(dados)) {
    throw new ErroEstudo("estudo precisa ser um objeto JSON {referencia, cartoes}");
  }
  const o = dados as Record<string, unknown>;
  const referencia = texto(o.referencia, "referencia");
  parseData(referencia, "referencia");
  if (!Array.isArray(o.cartoes) || o.cartoes.length === 0) {
    throw new ErroEstudo("cartoes precisa ser uma lista com pelo menos 1 cartão");
  }
  const ids = new Set<string>();
  const cartoes: Cartao[] = o.cartoes.map((bruto, i) => {
    const campo = `cartoes[${i}]`;
    if (typeof bruto !== "object" || bruto === null || Array.isArray(bruto)) {
      throw new ErroEstudo(`${campo} precisa ser um objeto`);
    }
    const c = bruto as Record<string, unknown>;
    const id = texto(c.id, `${campo}.id`);
    if (ids.has(id)) throw new ErroEstudo(`id de cartão duplicado: ${id}`);
    ids.add(id);
    const fator = c.fator_facilidade === undefined ? 2.5 : c.fator_facilidade;
    if (typeof fator !== "number" || !Number.isFinite(fator) || fator < 1.3) {
      throw new ErroEstudo(`${campo}.fator_facilidade precisa ser número >= 1.3 (recebido: ${JSON.stringify(fator)})`);
    }
    let proxima: string | null = null;
    if (c.proxima_revisao !== undefined && c.proxima_revisao !== null) {
      proxima = texto(c.proxima_revisao, `${campo}.proxima_revisao`);
      parseData(proxima, `${campo}.proxima_revisao`);
    }
    const cartao: Cartao = {
      id,
      topico: texto(c.topico, `${campo}.topico`),
      frente: texto(c.frente, `${campo}.frente`),
      verso: texto(c.verso, `${campo}.verso`),
      repeticoes: c.repeticoes === undefined ? 0 : inteiro(c.repeticoes, `${campo}.repeticoes`, 0),
      fator_facilidade: Math.round(fator * 100) / 100,
      intervalo_dias: c.intervalo_dias === undefined ? 0 : inteiro(c.intervalo_dias, `${campo}.intervalo_dias`, 0),
      proxima_revisao: proxima,
    };
    const material = validarMaterial(c.material, `${campo}.material`);
    if (material) cartao.material = material;
    if (c.ultima_nota !== undefined) cartao.ultima_nota = validarNota(c.ultima_nota, `${campo}.ultima_nota`);
    return cartao;
  });
  const estudo: Estudo = { referencia, cartoes };
  if (o.historico !== undefined) {
    if (!Array.isArray(o.historico)) throw new ErroEstudo("historico precisa ser uma lista de {id, nota}");
    estudo.historico = o.historico.map((h, i) => {
      if (typeof h !== "object" || h === null) throw new ErroEstudo(`historico[${i}] precisa ser objeto {id, nota}`);
      const hh = h as Record<string, unknown>;
      const id = texto(hh.id, `historico[${i}].id`);
      if (!ids.has(id)) throw new ErroEstudo(`historico[${i}] cita cartão inexistente: ${id}`);
      return { id, nota: validarNota(hh.nota, `historico[${i}].nota`) };
    });
  }
  return estudo;
}

// SM-2 simplificado: devolve um NOVO cartão (não muta o original).
export function aplicarNota(cartao: Cartao, nota: number, referencia: string): Cartao {
  validarNota(nota);
  parseData(referencia, "referencia");
  const q = nota;
  let ef = cartao.fator_facilidade + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  ef = Math.max(1.3, Math.round(ef * 100) / 100);
  let repeticoes: number;
  let intervalo: number;
  if (q < 3) {
    repeticoes = 0;
    intervalo = 1;
  } else {
    repeticoes = cartao.repeticoes + 1;
    if (repeticoes === 1) intervalo = 1;
    else if (repeticoes === 2) intervalo = 6;
    else intervalo = Math.round(Math.max(cartao.intervalo_dias, 6) * ef);
  }
  return {
    ...cartao,
    repeticoes,
    fator_facilidade: ef,
    intervalo_dias: intervalo,
    proxima_revisao: somarDias(referencia, intervalo),
    ultima_nota: q,
  };
}

// notas: mapa id -> nota. Erro se id inexistente ou nota fora de 0–5.
export function aplicarNotas(estudo: Estudo, notas: Record<string, number>): Cartao[] {
  const conhecidos = new Set(estudo.cartoes.map((c) => c.id));
  for (const id of Object.keys(notas)) {
    if (!conhecidos.has(id)) throw new ErroEstudo(`nota para cartão inexistente: ${id}`);
    validarNota(notas[id], `nota de ${id}`);
  }
  return estudo.cartoes.map((c) =>
    notas[c.id] === undefined ? { ...c } : aplicarNota(c, notas[c.id], estudo.referencia),
  );
}

export function parseNotas(textoNotas: string): Record<string, number> {
  const notas: Record<string, number> = {};
  for (const parte of textoNotas.split(",")) {
    const p = parte.trim();
    if (!p) continue;
    const m = /^([^=]+)=([0-5])$/.exec(p);
    if (!m) throw new ErroEstudo(`nota inválida: "${p}" (esperado id=nota, nota de 0 a 5)`);
    if (notas[m[1].trim()] !== undefined) throw new ErroEstudo(`nota repetida para ${m[1].trim()}`);
    notas[m[1].trim()] = Number(m[2]);
  }
  if (Object.keys(notas).length === 0) throw new ErroEstudo("nenhuma nota informada (esperado --notas id=nota,...)");
  return notas;
}

// Dominado (definição do 693): intervalo >= 21 dias OU repetições >= 3.
export function dominado(c: Cartao): boolean {
  return c.intervalo_dias >= 21 || c.repeticoes >= 3;
}

function cmpTexto(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export type Analise = ReturnType<typeof analisar>;

export function analisar(
  estudoBruto: Estudo,
  opcoes: { inicio?: string; minutosPorCartao?: number } = {},
) {
  const estudo = validarEstudo(estudoBruto);
  const ref = estudo.referencia;
  // Histórico de notas, se vier, é aplicado em ordem sobre a referência.
  let cartoes = estudo.cartoes;
  if (estudo.historico && estudo.historico.length > 0) {
    const porId = new Map(cartoes.map((c) => [c.id, c]));
    for (const h of estudo.historico) porId.set(h.id, aplicarNota(porId.get(h.id)!, h.nota, ref));
    cartoes = cartoes.map((c) => porId.get(c.id)!);
  }

  const vencidos: ItemFila[] = [];
  const hoje: ItemFila[] = [];
  const novos: ItemFila[] = [];
  const futuros: Cartao[] = [];
  for (const c of cartoes) {
    if (c.repeticoes === 0) {
      novos.push({ ...c, situacao: "novo", dias_atraso: 0 });
    } else if (c.proxima_revisao === null || c.proxima_revisao < ref) {
      const atraso = c.proxima_revisao === null ? 0 : diferencaDias(c.proxima_revisao, ref);
      vencidos.push({ ...c, situacao: "vencido", dias_atraso: atraso });
    } else if (c.proxima_revisao === ref) {
      hoje.push({ ...c, situacao: "hoje", dias_atraso: 0 });
    } else {
      futuros.push(c);
    }
  }
  // Fila do dia: vencidos+hoje, mais atrasado primeiro (desempate
  // tópico, depois id); novos separados, ao final, por tópico/id.
  const devidos = [...vencidos, ...hoje].sort(
    (a, b) =>
      b.dias_atraso - a.dias_atraso ||
      cmpTexto(a.topico, b.topico) ||
      cmpTexto(a.id, b.id),
  );
  novos.sort((a, b) => cmpTexto(a.topico, b.topico) || cmpTexto(a.id, b.id));
  const fila: ItemFila[] = [...devidos, ...novos];

  // Previsão: dia 0 concentra a carga de hoje (vencidos+hoje+novos);
  // os demais dias contam quem vence exatamente naquela data.
  const previsao14 = Array.from({ length: 14 }, (_, i) => {
    const data = somarDias(ref, i);
    const quantidade =
      i === 0
        ? fila.length
        : cartoes.filter((c) => c.repeticoes > 0 && c.proxima_revisao === data).length;
    return { data, quantidade };
  });

  const topicos = [...new Set(cartoes.map((c) => c.topico))].sort(cmpTexto);
  const materiaisPorTopico = topicos.map((topico) => {
    const doTopico = cartoes.filter((c) => c.topico === topico);
    const vistos = new Set<string>();
    const materiais: Material[] = [];
    for (const c of doTopico) {
      if (!c.material) continue;
      const chave = `${c.material.titulo}|${c.material.link ?? ""}`;
      if (!vistos.has(chave)) { vistos.add(chave); materiais.push(c.material); }
    }
    const dom = doTopico.filter(dominado).length;
    return {
      topico,
      cartoes: doTopico.length,
      materiais,
      dominados: dom,
      pct_dominado: Math.round((dom / doTopico.length) * 1000) / 10,
      na_fila: fila.filter((f) => f.topico === topico).length,
    };
  });

  const totalDominados = cartoes.filter(dominado).length;
  const comNota = cartoes.filter((c) => c.ultima_nota !== undefined);
  // Retenção observada (simples e honesta): % das últimas notas >= 3
  // entre os cartões que já têm nota. Sem notas, null.
  const retencao =
    comNota.length === 0
      ? null
      : Math.round((comNota.filter((c) => (c.ultima_nota ?? 0) >= 3).length / comNota.length) * 1000) / 10;

  const progresso = {
    total: cartoes.length,
    vencidos: vencidos.length,
    hoje: hoje.length,
    novos: novos.length,
    futuros: futuros.length,
    dominados: totalDominados,
    pct_dominado: Math.round((totalDominados / cartoes.length) * 1000) / 10,
    fator_facilidade_medio:
      Math.round((cartoes.reduce((s, c) => s + c.fator_facilidade, 0) / cartoes.length) * 100) / 100,
    retencao_observada_pct: retencao,
    cartoes_com_nota: comNota.length,
  };

  const plano = planoSessao(fila.length, opcoes);

  return {
    referencia: ref,
    fila,
    vencidos: devidos.filter((f) => f.situacao === "vencido"),
    hoje: devidos.filter((f) => f.situacao === "hoje"),
    novos,
    futuros: futuros.sort((a, b) => cmpTexto(a.proxima_revisao ?? "", b.proxima_revisao ?? "") || cmpTexto(a.id, b.id)),
    previsao_7_dias: previsao14.slice(0, 7),
    previsao_14_dias: previsao14,
    materiais_por_topico: materiaisPorTopico,
    progresso,
    plano_sessao: plano,
    cartoes,
  };
}

// Blocos de foco de 25 min, pausa de 5 min entre blocos.
export function planoSessao(
  quantidade: number,
  opcoes: { inicio?: string; minutosPorCartao?: number } = {},
) {
  const minutosPorCartao = opcoes.minutosPorCartao ?? 2;
  if (!Number.isFinite(minutosPorCartao) || minutosPorCartao <= 0) {
    throw new ErroEstudo("minutos por cartão precisa ser número > 0");
  }
  const minutosEstudo = Math.ceil(quantidade * minutosPorCartao);
  const blocos = minutosEstudo === 0 ? 0 : Math.ceil(minutosEstudo / 25);
  const pausas = Math.max(0, blocos - 1);
  const duracaoTotal = minutosEstudo + pausas * 5;
  let termino: string | null = null;
  if (opcoes.inicio !== undefined) {
    const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(opcoes.inicio);
    if (!m) throw new ErroEstudo(`hora de início inválida: "${opcoes.inicio}" (esperado HH:MM)`);
    const total = Number(m[1]) * 60 + Number(m[2]) + duracaoTotal;
    const hh = String(Math.floor(total / 60) % 24).padStart(2, "0");
    const mm = String(total % 60).padStart(2, "0");
    termino = total >= 1440 ? `${hh}:${mm} (+1 dia)` : `${hh}:${mm}`;
  }
  // Cartões por bloco, enchendo na ordem da fila.
  const porBloco: number[] = [];
  let restantes = quantidade;
  for (let b = 0; b < blocos; b++) {
    const cabem = Math.max(1, Math.floor(25 / minutosPorCartao));
    const neste = Math.min(restantes, cabem);
    porBloco.push(neste);
    restantes -= neste;
  }
  if (restantes > 0 && porBloco.length > 0) porBloco[porBloco.length - 1] += restantes;
  return {
    cartoes: quantidade,
    minutos_por_cartao: minutosPorCartao,
    minutos_estudo: minutosEstudo,
    bloco_minutos: 25,
    pausa_minutos: 5,
    blocos,
    pausas,
    duracao_total_minutos: duracaoTotal,
    cartoes_por_bloco: porBloco,
    inicio: opcoes.inicio ?? null,
    termino,
  };
}
