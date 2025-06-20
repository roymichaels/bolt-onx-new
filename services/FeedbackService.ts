import { gun } from '@/services/gun';
import { generateId } from '@/utils/helpers';

export interface Feedback {
  id: string;
  username: string;
  message: string;
  createdAt: string;
}

export class FeedbackService {
  static async submitFeedback(username: string, message: string): Promise<Feedback> {
    const feedback: Feedback = {
      id: generateId(),
      username,
      message,
      createdAt: new Date().toISOString(),
    };
    gun.get('onx_feedback').get(feedback.id).put(feedback);
    return feedback;
  }
}
