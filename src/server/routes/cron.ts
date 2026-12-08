import { Hono } from 'hono';
import { context, redis } from '@devvit/web/server';
import { createPost } from '../core/post';
import { getUtcDateKey } from '../core/puzzleStore';

export const cron = new Hono();

cron.post('/daily-post', async (c) => {
  const todayUtc = getUtcDateKey();
  const dedupeKey = `cryptichand:cron:posted:${todayUtc}`;

  try {
    const alreadyPosted = await redis.get(dedupeKey);
    if (alreadyPosted) {
      return c.json(
        {
          status: 'skipped',
          message: `Daily puzzle already posted for ${todayUtc} (post ${alreadyPosted})`,
        },
        200
      );
    }

    const post = await createPost();
    await redis.set(dedupeKey, post.id);

    return c.json(
      {
        status: 'success',
        message: `Posted daily puzzle in r/${context.subredditName} (${post.id})`,
        postId: post.id,
      },
      200
    );
  } catch (error) {
    console.error('Error in daily-post cron:', error);
    return c.json(
      {
        status: 'error',
        message:
          error instanceof Error ? error.message : 'Failed to post daily puzzle',
      },
      500
    );
  }
});
