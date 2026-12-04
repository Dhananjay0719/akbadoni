// Local / self-hosted entry point. (On Vercel, api/index.js is used instead.)
import { config } from './config.js';
import { app, hasTemplate } from './app.js';

app.listen(config.port, config.host, () => {
  console.log(`[server] http://localhost:${config.port}  (${config.isProd ? 'production' : 'development'}${hasTemplate ? ', serving the built site' : ', API only'})`);
});
