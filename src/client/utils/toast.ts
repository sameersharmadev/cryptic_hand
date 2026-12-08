import { showToast } from '@devvit/web/client';

export const notifyToast = (
  message: string,
  onFallback?: (msg: string) => void
): void => {
  try {
    showToast(message);
  } catch {
    // Ignore when running outside Devvit iframe
  }
  if (onFallback) {
    onFallback(message);
  }
};
