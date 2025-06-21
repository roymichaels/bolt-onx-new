export interface Notification {
  id: string;
  type: string;
  title: string;
  content: string;
  /** Optional image related to the notification (post image, business logo, etc.) */
  image?: string | null;
  fromUser?: {
    username: string;
    fullName?: string;
    avatar?: string | null;
  };
  relatedId?: string;
  isRead: boolean;
  createdAt: string;
}
