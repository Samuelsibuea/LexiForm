import { closeDb } from '../lib/db';
import logger from '../lib/logger';

afterAll(async () => {
  closeDb();
  // @ts-ignore — flush pino worker thread
  await logger.flush?.();
});
