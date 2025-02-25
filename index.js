const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const cors = require('cors');
const app = express();
const port = 3000;

app.use(express.json());
app.use(cors());

const db = new sqlite3.Database('./database.db', (err) => {
  if (err) {
    console.error('Erro ao conectar ao banco de dados:', err.message);
  } else {
    console.log('Conectado ao banco de dados SQLite.');
  }
});

// Criar tabela com campo horario
db.run(`
  CREATE TABLE IF NOT EXISTS refeicoes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    dia TEXT NOT NULL,
    tipo TEXT NOT NULL,
    menu TEXT NOT NULL,
    calorias REAL DEFAULT 0,
    custo REAL DEFAULT 0,
    horario TEXT DEFAULT NULL
  )
`, (err) => {
  if (err) {
    console.error('Erro ao criar tabela:', err.message);
  } else {
    console.log('Tabela refeicoes verificada/criada com sucesso.');
  }
});

const alimentos = JSON.parse(fs.readFileSync('./alimentos.json', 'utf8'));

const calcularNutricao = (menu) => {
  console.log('Calculando nutrição para menu:', menu);
  const itens = menu.toLowerCase().split(',').map((item) => item.trim());
  let totalCalorias = 0;
  let totalCusto = 0;

  itens.forEach((item) => {
    if (alimentos[item]) {
      totalCalorias += alimentos[item].calorias || 0;
      totalCusto += alimentos[item].custo || 0;
    } else {
      console.warn(`Item não encontrado em alimentos.json: '${item}'`);
    }
  });

  console.log('Resultado da nutrição:', { calorias: totalCalorias, custo: totalCusto });
  return { calorias: totalCalorias, custo: totalCusto };
};

app.get('/refeicoes', (req, res) => {
  console.log('GET /refeicoes solicitado');
  db.all('SELECT * FROM refeicoes', [], (err, rows) => {
    if (err) {
      console.error('Erro ao listar refeições:', err.message);
      res.status(500).json({ error: err.message });
      return;
    }
    console.log('Refeições retornadas:', rows);
    res.json(rows);
  });
});

app.post('/refeicoes', (req, res) => {
  const { dia, tipo, menu, horario } = req.body;
  console.log('POST /refeicoes recebido:', { dia, tipo, menu, horario });
  if (!dia || !tipo || !menu) {
    console.error('Dados incompletos:', { dia, tipo, menu, horario });
    res.status(400).json({ error: 'Dia, tipo e menu são obrigatórios' });
    return;
  }
  const { calorias, custo } = calcularNutricao(menu);
  db.run(
    'INSERT INTO refeicoes (dia, tipo, menu, calorias, custo, horario) VALUES (?, ?, ?, ?, ?, ?)',
    [dia, tipo, menu, calorias, custo, horario || null],
    function (err) {
      if (err) {
        console.error('Erro ao inserir refeição:', err.message);
        res.status(500).json({ error: err.message });
        return;
      }
      console.log('Refeição inserida com ID:', this.lastID);
      res.json({ id: this.lastID, dia, tipo, menu, calorias, custo, horario });
    }
  );
});

app.put('/refeicoes/:id', (req, res) => {
  const { dia, tipo, menu, horario } = req.body;
  const { id } = req.params;
  console.log('PUT /refeicoes/:id recebido:', { id, dia, tipo, menu, horario });
  if (!dia || !tipo || !menu) {
    console.error('Dados incompletos:', { dia, tipo, menu, horario });
    res.status(400).json({ error: 'Dia, tipo e menu são obrigatórios' });
    return;
  }
  const { calorias, custo } = calcularNutricao(menu);
  db.run(
    'UPDATE refeicoes SET dia = ?, tipo = ?, menu = ?, calorias = ?, custo = ?, horario = ? WHERE id = ?',
    [dia, tipo, menu, calorias, custo, horario || null, id],
    function (err) {
      if (err) {
        console.error('Erro ao atualizar refeição:', err.message);
        res.status(500).json({ error: err.message });
        return;
      }
      if (this.changes === 0) {
        console.warn('Nenhuma refeição encontrada para o ID:', id);
        res.status(404).json({ error: 'Refeição não encontrada' });
        return;
      }
      console.log('Refeição atualizada:', { id, dia, tipo, menu, calorias, custo, horario });
      res.json({ id, dia, tipo, menu, calorias, custo, horario });
    }
  );
});

app.delete('/refeicoes/:id', (req, res) => {
  const { id } = req.params;
  console.log('DELETE /refeicoes/:id recebido:', { id });
  db.run('DELETE FROM refeicoes WHERE id = ?', [id], function (err) {
    if (err) {
      console.error('Erro ao excluir refeição:', err.message);
      res.status(500).json({ error: err.message });
      return;
    }
    if (this.changes === 0) {
      console.warn('Nenhuma refeição encontrada para o ID:', id);
      res.status(404).json({ error: 'Refeição não encontrada' });
      return;
    }
    console.log('Refeição excluída com sucesso, ID:', id);
    res.json({ message: 'Refeição excluída com sucesso' });
  });
});

app.listen(port, () => {
  console.log(`Servidor rodando em http://localhost:${port}`);
});