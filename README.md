# 🍽️ Cardápio

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.21-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![SQLite](https://img.shields.io/badge/SQLite-5.1-003B57?style=flat-square&logo=sqlite&logoColor=white)](https://www.sqlite.org/)
[![Version](https://img.shields.io/github/v/release/mannowell/Cardapio?style=flat-square)](https://github.com/mannowell/Cardapio/releases)

> API REST para planejamento de refeições, permitindo criar, gerenciar e calcular informações nutricionais das refeições semanais.

---

## ✨ Funcionalidades

- 🍱 **CRUD Completo de Refeições** — Crie, leia, atualize e delete refeições
- 🧮 **Cálculo Nutricional** — Cálculo automático de calorias e custo por refeição
- 📅 **Planejamento Semanal** — Organize refeições por dia da semana e tipo
- ⏰ **Horários Personalizados** — Defina horários específicos para cada refeição
- 🔍 **Consulta por ID** — Busque detalhes de uma refeição específica
- 💾 **Banco SQLite** — Armazenamento leve e sem necessidade de servidor extra

---

## 🛠️ Tecnologias

- **[[Node.js](https://nodejs.org/)]** 18+ — Runtime JavaScript
- **[[Express](https://expressjs.com/)]** 4.21 — Framework web minimalista
- **[[SQLite3](https://www.sqlite.org/)]** 5.1 — Banco de dados embutido
- **[[CORS](https://github.com/expressjs/cors)]** 2.8 — Middleware de Cross-Origin
- **[[Nodemon](https://nodemon.io/)]** 3.1 — Hot reload para desenvolvimento

---

## 📋 Pré-requisitos

- **Node.js** 18+
- **npm** 9+

---

## 🚀 Instalação e Execução

```bash
# Clone o repositório
git clone https://github.com/mannowell/Cardapio.git
cd Cardapio

# Instale as dependências
npm install

# Inicie o servidor de desenvolvimento
npm start

# A API estará disponível em http://localhost:3000
```

---

## 📁 Estrutura do Projeto

```
Cardapio/
├── index.js              # Entry point da API e rotas
├── database.db           # Banco de dados SQLite
├── alimentos.json        # Base de dados nutricionais dos alimentos
├── package.json          # Dependências do projeto
└── node_modules/         # Módulos instalados
```

---

## 📡 Endpoints da API

### Refeições

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| `GET` | `/refeicoes` | Lista todas as refeições |
| `POST` | `/refeicoes` | Cria uma nova refeição |
| `PUT` | `/refeicoes/:id` | Atualiza uma refeição existente |
| `DELETE` | `/refeicoes/:id` | Remove uma refeição |

### Exemplo de Request — Criar Refeição

```bash
curl -X POST http://localhost:3000/refeicoes \
  -H "Content-Type: application/json" \
  -d '{
    "dia": "Segunda",
    "tipo": "Almoço",
    "menu": "Arroz, Feijão, Frango, Salada",
    "horario": "12:00"
  }'
```

### Exemplo de Response

```json
{
  "id": 1,
  "dia": "Segunda",
  "tipo": "Almoço",
  "menu": "Arroz, Feijão, Frango, Salada",
  "calorias": 520.5,
  "custo": 15.50,
  "horario": "12:00"
}
```

### Modelo de Dados

```json
{
  "id": "INTEGER (auto incremento)",
  "dia": "TEXT — Dia da semana",
  "tipo": "TEXT — Tipo da refeição (Café, Almoço, Jantar...)",
  "menu": "TEXT — Descrição dos itens separados por vírgula",
  "calorias": "REAL — Total calculado automaticamente",
  "custo": "REAL — Custo total calculado automaticamente",
  "horario": "TEXT — Horário opcional"
}
```

---

## 🔧 Como Funciona

O sistema lê os dados nutricionais do arquivo `alimentos.json` e calcula automaticamente as calorias e custo total de cada refeição com base nos itens do menu informado.

---

## 🤝 Contribuindo

1. Faça um **fork** do projeto
2. Crie uma branch para sua feature: `git checkout -b feature/minha-feature`
3. Commit suas mudanças: `git commit -m 'feat: adiciona nova feature'`
4. Push para a branch: `git push origin feature/minha-feature`
5. Abra um **Pull Request**

---

## 👤 Autor

**Wellison Oliveira (mannowell)**

[![GitHub](https://img.shields.io/badge/GitHub-mannowell-181717?style=flat-square&logo=github)](https://github.com/mannowell)
[![Upwork](https://img.shields.io/badge/Upwork-Wellison%20Oliveira-6FDA44?style=flat-square&logo=upwork)](https://www.upwork.com/freelancers/mannowell)
[![Portfolio](https://img.shields.io/badge/Portfolio-mannowell.github.io-FF6B35?style=flat-square)](https://mannowell.github.io)

---

## 📄 Licença

Este projeto está sob a licença **MIT**. Veja o arquivo [LICENSE](./LICENSE) para mais detalhes.

---

<p align="center">
  Desenvolvido com ❤️ por <a href="https://github.com/mannowell">Wellison Oliveira</a>
</p>
