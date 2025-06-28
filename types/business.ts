export interface Business {
  id: string;
  tenantId: string;
  /** Unique handle for URL paths */
  slug: string;
  name: string;
  description: string;
  category: string;
  logo?: string;
  banner?: string;
  /** Hex or rgb color values used for theming */
  primaryColor?: string;
  secondaryColor?: string;
  themeColor?: string;
  website?: string;
  phone?: string;
  address?: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  socialMedia?: {
    facebook?: string;
    instagram?: string;
    twitter?: string;
    linkedin?: string;
  };

  // Business Details
  ownerId: string;
  ownerName: string;
  businessType:
    | 'retail'
    | 'service'
    | 'producer'
    | 'delivery'
    | 'education'
    | 'wellness'
    | 'other';
  tags: string[];
  chatRepresentatives?: string[];

  // Store Features
  isOnline: boolean;
  acceptsOrders: boolean;
  hasDelivery: boolean;
  operatingHours: {
    [key: string]: {
      open: string;
      close: string;
      isOpen: boolean;
    };
  };

  // Statistics
  followersCount: number;
  postsCount: number;
  productsCount: number;
  reviewsCount: number;
  averageRating: number;

  // Metadata
  createdAt: string;
  updatedAt: string;
  isVerified: boolean;
  isActive: boolean;
  // Subscription
  setupPaid: boolean;
  subscriptionStatus: 'active' | 'past_due' | 'canceled';
  nextPaymentDue?: string;

  // Store Settings
  settings: {
    allowReviews: boolean;
    allowMessages: boolean;
    showContactInfo: boolean;
    requireApprovalForPosts: boolean;
  };
}

export interface BusinessPost {
  id: string;
  businessId: string;
  tenantId: string;
  type: 'announcement' | 'product' | 'service' | 'event' | 'promotion';
  title: string;
  content: string;
  images?: string[];
  price?: number;
  currency?: string;

  // Product/Service specific
  productDetails?: {
    sku?: string;
    category: string;
    inStock: boolean;
    quantity?: number;
    specifications?: { [key: string]: string };
  };

  // Event specific
  eventDetails?: {
    startDate: string;
    endDate: string;
    location: string;
    ticketPrice?: number;
    maxAttendees?: number;
  };

  // Engagement
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  viewsCount: number;

  // Metadata
  createdAt: string;
  updatedAt: string;
  isPromoted: boolean;
  isFeatured: boolean;
  tags: string[];
}
export interface BusinessCategory {
  id: string;
  businessId: string;
  name: string;
  parentId?: string;
  label?: string; // <— add this if your UI uses `c.label`
  createdAt: string;
}

export interface BusinessProduct {
  id: string;
  businessId: string;
  tenantId: string;
  name: string;
  description: string;
  price: number;
  images: string[];
  categoryId?: string;
  tags?: string[];
  /** If true, only verified users can view this product */
  verifiedOnly?: boolean;
  isAvailable: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BusinessReview {
  id: string;
  businessId: string;
  tenantId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  rating: number; // 1-5 stars
  title: string;
  content: string;
  images?: string[];

  // Metadata
  createdAt: string;
  updatedAt: string;
  isVerified: boolean;

  // Interaction
  helpfulCount: number;
  isHelpful: boolean; // for current user
}

export interface BusinessFollower {
  businessId: string;
  tenantId: string;
  userId: string;
  followedAt: string;
  isNotificationsEnabled: boolean;
}

export interface BusinessCrossPromotion {
  id: string;
  sourceBusinessId: string;
  targetBusinessId: string;
  createdAt: string;
}
