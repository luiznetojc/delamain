import Fastify from 'fastify';
import { z } from 'zod';

const fastify = Fastify({
  logger: true
});

fastify.get('/projects', async (request, reply) => {
  return { projects: [] };
});

fastify.get('/status', async (request, reply) => {
  return { status: 'ok' };
});

const start = async () => {
  try {
    await fastify.listen({ port: 3000 });
    console.log('Dashboard API running on http://localhost:3000');
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
