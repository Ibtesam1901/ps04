import { app } from './app';
import { config } from './config';

const server = app.listen(config.port, () => {
  console.log(`[SERVER]: Unified Digital Identity & Document Vault API running on http://localhost:${config.port}`);
  console.log(`[SERVER]: Environment: ${config.nodeEnv}`);
});

export default server;
