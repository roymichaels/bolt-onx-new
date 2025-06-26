import { generateId } from '@/utils/helpers';

export interface Feedback {
  id: string;
  username: string;
  message: string;
  createdAt: string;
}

export class FeedbackService {
  static async submitFeedback(
    username: string,
    message: string,
  ): Promise<Feedback> {
    const feedback: Feedback = {
      id: generateId(),
      username,
      message,
      createdAt: new Date().toISOString(),
    };
    return feedback;
  }

  static async listFeedback(): Promise<Feedback[]> {
    return new Promise((resolve) => {
      const feedbackList: Feedback[] = [];
        .get('onx_feedback')
        .map()
        .once((data, key) => {
          if (data) {
            feedbackList.push({
              id: key,
              username: data.username,
              message: data.message,
              createdAt: data.createdAt,
            });
          }
        });
      setTimeout(() => {
        feedbackList.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
        resolve(feedbackList);
      }, 10);
    });
  }
}
