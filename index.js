const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(cors());

const dbPath = path.join(__dirname, 'database.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Erro ao conectar ao banco de dados:', err.message);
    process.exit(1);
  }
});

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
`);

let alimentos;
try {
  const alimentosPath = path.join(__dirname, 'alimentos.json');
  alimentos = JSON.parse(fs.readFileSync(alimentosPath, 'utf8'));
} catch (err) {
  console.error('Erro ao carregar alimentos.json:', err.message);
  process.exit(1);
}

const calcularNutricao = (menu) => {
  const itens = menu.toLowerCase().split(',').map((item) => item.trim());
  let totalCalorias = 0;
  let totalCusto = 0;

  for (const item of itens) {
    if (alimentos[item]) {
      totalCalorias += alimentos[item].calorias || 0;
      totalCusto += alimentos[item].custo || 0;
    }
  }

  return { calorias: totalCalorias, custo: totalCusto };
};

app.get('/refeicoes', (req, res) => {
  db.all('SELECT * FROM refeicoes', [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.get('/refeicoes/:id', (req, res) => {
  const { id } = req.params;
  db.get('SELECT * FROM refeicoes WHERE id = ?', [id], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (!row) {
      res.status(404).json({ error: 'Refeição não encontrada' });
      return;
    }
    res.json(row);
  });
});

app.post('/refeicoes', (req, res) => {
  const { dia, tipo, menu, horario } = req.body;
  if (!dia || !tipo || !menu) {
    res.status(400).json({ error: 'Dia, tipo e menu são obrigatórios' });
    return;
  }
  const { calorias, custo } = calcularNutricao(menu);
  db.run(
    'INSERT INTO refeicoes (dia, tipo, menu, calorias, custo, horario) VALUES (?, ?, ?, ?, ?, ?)',
    [dia, tipo, menu, calorias, custo, horario || null],
    function (err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.status(201).json({ id: this.lastID, dia, tipo, menu, calorias, custo, horario: horario || null });
    }
  );
});

app.put('/refeicoes/:id', (req, res) => {
  const { dia, tipo, menu, horario } = req.body;
  const { id } = req.params;
  if (!dia || !tipo || !menu) {
    res.status(400).json({ error: 'Dia, tipo e menu são obrigatórios' });
    return;
  }
  const { calorias, custo } = calcularNutricao(menu);
  db.run(
    'UPDATE refeicoes SET dia = ?, tipo = ?, menu = ?, calorias = ?, custo = ?, horario = ? WHERE id = ?',
    [dia, tipo, menu, calorias, custo, horario || null, id],
    function (err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      if (this.changes === 0) {
        res.status(404).json({ error: 'Refeição não encontrada' });
        return;
      }
      res.json({ id: Number(id), dia, tipo, menu, calorias, custo, horario: horario || null });
    }
  );
});

app.delete('/refeicoes/:id', (req, res) => {
  const { id } = req.params;
  db.run('DELETE FROM refeicoes WHERE id = ?', [id], function (err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (this.changes === 0) {
      res.status(404).json({ error: 'Refeição não encontrada' });
      return;
    }
    res.json({ message: 'Refeição excluída com sucesso' });
  });
});

const server = app.listen(port, () => {
  console.log(`Servidor rodando em http://localhost:${port}`);
});

const shutdown = () => {
  server.close(() => {
    db.close(() => {
      process.exit(0);
    });
  });
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
