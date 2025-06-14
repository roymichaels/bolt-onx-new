import { gun } from '@/services/gun';
import { generateId } from '@/utils/helpers';
import { Business, BusinessPost, BusinessReview, BusinessFollower } from '@/types/business';
import { seaService } from '@/services/sea';

export class BusinessService {
  // Business CRUD Operations
  static async createBusiness(businessData: Partial<Business>): Promise<Business> {
    const business: Business = {
      id: generateId(),
      name: businessData.name!,
      description: businessData.description!,
      category: businessData.category!,
      logo: businessData.logo,
      banner: businessData.banner,
      website: businessData.website,
      email: businessData.email,
      phone: businessData.phone,
      address: businessData.address,
      socialMedia: businessData.socialMedia,
      
      ownerId: businessData.ownerId!,
      ownerName: businessData.ownerName!,
      businessType: businessData.businessType || 'other',
      tags: businessData.tags || [],
      
      isOnline: businessData.isOnline || true,
      acceptsOrders: businessData.acceptsOrders || false,
      hasDelivery: businessData.hasDelivery || false,
      operatingHours: businessData.operatingHours || this.getDefaultOperatingHours(),
      
      followersCount: 0,
      postsCount: 0,
      productsCount: 0,
      reviewsCount: 0,
      averageRating: 0,
      
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isVerified: false,
      isActive: true,
      
      settings: {
        allowReviews: true,
        allowMessages: true,
        showContactInfo: true,
        requireApprovalForPosts: false,
        ...businessData.settings,
      },
    };

    // Store business data with encryption for sensitive info
    const publicData = { ...business };
    const sensitiveData = {
      email: business.email,
      phone: business.phone,
      address: business.address,
    };

    // Encrypt sensitive data
    const encryptedSensitiveData = await seaService.encryptSensitiveUserData(
      sensitiveData, 
      business.ownerId
    );

    // Store public data
    gun.get('onx_businesses').get(business.id).put({
      ...publicData,
      encryptedData: encryptedSensitiveData,
    });

    // Add to owner's business list
    gun.get('onx_user_businesses').get(business.ownerId).get(business.id).put({
      businessId: business.id,
      role: 'owner',
      createdAt: business.createdAt,
    });

    // Update business count for category
    gun.get('onx_business_categories').get(business.category).once((categoryData) => {
      const count = (categoryData?.count || 0) + 1;
      gun.get('onx_business_categories').get(business.category).put({
        name: business.category,
        count,
        updatedAt: new Date().toISOString(),
      });
    });

    console.log('BusinessService: Created business:', business.name, 'with ID:', business.id);
    return business;
  }

  static async getBusiness(businessId: string): Promise<Business | null> {
    return new Promise((resolve) => {
      let timeoutId: NodeJS.Timeout;
      let hasResolved = false;
      
      const handleBusinessData = async (businessData: any) => {
        if (hasResolved) return;
        clearTimeout(timeoutId);
        hasResolved = true;
        
        if (!businessData) {
          console.log('BusinessService: Business not found:', businessId);
          resolve(null);
          return;
        }

        console.log('BusinessService: Found business:', businessData.name);
        
        // Decrypt sensitive data if available
        let decryptedData = {};
        if (businessData.encryptedData) {
          decryptedData = await seaService.decryptSensitiveUserData(
            businessData.encryptedData,
            businessData.ownerId
          ) || {};
        }

        const business = {
          ...businessData,
          ...decryptedData,
          id: businessId,
        };

        delete business.encryptedData;
        resolve(business);
      };

      gun.get('onx_businesses').get(businessId).once(handleBusinessData);
      
      // Set timeout to resolve with null if no data is found
      timeoutId = setTimeout(() => {
        if (!hasResolved) {
          console.log('BusinessService: Timeout getting business:', businessId);
          hasResolved = true;
          resolve(null);
        }
      }, 5000);
    });
  }

  static async updateBusiness(businessId: string, updates: Partial<Business>): Promise<void> {
    const updatedData = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    // Handle sensitive data encryption
    if (updates.email || updates.phone || updates.address) {
      const business = await this.getBusiness(businessId);
      if (business) {
        const sensitiveData = {
          email: updates.email || business.email,
          phone: updates.phone || business.phone,
          address: updates.address || business.address,
        };

        const encryptedSensitiveData = await seaService.encryptSensitiveUserData(
          sensitiveData,
          business.ownerId
        );

        updatedData.encryptedData = encryptedSensitiveData;
        delete updatedData.email;
        delete updatedData.phone;
        delete updatedData.address;
      }
    }

    gun.get('onx_businesses').get(businessId).put(updatedData);
    console.log('BusinessService: Updated business:', businessId);
  }

  static async getAllBusinesses(): Promise<Business[]> {
    return new Promise((resolve) => {
      const businesses: Business[] = [];
      
      gun.get('onx_businesses').map().once(async (businessData, businessId) => {
        if (businessData && businessData.isActive) {
          // Only include public data for listing
          const publicBusiness = {
            ...businessData,
            id: businessId,
          };
          delete publicBusiness.encryptedData;
          businesses.push(publicBusiness);
        }
      });

      setTimeout(() => {
        console.log('BusinessService: Found businesses:', businesses.length);
        resolve(businesses.sort((a, b) => 
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ));
      }, 1000);
    });
  }

  static async getUserBusinesses(userId: string): Promise<Business[]> {
    return new Promise((resolve) => {
      const businesses: Business[] = [];
      let timeoutId: NodeJS.Timeout;
      
      console.log('BusinessService: Getting businesses for user:', userId);
      
      gun.get('onx_user_businesses').get(userId).map().once((businessRef, businessId) => {
        if (businessRef) {
          console.log('BusinessService: Found business reference:', businessId);
          
          gun.get('onx_businesses').get(businessId).once(async (businessData) => {
            if (businessData) {
              console.log('BusinessService: Found business data:', businessData.name);
              
              // Decrypt sensitive data for owner
              let decryptedData = {};
              if (businessData.encryptedData) {
                decryptedData = await seaService.decryptSensitiveUserData(
                  businessData.encryptedData,
                  userId
                ) || {};
              }

              const business = {
                ...businessData,
                ...decryptedData,
                id: businessId,
              };
              delete business.encryptedData;
              businesses.push(business);
            }
          });
        }
      });

      // Set timeout to resolve with current businesses after a delay
      timeoutId = setTimeout(() => {
        console.log('BusinessService: Resolving with businesses:', businesses.length);
        resolve(businesses.sort((a, b) => 
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ));
      }, 2000);
    });
  }

  // Business Posts
  static async createBusinessPost(postData: Partial<BusinessPost>): Promise<BusinessPost> {
    const post: BusinessPost = {
      id: generateId(),
      businessId: postData.businessId!,
      type: postData.type || 'announcement',
      title: postData.title!,
      content: postData.content!,
      images: postData.images || [],
      price: postData.price,
      currency: postData.currency || 'USD',
      productDetails: postData.productDetails,
      eventDetails: postData.eventDetails,
      
      likesCount: 0,
      commentsCount: 0,
      sharesCount: 0,
      viewsCount: 0,
      
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isPromoted: false,
      isFeatured: false,
      tags: postData.tags || [],
    };

    gun.get('onx_business_posts').get(post.businessId).get(post.id).put(post);
    console.log('BusinessService: Created post for business:', post.businessId);

    // Update business post count
    gun.get('onx_businesses').get(post.businessId).get('postsCount').once((count) => {
      gun.get('onx_businesses').get(post.businessId).get('postsCount').put((count || 0) + 1);
    });

    return post;
  }

  static async getBusinessPosts(businessId: string): Promise<BusinessPost[]> {
    return new Promise((resolve) => {
      const posts: BusinessPost[] = [];
      
      gun.get('onx_business_posts').get(businessId).map().once((postData, postId) => {
        if (postData) {
          posts.push({ ...postData, id: postId });
        }
      });

      setTimeout(() => {
        console.log('BusinessService: Found posts for business:', businessId, posts.length);
        resolve(posts.sort((a, b) => 
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ));
      }, 500);
    });
  }

  // Business Reviews
  static async createBusinessReview(reviewData: Partial<BusinessReview>): Promise<BusinessReview> {
    const review: BusinessReview = {
      id: generateId(),
      businessId: reviewData.businessId!,
      userId: reviewData.userId!,
      userName: reviewData.userName!,
      userAvatar: reviewData.userAvatar,
      rating: reviewData.rating!,
      title: reviewData.title!,
      content: reviewData.content!,
      images: reviewData.images || [],
      
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isVerified: false,
      
      helpfulCount: 0,
      isHelpful: false,
    };

    gun.get('onx_business_reviews').get(review.businessId).get(review.id).put(review);
    console.log('BusinessService: Created review for business:', review.businessId);

    // Update business review stats
    this.updateBusinessReviewStats(review.businessId);

    return review;
  }

  static async getBusinessReviews(businessId: string): Promise<BusinessReview[]> {
    return new Promise((resolve) => {
      const reviews: BusinessReview[] = [];
      
      gun.get('onx_business_reviews').get(businessId).map().once((reviewData, reviewId) => {
        if (reviewData) {
          reviews.push({ ...reviewData, id: reviewId });
        }
      });

      setTimeout(() => {
        console.log('BusinessService: Found reviews for business:', businessId, reviews.length);
        resolve(reviews.sort((a, b) => 
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ));
      }, 500);
    });
  }

  // Business Following
  static async followBusiness(businessId: string, userId: string): Promise<void> {
    const follower: BusinessFollower = {
      businessId,
      userId,
      followedAt: new Date().toISOString(),
      isNotificationsEnabled: true,
    };

    gun.get('onx_business_followers').get(businessId).get(userId).put(follower);
    console.log('BusinessService: User followed business:', businessId, userId);

    // Update follower count
    gun.get('onx_businesses').get(businessId).get('followersCount').once((count) => {
      gun.get('onx_businesses').get(businessId).get('followersCount').put((count || 0) + 1);
    });
  }

  static async unfollowBusiness(businessId: string, userId: string): Promise<void> {
    gun.get('onx_business_followers').get(businessId).get(userId).put(null);
    console.log('BusinessService: User unfollowed business:', businessId, userId);

    // Update follower count
    gun.get('onx_businesses').get(businessId).get('followersCount').once((count) => {
      gun.get('onx_businesses').get(businessId).get('followersCount').put(Math.max(0, (count || 0) - 1));
    });
  }

  static async isFollowingBusiness(businessId: string, userId: string): Promise<boolean> {
    return new Promise((resolve) => {
      gun.get('onx_business_followers').get(businessId).get(userId).once((followerData) => {
        resolve(!!followerData);
      });
    });
  }

  // Utility Methods
  private static getDefaultOperatingHours() {
    const defaultHours = {
      open: '09:00',
      close: '17:00',
      isOpen: true,
    };

    return {
      monday: defaultHours,
      tuesday: defaultHours,
      wednesday: defaultHours,
      thursday: defaultHours,
      friday: defaultHours,
      saturday: { ...defaultHours, open: '10:00', close: '16:00' },
      sunday: { ...defaultHours, isOpen: false },
    };
  }

  private static async updateBusinessReviewStats(businessId: string): Promise<void> {
    const reviews = await this.getBusinessReviews(businessId);
    const reviewsCount = reviews.length;
    const averageRating = reviewsCount > 0 
      ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviewsCount 
      : 0;

    gun.get('onx_businesses').get(businessId).put({
      reviewsCount,
      averageRating: Math.round(averageRating * 10) / 10, // Round to 1 decimal
      updatedAt: new Date().toISOString(),
    });
    
    console.log('BusinessService: Updated review stats for business:', businessId, 
      'reviews:', reviewsCount, 'rating:', Math.round(averageRating * 10) / 10);
  }

  // Real-time listeners
  static onBusinessUpdate(businessId: string, callback: (business: Business) => void): () => void {
    const listener = gun.get('onx_businesses').get(businessId).on(callback);
    return () => listener.off();
  }

  static onBusinessPosts(businessId: string, callback: (post: BusinessPost) => void): () => void {
    const listener = gun.get('onx_business_posts').get(businessId).map().on((postData, postId) => {
      if (postData) {
        callback({ ...postData, id: postId });
      }
    });
    return () => listener.off();
  }
}