export interface KYCVerification {
  id: string;
  userId: string;
  status: 'unverified' | 'pending' | 'verified' | 'premium' | 'banned';
  verificationLevel: number; // 0-5 scale
  submittedAt: string;
  verifiedAt?: string;
  expiresAt?: string;
  verifiedBy?: string;
  documents: {
    type: 'id' | 'address' | 'age' | 'photo';
    url: string;
    status: 'pending' | 'approved' | 'rejected';
  }[];
  rejectionReason?: string;
}

export interface UserReputation {
  userId: string;
  overallScore: number; // 0-100
  businessScores: Record<string, number>; // businessId -> score
  totalTransactions: number;
  successfulTransactions: number;
  disputeCount: number;
  flags: string[];
  lastActivity: string;
  createdAt: string;
  updatedAt: string;
}

export interface CrossBusinessActivity {
  id: string;
  userId: string;
  businessId: string;
  activityType: 'purchase' | 'review' | 'message' | 'visit' | 'signup';
  activityData: Record<string, any>;
  timestamp: string;
  reputationImpact: number; // -10 to +10
}

export interface BusinessToken {
  id: string;
  userId: string;
  businessId: string;
  issuedAt: string;
  expiresAt: string;
}
