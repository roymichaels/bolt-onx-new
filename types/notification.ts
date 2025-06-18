export interface Notification {
  id: string;
  type: string;
  title: string;
  content: string;
  fromUser?: {
    username: string;
    fullName?: string;
    avatar?: string | null;
  };
  relatedId?: string;
  isRead: boolean;
  createdAt: string;
}
