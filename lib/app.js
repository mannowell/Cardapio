'use strict';

const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const { DatabaseSync } = require('node:sqlite');
const { calcularNutricao, validarRefeicao } = require('../public/js/nutricao');

const RAIZ = path.join(__dirname, '..');

function carregarAlimentos(caminho) {
  const dados = JSON.parse(fs.readFileSync(caminho, 'utf8'));
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
    throw new Error('alimentos.json deve ser um objeto { alimento: { calorias, custo } }');
  }
  return dados;
}

/**
 * Cria a app Express sem abrir porta (testável).
 * opcoes: { dbPath = database.db na raiz | ':memory:', alimentos }
 */
function createApp(opcoes = {}) {
  const alimentos = opcoes.alimentos || carregarAlimentos(path.join(RAIZ, 'alimentos.json'));
  const db = new DatabaseSync(opcoes.dbPath || path.join(RAIZ, 'database.db'));
  db.exec(`
    CREATE TABLE IF NOT EXISTS refeicoes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      dia TEXT NOT NULL,
      tipo TEXT NOT NULL,
      menu TEXT NOT NULL,
      calorias REAL NOT NULL DEFAULT 0,
      custo REAL NOT NULL DEFAULT 0,
      horario TEXT
    )
  `);

  const app = express();
  app.disable('x-powered-by');
  // CORS fechado por omissão (mesma origem). Para abrir a outra origem,
  // definir CORS_ORIGIN=https://exemplo.pt — nunca '*' por omissão.
  if (process.env.CORS_ORIGIN) {
    app.use(cors({ origin: process.env.CORS_ORIGIN }));
  }
  app.use(express.json({ limit: '64kb' }));

  const erroDesconhecidos = (res, desconhecidos) =>
    res.status(422).json({
      error:
        'Alimento(s) fora da base: ' +
        desconhecidos.join(', ') +
        '. A base tem apenas ' +
        Object.keys(alimentos).length +
        ' alimentos (ver GET /api/alimentos); nada foi guardado.',
      desconhecidos,
      alimentosConhecidos: Object.keys(alimentos),
    });

  const idValido = (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: '"id" deve ser um inteiro positivo.' });
      return null;
    }
    return id;
  };

  const preparar = (req, res) => {
    const { erros, valor } = validarRefeicao(req.body);
    if (erros.length) {
      res.status(400).json({ error: erros.join(' '), erros });
      return null;
    }
    const calculo = calcularNutricao(valor.menu, alimentos);
    if (calculo.desconhecidos.length) {
      erroDesconhecidos(res, calculo.desconhecidos);
      return null;
    }
    return { ...valor, calorias: calculo.calorias, custo: calculo.custo, itens: calculo.itens };
  };

  const listar = (req, res) => {
    const rows = db.prepare('SELECT * FROM refeicoes ORDER BY id').all();
    res.json(rows);
  };
  const obter = (req, res) => {
    const id = idValido(req, res);
    if (id === null) return;
    const row = db.prepare('SELECT * FROM refeicoes WHERE id = ?').get(id);
    if (!row) return res.status(404).json({ error: 'Refeição não encontrada' });
    res.json(row);
  };
  const criar = (req, res) => {
    const dados = preparar(req, res);
    if (!dados) return;
    const info = db
      .prepare('INSERT INTO refeicoes (dia, tipo, menu, calorias, custo, horario) VALUES (?, ?, ?, ?, ?, ?)')
      .run(dados.dia, dados.tipo, dados.menu, dados.calorias, dados.custo, dados.horario);
    res.status(201).json({ id: Number(info.lastInsertRowid), ...dados });
  };
  const atualizar = (req, res) => {
    const id = idValido(req, res);
    if (id === null) return;
    const dados = preparar(req, res);
    if (!dados) return;
    const info = db
      .prepare('UPDATE refeicoes SET dia = ?, tipo = ?, menu = ?, calorias = ?, custo = ?, horario = ? WHERE id = ?')
      .run(dados.dia, dados.tipo, dados.menu, dados.calorias, dados.custo, dados.horario, id);
    if (info.changes === 0) return res.status(404).json({ error: 'Refeição não encontrada' });
    res.json({ id, ...dados });
  };
  const apagar = (req, res) => {
    const id = idValido(req, res);
    if (id === null) return;
    const info = db.prepare('DELETE FROM refeicoes WHERE id = ?').run(id);
    if (info.changes === 0) return res.status(404).json({ error: 'Refeição não encontrada' });
    res.json({ message: 'Refeição excluída com sucesso' });
  };

  app.get('/api/health', (req, res) =>
    res.json({ ok: true, alimentos: Object.keys(alimentos).length })
  );
  app.get('/api/alimentos', (req, res) => res.json(alimentos));
  app.post('/api/calcular', (req, res) => {
    const menu = req.body && req.body.menu;
    if (typeof menu !== 'string' || !menu.trim()) {
      return res.status(400).json({ error: '"menu" é obrigatório (texto, itens separados por vírgula).' });
    }
    res.json(calcularNutricao(menu, alimentos));
  });

  // Rotas atuais e alias legado /refeicoes (compatibilidade).
  for (const base of ['/api/refeicoes', '/refeicoes']) {
    app.get(base, listar);
    app.get(`${base}/:id`, obter);
    app.post(base, criar);
    app.put(`${base}/:id`, atualizar);
    app.delete(`${base}/:id`, apagar);
  }

  // Base de alimentos também como ficheiro estático: é o que o frontend
  // usa no modo publicado (estático, sem API) — mesma fonte, sem cópia no git.
  app.get('/alimentos.json', (req, res) => res.json(alimentos));

  app.use(express.static(path.join(RAIZ, 'public')));

  app.use('/api', (req, res) => res.status(404).json({ error: 'Rota não encontrada' }));

  // JSON malformado e outros erros: mensagem clara, sem stack trace.
  app.use((err, req, res, next) => {
    if (err && err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Corpo JSON inválido.' });
    }
    if (err && err.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Corpo demasiado grande (máx. 64 KB).' });
    }
    console.error(err);
    res.status(500).json({ error: 'Erro interno do servidor.' });
  });

  app.locals.db = db;
  return app;
}

module.exports = { createApp, carregarAlimentos };
