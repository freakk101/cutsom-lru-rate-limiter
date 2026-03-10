import express from 'express';
import cors from 'cors';
import userRoutes from './routes/userRoutes';
import cacheRoutes from './routes/cacheRoutes';
import { rateLimiter } from './middleware/rateLimiter';
import { metricsMiddleware } from './middleware/metrics';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.use(metricsMiddleware);
app.use(rateLimiter);

app.use('/users', userRoutes);
app.use('/cache', cacheRoutes);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

export default app;