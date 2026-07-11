import { Router } from 'express';
import { metricsHandler } from '../lib/metrics';

const router = Router();

// Prometheus scrape endpoint
router.get('/metrics', metricsHandler);

export default router;
