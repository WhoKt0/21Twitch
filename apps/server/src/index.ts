import { buildServer } from './api/routes.js';

async function main() {
  const { app, config } = await buildServer();

  try {
    await app.listen({ port: config.port, host: config.host });
    console.info(
      `[Server] listening host=${config.host} port=${config.port} ws=/ws health=/health`,
    );
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
}

main();
