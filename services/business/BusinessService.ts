import { gun } from '@/services/gun';
import {
  generateId,
  generateSlug,
  removeUndefinedFields as importedRemoveUndefinedFields,
} from '@/utils/helpers';
import {
  Business,
  BusinessPost,
  BusinessReview,
  BusinessFollower,
  BusinessCategory,
  BusinessProduct,
} from '@/types/business';
import { KYCService } from '@/services/kyc/KYCService';
import { AuthService } from '@/services/auth';
import { TenantService } from '@/services/tenant/TenantService';
import { seaService } from '@/services/sea';

import { loggingService } from '@/services/logging';
import { eventEmitter } from '@/utils';
import { isFeatureEnabled } from '@/config/features';
import { putWithAck } from '@/utils/gunHelpers';
import { NotificationService } from '@/services/notifications/NotificationService';

// Remove keys with undefined values using helper if available
const removeUndefined = <T extends Record<string, any>>(obj: T): T => {
  if (typeof importedRemoveUndefinedFields === 'function') {
    return importedRemoveUndefinedFields(obj as any) as T;
  }
  return Object.entries(obj).reduce((acc, [key, value]) => {
    if (value !== undefined) {
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        (acc as any)[key] = removeUndefined(value as Record<string, any>);
      } else {
        (acc as any)[key] = value;
      }
    }
    return acc as T;
  }, {} as T);
};

export class BusinessService {
  static readonly SETUP_COST = 1500;
  static readonly MONTHLY_COST = 500;

  // Business CRUD Operations
  static async createBusiness(
    businessData: Partial<Business>,
  ): Promise<Business> {
    loggingService.info(
      'BusinessService: Creating business with data:',
      businessData.name,
    );

    if (businessData.ownerId) {
      await KYCService.ensureVerified(businessData.ownerId);
    }

    const business: Business = {
      id: generateId(),
      tenantId: TenantService.getCurrentTenantId(),
      slug: businessData.slug
        ? generateSlug(businessData.slug)
        : generateSlug(businessData.name!),
      name: businessData.name!,
      description: businessData.description!,
      category: businessData.category!,
      logo: businessData.logo,
      banner: businessData.banner,
      primaryColor: businessData.primaryColor,
      secondaryColor: businessData.secondaryColor,
      themeColor: businessData.themeColor,
      website: businessData.website,
      phone: businessData.phone,
      address: businessData.address,
      socialMedia: businessData.socialMedia,

      ownerId: businessData.ownerId!,
      ownerName: businessData.ownerName!,
      businessType: businessData.businessType || 'other',
      tags: businessData.tags || [],
      chatRepresentatives: businessData.chatRepresentatives || [],

      isOnline: businessData.isOnline || true,
      acceptsOrders: businessData.acceptsOrders || false,
      hasDelivery: businessData.hasDelivery || false,
      operatingHours:
        businessData.operatingHours || this.getDefaultOperatingHours(),

      followersCount: 0,
      postsCount: 0,
      productsCount: 0,
      reviewsCount: 0,
      averageRating: 0,

      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isVerified: false,
      isActive: true,
      setupPaid: false,
      subscriptionStatus: 'active',
      nextPaymentDue: new Date(
        Date.now() + 30 * 24 * 60 * 60 * 1000,
      ).toISOString(),

      settings: {
        allowReviews: true,
        allowMessages: true,
        showContactInfo: true,
        requireApprovalForPosts: false,
        ...businessData.settings,
      },
    };

    const sanitizedBusiness: Business = removeUndefined(business);

    // Gun.js cannot store arrays directly. Separate them from the main object
    const { tags, chatRepresentatives, ...businessRecord } =
      sanitizedBusiness as any;

    loggingService.info(
      'BusinessService: Storing business in Gun.js:',
      business.id,
    );
    await putWithAck(
      gun.get(TenantService.dbKey('businesses')).get(business.id),
      businessRecord,
    );

    // Store tags individually
    if (tags && tags.length > 0) {
      tags.forEach((tag: string, index: number) => {
        gun
          .get(TenantService.dbKey('businesses'))
          .get(business.id)
          .get('tags')
          .get(index.toString())
          .put(tag);
      });
    }

    // Store chat representatives individually
    if (chatRepresentatives && chatRepresentatives.length > 0) {
      chatRepresentatives.forEach((rep: string, index: number) => {
        gun
          .get(TenantService.dbKey('businesses'))
          .get(business.id)
          .get('chatRepresentatives')
          .get(index.toString())
          .put(rep);
      });
    }

    // Map slug to business ID for quick lookups
    gun
      .get(TenantService.dbKey('business_slugs'))
      .get(business.slug)
      .put(business.id);

    // Add to owner's business list
    loggingService.info(
      'BusinessService: Adding business to owner list:',
      business.ownerId,
    );
    await putWithAck(
      gun
        .get(TenantService.dbKey('user_businesses'))
        .get(business.ownerId)
        .get(business.id),
      {
        businessId: business.id,
        role: 'owner',
        createdAt: business.createdAt,
      },
    );

    // Update business count for category
    gun
      .get('onx_business_categories')
      .get(sanitizedBusiness.category)
      .once((categoryData) => {
        const count = (categoryData?.count || 0) + 1;
        gun.get('onx_business_categories').get(sanitizedBusiness.category).put({
          name: sanitizedBusiness.category,
          count,
          updatedAt: new Date().toISOString(),
        });
      });

    loggingService.info(
      'BusinessService: Business created successfully:',
      business.id,
    );
    return sanitizedBusiness;
  }

  static async getBusiness(identifier: string): Promise<Business | null> {
    loggingService.info('BusinessService: Getting business:', identifier);

    return new Promise(async (resolve) => {
      // If identifier is not an ID, try lookup via slug mapping
      let id = identifier;
      const idNode = await new Promise<string | null>((res) => {
        gun
          .get(TenantService.dbKey('business_slugs'))
          .get(identifier)
          .once((val) => res(val || null));
      });
      if (idNode) id = idNode;

      gun
        .get(TenantService.dbKey('businesses'))
        .get(id)
        .once((businessData) => {
          console.log(
            'BusinessService: Business data received:',
            businessData ? 'found' : 'not found',
          );

          if (!businessData) {
            resolve(null);
            return;
          }

          const business: Business = {
            ...businessData,
            id,
            tags: [],
            chatRepresentatives: [],
          } as Business;

          gun
            .get(TenantService.dbKey('businesses'))
            .get(id)
            .get('tags')
            .map()
            .once((tag) => {
              if (tag && typeof tag === 'string') {
                business.tags.push(tag);
              }
            });

          gun
            .get(TenantService.dbKey('businesses'))
            .get(id)
            .get('chatRepresentatives')
            .map()
            .once((rep) => {
              if (rep && typeof rep === 'string') {
                business.chatRepresentatives!.push(rep);
              }
            });

          setTimeout(() => resolve(business), 300);
        });
    });
  }

  static async updateBusiness(
    businessId: string,
    updates: Partial<Business>,
  ): Promise<void> {
    const updatedData = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    const sanitizedUpdates: Partial<Business> = removeUndefined(updatedData);

    await putWithAck(
      gun.get(TenantService.dbKey('businesses')).get(businessId),
      sanitizedUpdates,
    );
  }

  static async getAllBusinesses(): Promise<Business[]> {
    return new Promise((resolve) => {
      const businesses: Business[] = [];

      gun
        .get(TenantService.dbKey('businesses'))
        .map()
        .once((businessData, businessId) => {
          if (businessData && businessData.isActive) {
            const biz: Business = {
              ...businessData,
              id: businessId,
              tags: [],
              chatRepresentatives: [],
            } as Business;

            gun
              .get(TenantService.dbKey('businesses'))
              .get(businessId)
              .get('tags')
              .map()
              .once((tag) => {
                if (tag && typeof tag === 'string') {
                  biz.tags.push(tag);
                }
              });

            gun
              .get(TenantService.dbKey('businesses'))
              .get(businessId)
              .get('chatRepresentatives')
              .map()
              .once((rep) => {
                if (rep && typeof rep === 'string') {
                  biz.chatRepresentatives!.push(rep);
                }
              });

            businesses.push(biz);
          }
        });

      setTimeout(() => {
        resolve(
          businesses.sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
          ),
        );
      }, 500);
    });
  }

  static async getChatRepresentatives(businessId: string): Promise<string[]> {
    return new Promise((resolve) => {
      const reps: string[] = [];
      gun
        .get(TenantService.dbKey('businesses'))
        .get(businessId)
        .get('chatRepresentatives')
        .map()
        .once((rep) => {
          if (rep && typeof rep === 'string') {
            reps.push(rep);
          }
        });

      setTimeout(() => resolve(reps), 300);
    });
  }

  static async getUserBusinesses(userId: string): Promise<Business[]> {
    loggingService.info(
      'BusinessService: Getting businesses for user:',
      userId,
    );

    return new Promise((resolve) => {
      const businesses: Business[] = [];
      const businessIds = new Set<string>();

      // First get all business IDs owned by the user
      gun
        .get(TenantService.dbKey('user_businesses'))
        .get(userId)
        .map()
        .once((businessRef, businessId) => {
          if (businessRef) {
            businessIds.add(businessId);
          }
        });

      // Wait a bit for all business IDs to be collected
      setTimeout(() => {
        loggingService.info(
          'BusinessService: Found business IDs:',
          Array.from(businessIds),
        );

        // If no businesses found, resolve with empty array
        if (businessIds.size === 0) {
          resolve([]);
          return;
        }

        // For each business ID, get the business data
        let loadedCount = 0;
        businessIds.forEach((businessId) => {
          gun
            .get(TenantService.dbKey('businesses'))
            .get(businessId)
            .once((businessData) => {
              loadedCount++;

              if (businessData) {
                const biz: Business = {
                  ...businessData,
                  id: businessId,
                  tags: [],
                  chatRepresentatives: [],
                } as Business;

                gun
                  .get(TenantService.dbKey('businesses'))
                  .get(businessId)
                  .get('tags')
                  .map()
                  .once((tag) => {
                    if (tag && typeof tag === 'string') {
                      biz.tags.push(tag);
                    }
                  });

                gun
                  .get(TenantService.dbKey('businesses'))
                  .get(businessId)
                  .get('chatRepresentatives')
                  .map()
                  .once((rep) => {
                    if (rep && typeof rep === 'string') {
                      biz.chatRepresentatives!.push(rep);
                    }
                  });

                businesses.push(biz);
              }

              // When all businesses are loaded, resolve
              if (loadedCount === businessIds.size) {
                loggingService.info(
                  'BusinessService: Loaded all businesses:',
                  businesses.length,
                );
                resolve(
                  businesses.sort(
                    (a, b) =>
                      new Date(b.createdAt).getTime() -
                      new Date(a.createdAt).getTime(),
                  ),
                );
              }
            });
        });

        // Failsafe: if some businesses don't load, resolve after a timeout
        setTimeout(() => {
          if (businesses.length < businessIds.size) {
            loggingService.info(
              'BusinessService: Timeout reached, resolving with partial data:',
              businesses.length,
            );
            resolve(
              businesses.sort(
                (a, b) =>
                  new Date(b.createdAt).getTime() -
                  new Date(a.createdAt).getTime(),
              ),
            );
          }
        }, 1000);
      }, 300);
    });
  }

  static async getBusinessesFollowedByUser(
    userId: string,
  ): Promise<Business[]> {
    return new Promise((resolve) => {
      const businessIds = new Set<string>();
      gun
        .get('onx_business_followers')
        .map()
        .once((_, bizId) => {
          gun
            .get('onx_business_followers')
            .get(bizId)
            .get(userId)
            .once((followData) => {
              if (followData) {
                businessIds.add(bizId);
              }
            });
        });

      setTimeout(() => {
        if (businessIds.size === 0) {
          resolve([]);
          return;
        }

        const businesses: Business[] = [];
        let loaded = 0;
        businessIds.forEach((bizId) => {
          gun
            .get(TenantService.dbKey('businesses'))
            .get(bizId)
            .once((bizData) => {
              loaded++;
              if (bizData) {
                businesses.push({ ...bizData, id: bizId } as Business);
              }
              if (loaded === businessIds.size) {
                resolve(
                  businesses.sort(
                    (a, b) =>
                      new Date(b.createdAt).getTime() -
                      new Date(a.createdAt).getTime(),
                  ),
                );
              }
            });
        });

        setTimeout(() => {
          if (businesses.length < businessIds.size) {
            resolve(
              businesses.sort(
                (a, b) =>
                  new Date(b.createdAt).getTime() -
                  new Date(a.createdAt).getTime(),
              ),
            );
          }
        }, 1000);
      }, 300);
    });
  }

  static async getFollowedBusinessPosts(
    userId: string,
  ): Promise<BusinessPost[]> {
    const businesses = await this.getBusinessesFollowedByUser(userId);
    const postsArrays = await Promise.all(
      businesses.map((b) => this.getBusinessPosts(b.id)),
    );
    return postsArrays.flat();
  }

  static async getFollowedBusinessProducts(
    userId: string,
  ): Promise<BusinessProduct[]> {
    const businesses = await this.getBusinessesFollowedByUser(userId);
    const prodArrays = await Promise.all(
      businesses.map((b) => this.getBusinessProducts(b.id)),
    );
    return prodArrays.flat();
  }

  static async getUserBusinessProducts(
    userId: string,
  ): Promise<BusinessProduct[]> {
    const businesses = await this.getUserBusinesses(userId);
    const prodArrays = await Promise.all(
      businesses.map((b) => this.getBusinessProducts(b.id)),
    );
    return prodArrays.flat();
  }

  static async getAdminBusinesses(): Promise<Business[]> {
    const all = await this.getAllBusinesses();
    const admins: Business[] = [];

    for (const biz of all) {
      if (!biz.ownerId) continue;
      const roleData = await new Promise<any>((resolve) => {
        gun.get('onx_admin_roles').get(biz.ownerId!).once(resolve);
      });
      if (!roleData || !roleData.role) continue;

      let role: string | null = null;
      try {
        role = await seaService.decryptSensitiveUserData(
          roleData.role,
          biz.ownerId!,
        );
      } catch (err) {
        role = roleData.role;
      }

      if (role && (role === 'internal_admin' || role.includes('admin'))) {
        admins.push(biz);
      }
    }

    return admins;
  }

  // Business Posts
  static async createBusinessPost(
    postData: Partial<BusinessPost>,
  ): Promise<BusinessPost> {
    const post: BusinessPost = {
      id: generateId(),
      businessId: postData.businessId!,
      tenantId: TenantService.getCurrentTenantId(),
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

    const { images = [], tags = [], ...postRecord } = post;

    await putWithAck(
      gun.get('onx_business_posts').get(post.businessId).get(post.id),
      postRecord,
    );

    images.forEach((img, index) => {
      gun
        .get('onx_business_posts')
        .get(post.businessId)
        .get(post.id)
        .get('images')
        .get(index.toString())
        .put(img);
    });

    tags.forEach((tag: string, index: number) => {
      gun
        .get('onx_business_posts')
        .get(post.businessId)
        .get(post.id)
        .get('tags')
        .get(index.toString())
        .put(tag);
    });

    gun
      .get('onx_businesses')
      .get(post.businessId)
      .get('postsCount')
      .once((count) => {
        gun
          .get('onx_businesses')
          .get(post.businessId)
          .get('postsCount')
          .put((count || 0) + 1);
      });

    return post;
  }

  static async getBusinessPosts(businessId: string): Promise<BusinessPost[]> {
    return new Promise((resolve) => {
      const posts: BusinessPost[] = [];

      gun
        .get('onx_business_posts')
        .get(businessId)
        .map()
        .once((postData, postId) => {
          if (postData) {
            const post: BusinessPost = {
              ...postData,
              id: postId,
              images: [],
              tags: [],
            };

            gun
              .get('onx_business_posts')
              .get(businessId)
              .get(postId)
              .get('images')
              .map()
              .once((img) => {
                if (img && typeof img === 'string') {
                  post.images.push(img);
                }
              });

            gun
              .get('onx_business_posts')
              .get(businessId)
              .get(postId)
              .get('tags')
              .map()
              .once((tag) => {
                if (tag && typeof tag === 'string') {
                  post.tags!.push(tag);
                }
              });

            posts.push(post);
          }
        });

      setTimeout(() => {
        resolve(
          posts.sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
          ),
        );
      }, 500);
    });
  }

  static async deleteBusinessPost(
    businessId: string,
    postId: string,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        gun
          .get('onx_business_posts')
          .get(businessId)
          .get(postId)
          .once(async () => {
            try {
              await new Promise<void>((res, rej) => {
                gun
                  .get('onx_business_posts')
                  .get(businessId)
                  .get(postId)
                  .put(null, (ack: any) => {
                    ack.err ? rej(new Error(ack.err)) : res();
                  });
              });

              await new Promise<void>((res, rej) => {
                gun
                  .get('onx_business_posts')
                  .get(businessId)
                  .get(postId)
                  .get('images')
                  .put(null, (ack: any) => {
                    ack.err ? rej(new Error(ack.err)) : res();
                  });
              });

              await new Promise<void>((res, rej) => {
                gun
                  .get('onx_business_posts')
                  .get(businessId)
                  .get(postId)
                  .get('tags')
                  .put(null, (ack: any) => {
                    ack.err ? rej(new Error(ack.err)) : res();
                  });
              });

              gun
                .get('onx_businesses')
                .get(businessId)
                .get('postsCount')
                .once((count) => {
                  gun
                    .get('onx_businesses')
                    .get(businessId)
                    .get('postsCount')
                    .put(Math.max(0, (count || 0) - 1));
                });

              resolve();
            } catch (err) {
              reject(err);
            }
          });
      } catch (error) {
        reject(error);
      }
    });
  }

  // Business Categories
  static async createCategory(
    businessId: string,
    name: string,
    parentId?: string,
  ): Promise<BusinessCategory> {
    const category: BusinessCategory = removeUndefined({
      id: generateId(),
      businessId,
      name,
      parentId,
      createdAt: new Date().toISOString(),
    });

    await putWithAck(
      gun.get('onx_business_categories').get(businessId).get(category.id),
      category,
    );

    return category;
  }

  static async getCategories(businessId: string): Promise<BusinessCategory[]> {
    return new Promise((resolve) => {
      const cats: BusinessCategory[] = [];
      gun
        .get('onx_business_categories')
        .get(businessId)
        .map()
        .once((data, id) => {
          if (data) {
            cats.push({ ...(data as BusinessCategory), id });
          }
        });

      setTimeout(
        () =>
          resolve(
            cats.sort(
              (a, b) =>
                new Date(b.createdAt || 0).getTime() -
                new Date(a.createdAt || 0).getTime(),
            ),
          ),
        300,
      );
    });
  }

  static async deleteCategory(
    businessId: string,
    categoryId: string,
  ): Promise<void> {
    gun
      .get('onx_business_categories')
      .get(businessId)
      .get(categoryId)
      .put(null);
  }

  // Business Products
  static async createBusinessProduct(
    productData: Partial<BusinessProduct> & { businessSlug?: string },
  ): Promise<BusinessProduct> {
    const currentUser = await AuthService.getCurrentUser();
    if (
      !currentUser ||
      !['verified', 'premium'].includes(currentUser.kycStatus || '')
    ) {
      throw new Error('User must be verified to create products');
    }
    const product: BusinessProduct = {
      id: generateId(),
      businessId: productData.businessId!,
      tenantId: TenantService.getCurrentTenantId(),
      name: productData.name!,
      description: productData.description!,
      price: productData.price || 0,
      images: productData.images || [],
      categoryId: productData.categoryId || '',
      tags: productData.tags || [],
      verifiedOnly: productData.verifiedOnly,
      isAvailable: productData.isAvailable ?? true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const {
      images = [],
      tags = [],
      ...productRecord
    } = removeUndefined(product);

    // Store products under a consistent businessId key similar to posts
    const businessId = product.businessId;

    await putWithAck(
      gun.get('onx_business_products').get(businessId).get(product.id),
      productRecord,
    );

    images.forEach((img: string, index: number) => {
      gun
        .get('onx_business_products')
        .get(businessId)
        .get(product.id)
        .get('images')
        .get(index.toString())
        .put(img);
    });

    tags.forEach((tag: string, index: number) => {
      gun
        .get('onx_business_products')
        .get(businessId)
        .get(product.id)
        .get('tags')
        .get(index.toString())
        .put(tag);
    });

    gun
      .get('onx_businesses')
      .get(product.businessId)
      .get('productsCount')
      .once((count) => {
        gun
          .get('onx_businesses')
          .get(product.businessId)
          .get('productsCount')
          .put((count || 0) + 1);
      });

    eventEmitter.emit('businessProductCreated', product);

    return product;
  }

  static async getBusinessProducts(
    businessId: string,
  ): Promise<BusinessProduct[]> {
    return new Promise(async (resolve) => {
      const currentUser = await AuthService.getCurrentUser();
      const isVerified = ['verified', 'premium'].includes(
        currentUser?.kycStatus || '',
      );
      const products: BusinessProduct[] = [];
      gun
        .get('onx_business_products')
        .get(businessId)
        .map()
        .once((prodData, prodId) => {
          if (prodData) {
            const prod: BusinessProduct = {
              ...prodData,
              id: prodId,
              images: [],
              tags: [],
            };

            gun
              .get('onx_business_products')
              .get(businessId)
              .get(prodId)
              .get('images')
              .map()
              .once((img) => {
                if (img && typeof img === 'string') {
                  prod.images.push(img);
                }
              });

            gun
              .get('onx_business_products')
              .get(businessId)
              .get(prodId)
              .get('tags')
              .map()
              .once((tag) => {
                if (tag && typeof tag === 'string') {
                  prod.tags!.push(tag);
                }
              });

            if (!prod.verifiedOnly || isVerified) {
              products.push(prod);
            }
          }
        });

      setTimeout(() => {
        resolve(
          products.sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
          ),
        );
      }, 500);
    });
  }

  static async getBusinessProduct(
    businessId: string,
    productId: string,
  ): Promise<BusinessProduct | null> {
    return new Promise(async (resolve) => {
      const currentUser = await AuthService.getCurrentUser();
      const isVerified = ['verified', 'premium'].includes(
        currentUser?.kycStatus || '',
      );
      gun
        .get('onx_business_products')
        .get(businessId)
        .get(productId)
        .once((data) => {
          if (!data) {
            resolve(null);
            return;
          }

          const product: BusinessProduct = {
            ...data,
            id: productId,
            images: [],
            tags: [],
          };

          gun
            .get('onx_business_products')
            .get(businessId)
            .get(productId)
            .get('images')
            .map()
            .once((img) => {
              if (img && typeof img === 'string') {
                product.images.push(img);
              }
            });

          gun
            .get('onx_business_products')
            .get(businessId)
            .get(productId)
            .get('tags')
            .map()
            .once((tag) => {
              if (tag && typeof tag === 'string') {
                product.tags!.push(tag);
              }
            });

          if (product.verifiedOnly && !isVerified) {
            resolve(null);
            return;
          }

          setTimeout(() => resolve(product), 200);
        });
    });
  }

  static async updateBusinessProduct(
    businessId: string,
    productId: string,
    updates: Partial<BusinessProduct>,
  ): Promise<void> {
    const data = removeUndefined({
      ...updates,
      updatedAt: new Date().toISOString(),
    });

    const { images, tags, ...record } = data as Partial<BusinessProduct> & {
      images?: string[];
      tags?: string[];
    };

    if (Object.keys(record).length > 0) {
      await putWithAck(
        gun.get('onx_business_products').get(businessId).get(productId),
        record,
      );
    }

    if (images) {
      await new Promise<void>((res, rej) => {
        gun
          .get('onx_business_products')
          .get(businessId)
          .get(productId)
          .get('images')
          .put(null, (ack: any) => {
            ack.err ? rej(new Error(ack.err)) : res();
          });
      });
      images.forEach((img, idx) => {
        gun
          .get('onx_business_products')
          .get(businessId)
          .get(productId)
          .get('images')
          .get(idx.toString())
          .put(img);
      });
    }

    if (tags) {
      await new Promise<void>((res, rej) => {
        gun
          .get('onx_business_products')
          .get(businessId)
          .get(productId)
          .get('tags')
          .put(null, (ack: any) => {
            ack.err ? rej(new Error(ack.err)) : res();
          });
      });
      tags.forEach((tag, idx) => {
        gun
          .get('onx_business_products')
          .get(businessId)
          .get(productId)
          .get('tags')
          .get(idx.toString())
          .put(tag);
      });
    }
  }

  static async deleteBusinessProduct(
    businessId: string,
    productId: string,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        gun
          .get('onx_business_products')
          .get(businessId)
          .get(productId)
          .once(async () => {
            try {
              await new Promise<void>((res, rej) => {
                gun
                  .get('onx_business_products')
                  .get(businessId)
                  .get(productId)
                  .put(null, (ack: any) => {
                    ack.err ? rej(new Error(ack.err)) : res();
                  });
              });

              await new Promise<void>((res, rej) => {
                gun
                  .get('onx_business_products')
                  .get(businessId)
                  .get(productId)
                  .get('images')
                  .put(null, (ack: any) => {
                    ack.err ? rej(new Error(ack.err)) : res();
                  });
              });

              await new Promise<void>((res, rej) => {
                gun
                  .get('onx_business_products')
                  .get(businessId)
                  .get(productId)
                  .get('tags')
                  .put(null, (ack: any) => {
                    ack.err ? rej(new Error(ack.err)) : res();
                  });
              });

              gun
                .get('onx_businesses')
                .get(businessId)
                .get('productsCount')
                .once((count) => {
                  gun
                    .get('onx_businesses')
                    .get(businessId)
                    .get('productsCount')
                    .put(Math.max(0, (count || 0) - 1));
                });

              resolve();
            } catch (err) {
              reject(err);
            }
          });
      } catch (error) {
        reject(error);
      }
    });
  }

  // Business Reviews
  static async createBusinessReview(
    reviewData: Partial<BusinessReview>,
  ): Promise<BusinessReview> {
    await KYCService.ensureVerified(reviewData.userId!);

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

    const { images, ...reviewRecord } = review;

    await putWithAck(
      gun.get('onx_business_reviews').get(review.businessId).get(review.id),
      reviewRecord,
    );

    images.forEach((img, index) => {
      gun
        .get('onx_business_reviews')
        .get(review.businessId)
        .get(review.id)
        .get('images')
        .get(index.toString())
        .put(img);
    });

    // Update business review stats
    this.updateBusinessReviewStats(review.businessId);

    gun
      .get('onx_businesses')
      .get(review.businessId)
      .once((biz) => {
        if (
          biz &&
          biz.ownerId &&
          biz.ownerId !== review.userId &&
          isFeatureEnabled('NOTIFICATIONS.PUSH_NOTIFICATIONS')
        ) {
          NotificationService.create(biz.ownerId, {
            type: 'business_review',
            title: `${review.userName} reviewed your business`,
            content: review.content,
            image: biz.logo || null,
            fromUser: {
              username: review.userId,
              fullName: review.userName,
              avatar: review.userAvatar || null,
            },
            relatedId: review.id,
          });
        }
      });

    KYCService.logBusinessActivity(review.userId, review.businessId, 'review');

    return review;
  }

  static async getBusinessReviews(
    businessId: string,
  ): Promise<BusinessReview[]> {
    return new Promise((resolve) => {
      const reviews: BusinessReview[] = [];

      gun
        .get('onx_business_reviews')
        .get(businessId)
        .map()
        .once((reviewData, reviewId) => {
          if (reviewData) {
            const rev: BusinessReview = {
              ...reviewData,
              id: reviewId,
              images: [],
            };

            gun
              .get('onx_business_reviews')
              .get(businessId)
              .get(reviewId)
              .get('images')
              .map()
              .once((img) => {
                if (img && typeof img === 'string') {
                  rev.images!.push(img);
                }
              });

            reviews.push(rev);
          }
        });

      setTimeout(() => {
        resolve(
          reviews.sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
          ),
        );
      }, 500);
    });
  }

  // Business Following
  static async followBusiness(
    businessId: string,
    userId: string,
  ): Promise<void> {
    const follower: BusinessFollower = {
      businessId,
      userId,
      followedAt: new Date().toISOString(),
      isNotificationsEnabled: true,
    };

    gun.get('onx_business_followers').get(businessId).get(userId).put(follower);

    KYCService.logBusinessActivity(userId, businessId, 'follow');

    // Update follower count
    gun
      .get('onx_businesses')
      .get(businessId)
      .get('followersCount')
      .once((count) => {
        gun
          .get('onx_businesses')
          .get(businessId)
          .get('followersCount')
          .put((count || 0) + 1);
      });

    gun
      .get('onx_businesses')
      .get(businessId)
      .once((biz) => {
        if (biz && biz.ownerId && biz.ownerId !== userId) {
          gun
            .get('onx_users')
            .get(userId)
            .once((u) => {
              if (isFeatureEnabled('NOTIFICATIONS.PUSH_NOTIFICATIONS')) {
                NotificationService.create(biz.ownerId, {
                  type: 'business_follow',
                  title: `${u?.fullName || userId} followed your business`,
                  content: '',
                  image: biz.logo || null,
                  fromUser: {
                    username: userId,
                    fullName: u?.fullName,
                    avatar: u?.avatar || null,
                  },
                  relatedId: businessId,
                });
              }
            });
        }
      });

    eventEmitter.emit('businessFollowed', { businessId, userId });
  }

  static async unfollowBusiness(
    businessId: string,
    userId: string,
  ): Promise<void> {
    gun.get('onx_business_followers').get(businessId).get(userId).put(null);

    KYCService.logBusinessActivity(userId, businessId, 'unfollow');

    // Update follower count
    gun
      .get('onx_businesses')
      .get(businessId)
      .get('followersCount')
      .once((count) => {
        gun
          .get('onx_businesses')
          .get(businessId)
          .get('followersCount')
          .put(Math.max(0, (count || 0) - 1));
      });
  }

  static async isFollowingBusiness(
    businessId: string,
    userId: string,
  ): Promise<boolean> {
    return new Promise((resolve) => {
      gun
        .get('onx_business_followers')
        .get(businessId)
        .get(userId)
        .once((followerData) => {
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

  private static async getBusinessSlug(
    businessId: string,
  ): Promise<string | null> {
    return new Promise((resolve) => {
      gun
        .get(TenantService.dbKey('businesses'))
        .get(businessId)
        .get('slug')
        .once((s) => resolve(s || null));
    });
  }

  private static async updateBusinessReviewStats(
    businessId: string,
  ): Promise<void> {
    const reviews = await this.getBusinessReviews(businessId);
    const reviewsCount = reviews.length;
    const averageRating =
      reviewsCount > 0
        ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviewsCount
        : 0;

    gun
      .get('onx_businesses')
      .get(businessId)
      .put({
        reviewsCount,
        averageRating: Math.round(averageRating * 10) / 10, // Round to 1 decimal
        updatedAt: new Date().toISOString(),
      });
  }

  // Real-time listeners
  static onBusinessUpdate(
    businessId: string,
    callback: (business: Business) => void,
  ): () => void {
    const listener = gun.get('onx_businesses').get(businessId).on(callback);
    return () => listener.off();
  }

  static onBusinessPosts(
    businessId: string,
    callback: (postId: string, post: BusinessPost | null) => void,
  ): () => void {
    const listener = gun
      .get('onx_business_posts')
      .get(businessId)
      .map()
      .on((postData, postId) => {
        if (postData) {
          const post: BusinessPost = {
            ...postData,
            id: postId,
            images: [],
            tags: [],
          };

          gun
            .get('onx_business_posts')
            .get(businessId)
            .get(postId)
            .get('images')
            .map()
            .once((img) => {
              if (img && typeof img === 'string') {
                post.images.push(img);
              }
            });

          gun
            .get('onx_business_posts')
            .get(businessId)
            .get(postId)
            .get('tags')
            .map()
            .once((tag) => {
              if (tag && typeof tag === 'string') {
                post.tags!.push(tag);
              }
            });

          callback(postId, post);
        } else {
          callback(postId, null);
        }
      });
    return () => listener.off();
  }

  static onBusinessProducts(
    businessId: string,
    callback: (productId: string, product: BusinessProduct | null) => void,
  ): () => void {
    let off: () => void = () => {};
    const isVerifiedPromise = AuthService.getCurrentUser().then((u) =>
      ['verified', 'premium'].includes(u?.kycStatus || ''),
    );
    const listener = gun
      .get('onx_business_products')
      .get(businessId)
      .map()
      .on((prodData, prodId) => {
        if (prodData) {
          const prod: BusinessProduct = {
            ...prodData,
            id: prodId,
            images: [],
            tags: [],
          };

          gun
            .get('onx_business_products')
            .get(businessId)
            .get(prodId)
            .get('images')
            .map()
            .once((img) => {
              if (img && typeof img === 'string') {
                prod.images.push(img);
              }
            });

          gun
            .get('onx_business_products')
            .get(businessId)
            .get(prodId)
            .get('tags')
            .map()
            .once((tag) => {
              if (tag && typeof tag === 'string') {
                prod.tags!.push(tag);
              }
            });

          isVerifiedPromise.then((isVerified) => {
            if (!prod.verifiedOnly || isVerified) {
              callback(prodId, prod);
            } else {
              callback(prodId, null);
            }
          });
        } else {
          callback(prodId, null);
        }
      });
    off = () => listener.off();
    return () => off();
  }

  static onBusinessCategories(
    businessId: string,
    callback: (category: BusinessCategory) => void,
  ): () => void {
    const listener = gun
      .get('onx_business_categories')
      .get(businessId)
      .map()
      .on((catData, catId) => {
        if (catData) {
          callback({ ...(catData as BusinessCategory), id: catId });
        }
      });
    return () => listener.off();
  }

  static onUserBusinesses(
    userId: string,
    callback: (businessId: string, data: Business | null) => void,
  ): () => void {
    const userNode = gun
      .get(TenantService.dbKey('user_businesses'))
      .get(userId);
    const handlers: (() => void)[] = [];

    const userListener = userNode.map().on((ref, bizId) => {
      if (ref) {
        const bizListener = gun
          .get(TenantService.dbKey('businesses'))
          .get(bizId)
          .on((bizData) => {
            callback(bizId, bizData as Business);
          });
        handlers.push(() => bizListener.off());
      } else {
        callback(bizId, null);
      }
    });

    return () => {
      userListener.off();
      handlers.forEach((off) => off());
    };
  }

  // Business status management
  static async getBusinessStatus(
    businessId: string,
  ): Promise<{ status: 'active' | 'banned'; reason?: string } | null> {
    return new Promise((resolve) => {
      gun
        .get('onx_business_status')
        .get(businessId)
        .once((data) => {
          resolve(data || null);
        });
    });
  }

  static async setBusinessStatus(
    businessId: string,
    status: 'active' | 'banned',
    actionBy?: string,
    reason?: string,
  ): Promise<void> {
    const statusData = {
      status,
      reason,
      actionBy,
      actionAt: new Date().toISOString(),
    };
    gun.get('onx_business_status').get(businessId).put(statusData);
    gun
      .get(TenantService.dbKey('businesses'))
      .get(businessId)
      .put({ isActive: status === 'active' });
  }

  static async deleteBusiness(businessId: string): Promise<void> {
    const biz = await this.getBusiness(businessId);
    await putWithAck(
      gun.get(TenantService.dbKey('businesses')).get(businessId),
      null,
    );
    if (biz?.ownerId) {
      gun
        .get(TenantService.dbKey('user_businesses'))
        .get(biz.ownerId)
        .get(businessId)
        .put(null);
    }
    gun.get('onx_business_status').get(businessId).put(null);
  }
}
