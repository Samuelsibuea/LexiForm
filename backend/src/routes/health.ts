import { Router, Request, Response } from 'express';

const router = Router();

router.get('/ping', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    service: 'lexiform-backend',
    time: new Date().toISOString(),
  });
});

export default router;
