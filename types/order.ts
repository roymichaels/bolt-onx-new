export interface Order {
  id: string;
  userId: string;
  businessId: string;
  businessName: string;
  amount: number;
  status: 'pending' | 'processing' | 'completed' | 'cancelled';
  items: number;
  createdAt: string;
}
