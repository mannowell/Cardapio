'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const alimentos = require('../alimentos.json');
const { calcularNutricao, validarRefeicao, normalizar } = require('../public/js/nutricao');

test('base tem 15 alimentos', () => {
  assert.equal(Object.keys(alimentos).length, 15);
});

test('cálculo soma calorias e custo (exemplo do README)', () => {
  const c = calcularNutricao('Arroz, Feijão, Frango, Salada', alimentos);
  assert.equal(c.calorias, 470);
  assert.equal(c.custo, 2.0);
  assert.deepEqual(c.desconhecidos, []);
});

test('acentos e maiúsculas não partem o cálculo', () => {
  const c = calcularNutricao('ARROZ, feijao, FRANGO, salada', alimentos);
  assert.equal(c.calorias, 470);
  assert.deepEqual(c.desconhecidos, []);
});

test('item desconhecido é reportado, nunca ignorado em silêncio', () => {
  const c = calcularNutricao('arroz, pizza', alimentos);
  assert.equal(c.calorias, 130);
  assert.deepEqual(c.desconhecidos, ['pizza']);
});

test('repetições contam por porção', () => {
  const c = calcularNutricao(['ovo', 'ovo'], alimentos);
  assert.equal(c.calorias, 140);
  assert.equal(c.custo, 0.3);
});

test('menu vazio não inventa valores', () => {
  const c = calcularNutricao('', alimentos);
  assert.equal(c.calorias, 0);
  assert.equal(c.itens.length, 0);
});

test('normalizar remove acentos e espaços a mais', () => {
  assert.equal(normalizar('  Pão   de  Queijo '), 'pao de queijo');
});

test('validação aceita refeição completa', () => {
  const { erros, valor } = validarRefeicao({
    dia: 'Segunda', tipo: 'Almoço', menu: 'arroz, frango', horario: '12:00',
  });
  assert.deepEqual(erros, []);
  assert.equal(valor.horario, '12:00');
});

test('validação recusa campos em falta e horário inválido', () => {
  assert.ok(validarRefeicao({ tipo: 'Almoço', menu: 'arroz' }).erros.length);
  assert.ok(validarRefeicao({ dia: 'Segunda', tipo: 'Almoço', menu: '  ' }).erros.length);
  assert.ok(
    validarRefeicao({ dia: 'Segunda', tipo: 'Almoço', menu: 'arroz', horario: '25:99' }).erros.length
  );
  assert.ok(validarRefeicao(null).erros.length);
  assert.ok(validarRefeicao({ dia: 3, tipo: 'Almoço', menu: 'arroz' }).erros.length);
});
