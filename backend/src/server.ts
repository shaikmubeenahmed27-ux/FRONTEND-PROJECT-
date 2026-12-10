import { createApp } from './app.js';
import { ENV } from './config/env.js';

const app = createApp();

app.listen(ENV.port, () => {
  console.log(`MSP FURNITURES Backend API listening on http://localhost:${ENV.port}`);
});
