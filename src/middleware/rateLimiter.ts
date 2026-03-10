import { Request, Response, NextFunction } from 'express';

interface TokenBucket {
  minuteTimestamps: number[];
  tenSecondTimestamps: number[];
}

const store = new Map<string, TokenBucket>();

export const rateLimiter = (req: Request, res: Response, next: NextFunction) => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();

  let bucket = store.get(ip);
  if (!bucket) {
    bucket = { minuteTimestamps: [], tenSecondTimestamps: [] };
    store.set(ip, bucket);
  }

  // Cleanup old timestamps
  bucket.minuteTimestamps = bucket.minuteTimestamps.filter(ts => now - ts < 60000);
  bucket.tenSecondTimestamps = bucket.tenSecondTimestamps.filter(ts => now - ts < 10000);

  // Check 1-minute limit (max 10)
  if (bucket.minuteTimestamps.length >= 10) {
    res.status(429).json({ error: 'Too many requests. Maximum of 10 requests per minute allowed.' });
    return;
  }

  // Check 10-second burst limit (max 5)
  if (bucket.tenSecondTimestamps.length >= 5) {
    res.status(429).json({ error: 'Burst limit exceeded. Maximum of 5 requests per 10 seconds allowed.' });
    return;
  }

  // Record new request
  bucket.minuteTimestamps.push(now);
  bucket.tenSecondTimestamps.push(now);

  next();
};