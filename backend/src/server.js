import { app } from './app.js';
import { config } from './config/env.js';

app.listen(config.porta, () => {
  console.log(`API do Ponto por Geolocalização ouvindo na porta ${config.porta}`);
});
