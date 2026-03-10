# Advanced Express.js User Data API

This is an expert-level Express.js API designed for high performance, featuring an advanced in-memory LRU cache, robust rate-limiting, and an asynchronous queue simulating database operations. Built with TypeScript for type safety and maintainability.

## Features Implemented
- **Express + TypeScript Setup**: A cleanly structured server with `cors` and `express.json` middleware.
- **Custom LRU Cache**: Implements a Least Recently Used cache strategy using a `Map` (leveraging insertion order). Features a 60-second TTL and interval-based background cleanup to remove stale entries automatically.
- **Asynchronous DB Simulation with Coalescing**: Uses an array-based queue to simulate non-blocking 200ms DB lookups. Concurrent requests for the same ID wait for the primary promise instead of repeatedly fetching the same user.
- **Complex Dual Rate Limiter**: A custom rate limiter that prevents abuse by enforcing two rules: Max 10 requests per minute AND a burst limit of 5 requests per 10 seconds. Returns `429 Too Many Requests`.
- **Bonus Features**:
  - `POST /users`: Add a user directly to mock data and cache.
  - `GET /cache/status`: Returns current cache size, hits, misses, and the global average response time.
  - `DELETE /cache`: Manually flush the entire LRU cache.
- **Metrics Middleware**: Logs each request and response time, maintaining global API metrics.

## Running the Application

### Prerequisites
- Node.js (v14+ recommended)

### Installation
1. Clone the repository and navigate into it.
2. Install dependencies:
   ```bash
   npm install
   ```

### Starting the Server
- **Development Mode** (with auto-reload):
  ```bash
  npm run dev
  ```
- **Production Build & Start**:
  ```bash
  npm run build
  npm start
  ```
The server will run on `http://localhost:3000`.

## Testing the API

You can use `curl`, Postman, or Insomnia to test the API endpoints.

### 1. Retrieve a User (Cache & DB Simulation)
```bash
# First request takes ~200ms (DB simulation)
curl -w "\nTime: %{time_total}s\n" http://localhost:3000/users/1

# Second request instantly returns from cache (~1ms)
curl -w "\nTime: %{time_total}s\n" http://localhost:3000/users/1
```

### 2. Test Rate Limiter (Burst capacity of 5 reqs/10s, 10 reqs/min)
```bash
# Run this quickly 6 times. The 6th request will fail with 429.
curl -v http://localhost:3000/users/1
```

### 3. Cache Management
```bash
# View cache metrics (hits, misses, size, average response time)
curl http://localhost:3000/cache/status

# Clear the cache
curl -X DELETE http://localhost:3000/cache
```

### 4. User Creation
```bash
# Create a new user (will be cached immediately)
curl -X POST -H "Content-Type: application/json" -d '{"name":"Alex", "email":"alex@test.com"}' http://localhost:3000/users
```

## Strategy Explanations

### Caching Strategy
The cache uses an `LRUCache` class built on top of the JavaScript `Map` object. Since `Map` inherently tracks insertion order, we maintain the LRU property dynamically. When the cache hits its defined capacity (e.g. 1000 items), the oldest key is obtained via `map.keys().next().value` and deleted. A `setInterval` runs periodically to clear expired keys (60s TTL), keeping memory usage optimal without blocking the main event loop.

### Asynchronous Processing & Coalescing
A custom array-based queue processes database simulations. In `UserService.ts`, a simulated 200ms async fetch is wrapped in a Promise. If concurrent requests are made for the same user ID before the cache resolves, they coalesce: all requests await the single pending `Promise` from a `Map` tracking active requests. This heavily reduces redundant queues and performance bottlenecks during traffic spikes.

### Rate Limiting Implementation
A custom middleware leverages an in-memory token bucket tracking requests by IP address. Two filtered timestamp arrays maintain the sliding window context for each IP: one for the 1-minute window and another for the 10-second burst window. Once either array exceeds its bounds (10 for the minute, 5 for the burst), the request is rejected with a `429` status code, offering highly sophisticated traffic control.
