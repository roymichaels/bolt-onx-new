export const getChatId = (user1: string, user2: string) => {
  return [user1, user2].sort().join('_');
};

export const filterExpired = <T extends { selfDestructAt?: number }>(m: T) => {
  return !m.selfDestructAt || m.selfDestructAt > Date.now();
};

export function formatChatTime(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffInDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
  if (diffInDays === 0) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } else if (diffInDays === 1) {
    return 'Yesterday';
  } else if (diffInDays < 7) {
    return date.toLocaleDateString([], { weekday: 'short' });
  } else {
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }
}

