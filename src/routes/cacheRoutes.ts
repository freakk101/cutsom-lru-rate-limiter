import { Router, Request, Response } from 'express';
import { UserService } from '../services/UserService';
import { metricsData } from '../middleware/metrics';

const router = Router();

router.get('/status', (req: Request, res: Response) => {
  res.json({
    size: UserService.cache.size,
    hits: UserService.cache.hits,
    misses: UserService.cache.misses,
    averageResponseTimeMs: metricsData.averageResponseTimeMs
  });
});

router.delete('/', (req: Request, res: Response) => {
  UserService.cache.clear();
  res.json({ message: 'Cache cleared successfully' });
});

export default router;