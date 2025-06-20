import { FeedbackService } from '../FeedbackService';
import { __resetStore, __getStore } from '../test-utils/mockGun';

jest.mock('../gun', () => require('../test-utils/mockGun'));

beforeEach(() => {
  __resetStore();
});

describe('FeedbackService', () => {
  it('stores feedback in gun', async () => {
    await FeedbackService.submitFeedback('john', 'Great app');
    const store = __getStore();
    const entries = Object.values(store.onx_feedback || {});
    expect(entries.length).toBe(1);
    expect(entries[0].username).toBe('john');
    expect(entries[0].message).toBe('Great app');
  });

  it('lists all feedback entries', async () => {
    await FeedbackService.submitFeedback('john', 'Great app');
    await FeedbackService.submitFeedback('jane', 'Needs improvement');
    const list = await FeedbackService.listFeedback();
    const usernames = list.map((f) => f.username).sort();
    expect(usernames).toEqual(['jane', 'john']);
    expect(list.length).toBe(2);
  });
});
