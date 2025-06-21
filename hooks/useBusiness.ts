import { useState, useEffect, useCallback } from 'react';
import { BusinessService } from '@/services/business/BusinessService';
import { Business, BusinessPost, BusinessReview } from '@/types/business';
import { useGlobalState } from './useGlobalState';

export function useBusiness(businessId?: string) {
  const { currentUser } = useGlobalState();
  const [business, setBusiness] = useState<Business | null>(null);
  const [realId, setRealId] = useState<string | null>(null);
  const [posts, setPosts] = useState<BusinessPost[]>([]);
  const [reviews, setReviews] = useState<BusinessReview[]>([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!businessId) return;
    loadBusiness();
  }, [businessId]);

  useEffect(() => {
    if (!realId) return;
    loadBusinessPosts();
    loadBusinessReviews();
    checkFollowStatus();

    const offBiz = BusinessService.onBusinessUpdate(realId, (b) => {
      setBusiness({ ...b, id: realId });
    });
    const offPosts = BusinessService.onBusinessPosts(realId, (pid, p) => {
      setPosts((prev) => {
        if (!p) {
          return prev.filter((po) => po.id !== pid);
        }
        const index = prev.findIndex((po) => po.id === pid);
        if (index !== -1) {
          const list = [...prev];
          list[index] = p;
          return list.sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        }
        return [p, ...prev].sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      });
    });

    return () => {
      offBiz();
      offPosts();
    };
  }, [realId]);

  const loadBusiness = async () => {
    if (!businessId) return;

    setLoading(true);
    try {
      console.log('useBusiness: Loading business data for ID:', businessId);
      const businessData = await BusinessService.getBusiness(businessId);
      console.log(
        'useBusiness: Business data loaded:',
        businessData ? 'success' : 'not found'
      );
      if (businessData) {
        setRealId(businessData.id);
      }
      setBusiness(businessData);
    } catch (error) {
      console.error('Error loading business:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadBusinessPosts = async () => {
    if (!realId) return;

    try {
      const businessPosts = await BusinessService.getBusinessPosts(realId);
      setPosts(businessPosts);
    } catch (error) {
      console.error('Error loading business posts:', error);
    }
  };

  const loadBusinessReviews = async () => {
    if (!realId) return;

    try {
      const businessReviews = await BusinessService.getBusinessReviews(realId);
      setReviews(businessReviews);
    } catch (error) {
      console.error('Error loading business reviews:', error);
    }
  };

  const checkFollowStatus = async () => {
    if (!realId || !currentUser) return;

    try {
      const following = await BusinessService.isFollowingBusiness(
        realId,
        currentUser.username
      );
      setIsFollowing(following);
    } catch (error) {
      console.error('Error checking follow status:', error);
    }
  };

  const followBusiness = async () => {
    if (!realId || !currentUser) return;

    try {
      if (isFollowing) {
        await BusinessService.unfollowBusiness(realId, currentUser.username);
        setIsFollowing(false);
        if (business) {
          setBusiness({
            ...business,
            followersCount: Math.max(0, business.followersCount - 1),
          });
        }
      } else {
        await BusinessService.followBusiness(realId, currentUser.username);
        setIsFollowing(true);
        if (business) {
          setBusiness({
            ...business,
            followersCount: business.followersCount + 1,
          });
        }
      }
    } catch (error) {
      console.error('Error toggling follow status:', error);
    }
  };

  const createPost = async (postData: Partial<BusinessPost>) => {
    if (!realId) return;

    try {
      const newPost = await BusinessService.createBusinessPost({
        ...postData,
        businessId: realId,
      });
      setPosts((prev) => [newPost, ...prev]);

      if (business) {
        setBusiness({
          ...business,
          postsCount: business.postsCount + 1,
        });
      }

      return newPost;
    } catch (error) {
      console.error('Error creating post:', error);
      throw error;
    }
  };

  const createReview = async (reviewData: Partial<BusinessReview>) => {
    if (!realId || !currentUser) return;

    try {
      const newReview = await BusinessService.createBusinessReview({
        ...reviewData,
        businessId: realId,
        userId: currentUser.username,
        userName: currentUser.fullName,
        userAvatar: currentUser.avatar,
      });
      setReviews((prev) => [newReview, ...prev]);

      // Reload business to get updated review stats
      await loadBusiness();

      return newReview;
    } catch (error) {
      console.error('Error creating review:', error);
      throw error;
    }
  };

  return {
    business,
    posts,
    reviews,
    isFollowing,
    loading,
    followBusiness,
    createPost,
    createReview,
    refresh: loadBusiness,
  };
}

export function useBusinesses() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadBusinesses();
  }, []);

  const loadBusinesses = async () => {
    setLoading(true);
    try {
      const allBusinesses = await BusinessService.getAllBusinesses();
      setBusinesses(allBusinesses);
    } catch (error) {
      console.error('Error loading businesses:', error);
    } finally {
      setLoading(false);
    }
  };

  const searchBusinesses = (query: string): Business[] => {
    if (!query.trim()) return businesses;

    const lowercaseQuery = query.toLowerCase();
    return businesses.filter(
      (business) =>
        business.name.toLowerCase().includes(lowercaseQuery) ||
        business.description.toLowerCase().includes(lowercaseQuery) ||
        business.category.toLowerCase().includes(lowercaseQuery) ||
        business.tags.some((tag) => tag.toLowerCase().includes(lowercaseQuery))
    );
  };

  return {
    businesses,
    loading,
    searchBusinesses,
    refresh: loadBusinesses,
  };
}

export function useUserBusinesses() {
  const { currentUser } = useGlobalState();
  const [userBusinesses, setUserBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!currentUser) return;

    loadUserBusinesses();

    const off = BusinessService.onUserBusinesses(
      currentUser.username,
      (bizId, data) => {
        setUserBusinesses((prev) => {
          const existingIndex = prev.findIndex((b) => b.id === bizId);

          if (!data) {
            if (existingIndex !== -1) {
              const list = [...prev];
              list.splice(existingIndex, 1);
              return list;
            }
            return prev;
          }

          const updated = { ...data, id: bizId } as Business;

          if (existingIndex !== -1) {
            const existingBiz = prev[existingIndex];
            if (JSON.stringify(existingBiz) === JSON.stringify(updated)) {
              return prev;
            }
            const list = [...prev];
            list[existingIndex] = updated;
            return list;
          }

          return [...prev, updated];
        });
      }
    );

    return off;
  }, [currentUser]);

  const loadUserBusinesses = async () => {
    if (!currentUser) return;

    setLoading(true);
    try {
      console.log(
        'useUserBusinesses: Loading businesses for user:',
        currentUser.username
      );
      const businesses = await BusinessService.getUserBusinesses(
        currentUser.username
      );
      console.log('useUserBusinesses: Loaded businesses:', businesses.length);
      setUserBusinesses(businesses);
    } catch (error) {
      console.error('Error loading user businesses:', error);
    } finally {
      setLoading(false);
    }
  };

  const createBusiness = async (businessData: Partial<Business>) => {
    if (!currentUser) return;

    try {
      console.log('useUserBusinesses: Creating new business');
      const newBusiness = await BusinessService.createBusiness({
        ...businessData,
        ownerId: currentUser.username,
        ownerName: currentUser.fullName,
      });
      console.log('useUserBusinesses: Business created:', newBusiness.id);
      setUserBusinesses((prev) => [newBusiness, ...prev]);
      // Refresh from Gun to ensure new business shows up in all lists
      await loadUserBusinesses();
      return newBusiness;
    } catch (error) {
      console.error('Error creating business:', error);
      throw error;
    }
  };

  return {
    userBusinesses,
    loading,
    createBusiness,
    refresh: loadUserBusinesses,
  };
}

export function useAdminBusinesses() {
  const [adminBusinesses, setAdminBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(false);

  const loadAdminBusinesses = useCallback(async () => {
    setLoading(true);
    try {
      const businesses = await BusinessService.getAdminBusinesses();
      setAdminBusinesses(businesses);
    } catch (error) {
      console.error('Error loading admin businesses:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminBusinesses();
  }, [loadAdminBusinesses]);

  return {
    adminBusinesses,
    loading,
    refresh: loadAdminBusinesses,
  };
}
