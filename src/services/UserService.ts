import { LRUCache } from './LRUCache';
import { mockUsers, User } from '../data/mockUsers';

type DbTask = {
  userId: number;
  resolve: (user: User | null) => void;
};

class UserServiceClass {
  public cache: LRUCache<User>;
  private dbQueue: DbTask[] = [];
  private isProcessingQueue = false;
  
  // To handle concurrent requests for the same ID efficiently
  private pendingRequests: Map<number, Promise<User | null>> = new Map();

  constructor() {
    // 1000 capacity, 60 seconds TTL
    this.cache = new LRUCache<User>(1000, 60);
  }

  public async getUser(id: number): Promise<User | null> {
    // 1. Check Cache
    const cachedUser = this.cache.get(id);
    if (cachedUser) {
      return cachedUser;
    }

    // 2. Check Pending Requests (Concurrent coalescing)
    if (this.pendingRequests.has(id)) {
      return this.pendingRequests.get(id)!;
    }

    // 3. Queue DB Fetch
    const fetchPromise = new Promise<User | null>((resolve) => {
      this.dbQueue.push({ userId: id, resolve });
      this.processQueue();
    });

    this.pendingRequests.set(id, fetchPromise);

    try {
      const user = await fetchPromise;
      if (user) {
        // Update cache only if data is not already cached (handled by set semantics/flow)
        this.cache.set(id, user);
      }
      return user;
    } finally {
      this.pendingRequests.delete(id);
    }
  }

  private async processQueue() {
    if (this.isProcessingQueue || this.dbQueue.length === 0) return;
    this.isProcessingQueue = true;

    while (this.dbQueue.length > 0) {
      const task = this.dbQueue.shift();
      if (task) {
        // Simulate Async DB Call with 200ms delay
        await new Promise(r => setTimeout(r, 200));
        
        const user = mockUsers[task.userId] || null;
        task.resolve(user);
      }
    }

    this.isProcessingQueue = false;
  }
}

export const UserService = new UserServiceClass();