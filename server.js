require('dotenv').config();
const app = require('./app');
const connectDatabase = require('./config/database');

const port = Number(process.env.PORT) || 3000;
if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
  console.error('Set SESSION_SECRET in .env to a random value at least 32 characters long.');
  process.exit(1);
}
connectDatabase(process.env.MONGODB_URI)
  .then(() => app.listen(port, '0.0.0.0', () => console.log(`StudySphere is running at http://localhost:${port}`)))
  .catch((error) => {
    console.error(`Database connection failed: ${error.message}`);
    console.error('Set MONGODB_URI in .env and ensure MongoDB is running.');
    process.exit(1);
  });
