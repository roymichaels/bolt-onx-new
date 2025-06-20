import express, { Request, Response } from 'express';
import { BotService } from './BotService.ts';

export function createBotsRouter() {
  const router = express.Router();
  router.use(express.json());

  router.post('/auth', async (req: Request, res: Response) => {
    const { token } = req.body || {};
    const bot = await BotService.authenticate(token);
    if (!bot) return res.status(401).json({ success: false });
    return res.json({
      success: true,
      name: bot.name,
      permissions: bot.permissions,
    });
  });

  router.post('/post', async (req: Request, res: Response) => {
    const { token, content } = req.body || {};
    const ok = await BotService.post(token, content);
    if (!ok) return res.status(401).json({ success: false });
    return res.json({ success: true });
  });

  return router;
}
