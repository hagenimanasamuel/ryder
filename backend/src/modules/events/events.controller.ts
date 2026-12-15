import type { Response } from 'express';
import { Authorized, CurrentUser, Get, JsonController, Res } from 'routing-controllers';
import type { AuthenticatedUser } from '../../middlewares/auth.middleware.js';
import { eventsHub } from './events.hub.js';

@JsonController('/events')
@Authorized()
export class EventsController {
  /** Long-lived SSE stream of the caller's booking updates. */
  @Get('/')
  stream(@CurrentUser() user: AuthenticatedUser, @Res() res: Response) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    res.write(`event: connected\ndata: ${JSON.stringify({ userId: user.id })}\n\n`);

    const unsubscribe = eventsHub.subscribe(user.id, res);
    const heartbeat = setInterval(() => {
      res.write(': heartbeat\n\n');
    }, 25_000);

    res.on('close', () => {
      clearInterval(heartbeat);
      unsubscribe();
    });

    return res;
  }
}
