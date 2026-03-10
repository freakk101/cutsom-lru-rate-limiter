import { Request, Response, NextFunction } from 'express';

export const metricsData = {
  totalRequests: 0,
  totalResponseTimeMs: 0,
  get averageResponseTimeMs(): number {
    if (this.totalRequests === 0) return 0;
    return this.totalResponseTimeMs / this.totalRequests;
  }
};

export const metricsMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const start = process.hrtime();

  res.on('finish', () => {
    const diff = process.hrtime(start);
    const durationMs = diff[0] * 1000 + diff[1] / 1e6;
    
    metricsData.totalRequests++;
    metricsData.totalResponseTimeMs += durationMs;

    console.log(`[Metrics] ${req.method} ${req.originalUrl} - ${res.statusCode} - ${durationMs.toFixed(2)}ms`);
  });

  next();
};