import Fastify from 'fastify';
// Infrastructure smoke endpoint only; no product routes or database connection.
const app = Fastify({ logger: true });
app.get('/health', async () => ({ status: 'ok', stage: 'starter' }));
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    void app.close();
  });
}
try {
  await app.listen({ host: '127.0.0.1', port: Number(process.env.PORT ?? 3002) });
} catch (error) {
  app.log.error(error);
  process.exitCode = 1;
}
