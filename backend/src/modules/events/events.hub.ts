import type { Response } from 'express';

class EventsHub {
  private clients = new Map<string, Set<Response>>();

  subscribe(userId: string, res: Response) {
    let set = this.clients.get(userId);
    if (!set) {
      set = new Set();
      this.clients.set(userId, set);
    }
    set.add(res);

    return () => {
      const current = this.clients.get(userId);
      if (current) {
        current.delete(res);
        if (current.size === 0) {
          this.clients.delete(userId);
        }
      }
    };
  }

  emitToUser(userId: string, event: string, data: unknown) {
    const set = this.clients.get(userId);
    if (!set || set.size === 0) return;

    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const res of set) {
      res.write(payload);
    }
  }
}

export const eventsHub = new EventsHub();
