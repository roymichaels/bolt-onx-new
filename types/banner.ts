export interface Banner {
  id: string;
  userId: string;
  content: string;
  mediaUrl?: string;
  createdAt: string;
  expiresAt: string;
  viewsCount: number;
}
