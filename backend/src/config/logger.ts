import pino from 'pino';

const isProd = process.env.NODE_ENV === 'production';
const level = process.env.LOG_LEVEL ?? (isProd ? 'info' : 'debug');
const usePretty = !isProd && level !== 'silent';

const rootLogger = pino({
  level,
  ...(usePretty
    ? {
        transport: {
          target: 'pino-pretty',
          options: { colorize: true, translateTime: 'SYS:standard', ignore: 'pid,hostname' },
        },
      }
    : {}),
});

function logArgs(
  levelName: 'info' | 'warn' | 'error' | 'debug',
  args: unknown[]
): void {
  if (args.length === 0) return;
  const [first, second] = args;

  if (typeof first === 'string') {
    if (second === undefined) {
      rootLogger[levelName](first);
    } else if (second instanceof Error) {
      rootLogger[levelName](second, first);
    } else if (typeof second === 'object' && second !== null) {
      rootLogger[levelName]({ ...(second as object) }, first);
    } else {
      rootLogger[levelName]({ extra: second }, first);
    }
    return;
  }

  if (first instanceof Error) {
    rootLogger[levelName](first, typeof second === 'string' ? second : first.message);
    return;
  }

  if (args.length === 2 && typeof second === 'string' && typeof first === 'object' && first !== null) {
    rootLogger[levelName](first as Record<string, unknown>, second);
    return;
  }

  rootLogger[levelName]({ data: args });
}

/** Pino-backed logger with `(message, context)` and `(message)` call styles. */
export const logger = {
  info: (...args: unknown[]) => logArgs('info', args),
  warn: (...args: unknown[]) => logArgs('warn', args),
  error: (...args: unknown[]) => logArgs('error', args),
  debug: (...args: unknown[]) => {
    if (!isProd) logArgs('debug', args);
  },
};
