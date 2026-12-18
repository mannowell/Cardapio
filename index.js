'use strict';

const { createApp } = require('./lib/app');

const port = Number(process.env.PORT) || 3000;
const app = createApp();

const server = app.listen(port, () => {
  console.log(`Cardapio a correr em http://localhost:${port} (web + API)`);
});

const shutdown = () => {
  server.close(() => {
    try {
      app.locals.db.close();
    } finally {
      process.exit(0);
    }
  });
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
