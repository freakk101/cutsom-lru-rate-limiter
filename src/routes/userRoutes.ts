import { Router, Request, Response } from 'express';
import { UserService } from '../services/UserService';
import { mockUsers } from '../data/mockUsers';

const router = Router();

router.post('/', (req: Request, res: Response) => {
  const { name, email } = req.body;
  
  if (!name || !email) {
    res.status(400).json({ error: 'Name and email are required' });
    return;
  }

  // Calculate new ID
  const existingIds = Object.keys(mockUsers).map(id => parseInt(id, 10));
  const newId = existingIds.length > 0 ? Math.max(...existingIds) + 1 : 1;

  const newUser = { id: newId, name, email };
  mockUsers[newId] = newUser;
  
  // Cache the new user immediately
  UserService.cache.set(newId, newUser);

  res.status(201).json(newUser);
});

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.params.id as string, 10);
    
    if (isNaN(userId)) {
      res.status(400).json({ error: 'Invalid user ID format' });
      return;
    }

    const user = await UserService.getUser(userId);

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json(user);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;