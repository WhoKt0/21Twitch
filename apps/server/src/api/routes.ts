import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import type { ApiResponse, AppSettingsDto, ServerConfigDto } from '@21twitch/shared';
import { loadConfig } from '../config/index.js';
import { GameController } from '../game/game-controller.js';

function sendResult<T>(
  reply: { code: (status: number) => { send: (body: unknown) => unknown } },
  result: ApiResponse<T>,
  successStatus = 200,
) {
  if (!result.ok) {
    const status =
      result.error.code === 'INVALID_INPUT' || result.error.code === 'VOTE_NOT_ACTIVE'
        ? 400
        : 409;
    return reply.code(status).send(result);
  }
  return reply.code(successStatus).send(result);
}

export async function buildServer() {
  const config = loadConfig();
  const controller = new GameController(config);

  const app = Fastify({ logger: true });

  await app.register(cors, { origin: true });
  await app.register(websocket);

  app.get('/health', async () => ({ status: 'ok' }));

  app.get('/api/state', async () => controller.getSnapshot());

  app.get('/api/settings', async () => ({ ok: true, data: controller.getSettingsDto() }));

  app.patch<{ Body: Partial<AppSettingsDto> }>('/api/settings', async (request, reply) => {
    return sendResult(reply, controller.updateSettings(request.body ?? {}));
  });

  app.get('/api/admin/config', async () => ({ ok: true, data: controller.getConfigDto() }));

  app.post<{ Body: Partial<ServerConfigDto> }>('/api/admin/config', async (request, reply) => {
    return sendResult(reply, controller.updateConfig(request.body ?? {}));
  });

  app.post('/api/admin/start-round', async (_request, reply) => {
    return sendResult(reply, controller.startRound());
  });

  app.post('/api/admin/reset', async (_request, reply) => {
    return sendResult(reply, controller.resetGame());
  });

  app.post<{ Body: { optionId?: string } }>('/api/admin/mock-vote', async (request, reply) => {
    const optionId = request.body?.optionId;
    if (!optionId) {
      return reply.code(400).send({
        ok: false,
        error: { code: 'INVALID_INPUT', message: 'optionId is required' },
      });
    }
    return sendResult(reply, controller.mockVote(optionId));
  });

  app.post<{ Body: { action?: string } }>('/api/admin/force-action', async (request, reply) => {
    const action = request.body?.action;
    if (!action || (action !== 'HIT' && action !== 'STAND')) {
      return reply.code(400).send({
        ok: false,
        error: { code: 'INVALID_INPUT', message: 'action must be HIT or STAND' },
      });
    }
    return sendResult(reply, controller.forceAction(action));
  });

  /** Overlay dev/debug — instantly resolve current vote (local visual testing only). */
  app.post<{ Body: { action?: string } }>(
    '/api/overlay/debug-resolve-vote',
    async (request, reply) => {
      const action = request.body?.action;
      if (!action || (action !== 'HIT' && action !== 'STAND')) {
        return reply.code(400).send({
          ok: false,
          error: { code: 'INVALID_INPUT', message: 'action must be HIT or STAND' },
        });
      }
      return sendResult(reply, controller.debugResolveVote(action));
    },
  );

  app.get('/ws', { websocket: true }, (socket) => {
    controller.addClient(socket);
    socket.on('close', () => controller.removeClient(socket));
  });

  return { app, config, controller };
}
