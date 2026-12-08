import { reddit } from '@devvit/web/server';
import { pickNextDailyPuzzle, savePuzzleForPost } from './puzzleStore';

export const createPost = async () => {
  const puzzle = await pickNextDailyPuzzle();

  const post = await reddit.submitCustomPost({
    title: puzzle.title,
    postData: {
      puzzleNumber: puzzle.puzzleNumber,
      puzzleId: puzzle.id,
      title: puzzle.title,
      clue: puzzle.clue,
      initialLabHand: puzzle.initialLabHand.map((card) => ({
        color: card.color,
        shape: card.shape,
        number: card.number,
      })),
    },
  });

  await savePuzzleForPost(post.id, puzzle);
  return post;
};
