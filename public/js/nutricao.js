/* Cálculo nutricional partilhado entre a API (Node) e o frontend (browser).
   Fonte única: os valores vêm sempre de alimentos.json.
   Item desconhecido NUNCA é ignorado em silêncio: entra em `desconhecidos`
   para quem chama decidir (a API responde 422; a UI mostra o aviso). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CardapioNutricao = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function normalizar(texto) {
    return String(texto == null ? '' : texto)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/\s+/g, ' ');
  }

  function indice(alimentos) {
    const mapa = new Map();
    for (const nome of Object.keys(alimentos || {})) {
      mapa.set(normalizar(nome), { nome, ...alimentos[nome] });
    }
    return mapa;
  }

  /* menu: string "arroz, feijão, frango" ou array de nomes.
     Repetições contam por porção: "ovo, ovo" = 2 porções. */
  function calcularNutricao(menu, alimentos) {
    const itensBrutos = Array.isArray(menu)
      ? menu
      : String(menu == null ? '' : menu).split(',');
    const mapa = indice(alimentos);
    const itens = [];
    const desconhecidos = [];
    let calorias = 0;
    let custo = 0;

    for (const bruto of itensBrutos) {
      const pedido = String(bruto == null ? '' : bruto).trim();
      if (!pedido) continue;
      const alimento = mapa.get(normalizar(pedido));
      if (!alimento) {
        desconhecidos.push(pedido);
        continue;
      }
      itens.push({ nome: alimento.nome, calorias: alimento.calorias, custo: alimento.custo });
      calorias += Number(alimento.calorias) || 0;
      custo += Number(alimento.custo) || 0;
    }

    return {
      calorias: Math.round(calorias * 100) / 100,
      custo: Math.round(custo * 100) / 100,
      itens,
      desconhecidos,
    };
  }

  const DIAS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
  const TIPOS = ['Café da manhã', 'Almoço', 'Lanche', 'Jantar', 'Outro'];

  /* Valida o corpo de uma refeição. Devolve { erros: [...], valor: {...}|null }.
     Dia/tipo são texto livre limitado (não força as listas da UI), mas
     obrigatórios e com tamanho razoável; horario, se vier, é HH:MM. */
  function validarRefeicao(corpo) {
    const erros = [];
    const dados = corpo && typeof corpo === 'object' ? corpo : {};

    const texto = (campo, max) => {
      const v = dados[campo];
      if (typeof v !== 'string' || !v.trim()) {
        erros.push(`"${campo}" é obrigatório e deve ser texto não vazio.`);
        return null;
      }
      if (v.trim().length > max) {
        erros.push(`"${campo}" excede ${max} caracteres.`);
        return null;
      }
      return v.trim();
    };

    const dia = texto('dia', 30);
    const tipo = texto('tipo', 40);
    const menu = texto('menu', 500);

    let horario = null;
    if (dados.horario !== undefined && dados.horario !== null && dados.horario !== '') {
      if (typeof dados.horario !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(dados.horario.trim())) {
        erros.push('"horario" deve estar no formato HH:MM (00:00–23:59).');
      } else {
        horario = dados.horario.trim();
      }
    }

    if (menu && menu.split(',').every((i) => !i.trim())) {
      erros.push('"menu" deve conter pelo menos um alimento.');
    }

    return {
      erros,
      valor: erros.length ? null : { dia, tipo, menu, horario },
    };
  }

  return { normalizar, calcularNutricao, validarRefeicao, DIAS, TIPOS };
});
