import { app } from './app';
import { config } from './config';

const server = app.listen(config.port, '0.0.0.0', () => {
  console.log(`[SCHOLARSHIP BACKEND]: Running on http://localhost:${config.port}`);
  console.log(`[SCHOLARSHIP BACKEND]: Environment: ${config.nodeEnv}`);
});

export default server;
