'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../lib/app');

async function comServidor(fn) {
  const app = createApp({ dbPath: ':memory:' });
  const server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await fn(base);
  } finally {
    await new Promise((r) => server.close(r));
    app.locals.db.close();
  }
}

const post = (base, caminho, corpo) =>
  fetch(base + caminho, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo),
  });

test('CRUD completo com cálculo automático', async () => {
  await comServidor(async (base) => {
    const criada = await post(base, '/api/refeicoes', {
      dia: 'Segunda', tipo: 'Almoço', menu: 'Arroz, Feijao, Frango, Salada', horario: '12:00',
    });
    assert.equal(criada.status, 201);
    const dados = await criada.json();
    assert.equal(dados.calorias, 470);
    assert.equal(dados.custo, 2.0);

    const lista = await (await fetch(base + '/api/refeicoes')).json();
    assert.equal(lista.length, 1);

    const uma = await (await fetch(`${base}/api/refeicoes/${dados.id}`)).json();
    assert.equal(uma.dia, 'Segunda');

    const editada = await fetch(`${base}/api/refeicoes/${dados.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dia: 'Terça', tipo: 'Jantar', menu: 'ovo, pão' }),
    });
    assert.equal(editada.status, 200);
    assert.equal((await editada.json()).calorias, 140);

    const apagada = await fetch(`${base}/api/refeicoes/${dados.id}`, { method: 'DELETE' });
    assert.equal(apagada.status, 200);
    assert.equal((await fetch(`${base}/api/refeicoes/${dados.id}`)).status, 404);
  });
});

test('alimento desconhecido: 422 claro e nada guardado', async () => {
  await comServidor(async (base) => {
    const resp = await post(base, '/api/refeicoes', {
      dia: 'Segunda', tipo: 'Almoço', menu: 'arroz, pizza',
    });
    assert.equal(resp.status, 422);
    const dados = await resp.json();
    assert.deepEqual(dados.desconhecidos, ['pizza']);
    assert.match(dados.error, /fora da base/);
    assert.equal((await (await fetch(base + '/api/refeicoes')).json()).length, 0);
  });
});

test('validação: 400 em campos em falta, horário inválido e id inválido', async () => {
  await comServidor(async (base) => {
    assert.equal((await post(base, '/api/refeicoes', { tipo: 'Almoço' })).status, 400);
    assert.equal(
      (await post(base, '/api/refeicoes', {
        dia: 'Segunda', tipo: 'Almoço', menu: 'arroz', horario: '99:99',
      })).status,
      400
    );
    assert.equal((await fetch(base + '/api/refeicoes/abc')).status, 400);
    assert.equal((await fetch(base + '/api/refeicoes/999')).status, 404);
  });
});

test('alimentos, calcular, health e alias legado', async () => {
  await comServidor(async (base) => {
    const alimentos = await (await fetch(base + '/api/alimentos')).json();
    assert.equal(Object.keys(alimentos).length, 15);

    const calc = await (await post(base, '/api/calcular', { menu: 'ovo, sushi' })).json();
    assert.equal(calc.calorias, 70);
    assert.deepEqual(calc.desconhecidos, ['sushi']);

    const health = await (await fetch(base + '/api/health')).json();
    assert.equal(health.ok, true);

    assert.equal((await fetch(base + '/refeicoes')).status, 200);
    assert.equal((await fetch(base + '/api/inexistente')).status, 404);
  });
});

test('frontend e alimentos.json servidos', async () => {
  await comServidor(async (base) => {
    const home = await fetch(base + '/');
    assert.equal(home.status, 200);
    assert.match(await home.text(), /Cardápio/);
    const baseAlimentos = await (await fetch(base + '/alimentos.json')).json();
    assert.ok(baseAlimentos.arroz);
  });
});
