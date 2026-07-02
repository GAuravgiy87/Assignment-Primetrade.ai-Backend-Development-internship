const fs = require('fs');
const path = require('path');
const app = require('./app');
const { sequelize } = require('./models');

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    // Ensure sqlite data directory exists when using the zero-setup default
    if ((process.env.DB_DIALECT || 'sqlite') === 'sqlite') {
      const dataDir = path.join(__dirname, '..', 'data');
      if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
    }

    await sequelize.authenticate();
    console.log('Database connection established.');

    // sync() is fine for dev/demo; use migrations (sequelize-cli) in production.
    await sequelize.sync();
    console.log('Models synced.');

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
      console.log(`Swagger docs at http://localhost:${PORT}/api-docs`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
