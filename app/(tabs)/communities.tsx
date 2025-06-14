import React, { useState, useEffect } from 'react';
import { View, FlatList, StyleSheet, Text, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Users, Plus, MapPin, Calendar } from 'lucide-react-native';
import { router } from 'expo-router';
import { AuthService } from '@/services/auth';
import { gun } from '@/services/gun';
import { useGlobalState } from '@/hooks/useGlobalState';
import Button from '@/components/ui/Button';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { formatNumber, formatTimeAgo, generateId } from '@/utils/helpers';

interface Community {
  id: string;
  name: string;
  description: string;
  image?: string;
  category: string;
  memberCount: number;
  isPrivate: boolean;
  createdBy: string;
  createdAt: string;
  tags: string[];
  isMember: boolean;
  location?: string;
  rules: string[];
}

export default function CommunitiesScreen() {
  const { currentUser } = useGlobalState();
  const [communities, setCommunities] = useState<Community[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuthAndLoadCommunities();
  }, []);

  const checkAuthAndLoadCommunities = async () => {
    const isAuthenticated = await AuthService.isAuthenticated();
    if (!isAuthenticated) {
      router.replace('/(auth)/login');
      return;
    }
    
    loadCommunities();
  };

  const loadCommunities = () => {
    console.log('Loading communities...');
    
    // Listen for all communities from Gun.js
    gun.get('onx_communities').map().on((communityData, communityId) => {
      if (communityData && communityData.name) {
        console.log('Found community:', communityData.name);
        
        // Check if current user is a member
        let isMember = false;
        if (currentUser) {
          gun.get('onx_community_members').get(communityId).get(currentUser.username).once((memberData) => {
            if (memberData && memberData.role) {
              isMember = true;
            }
          });
        }

        const community: Community = {
          id: communityId,
          name: communityData.name,
          description: communityData.description || 'A great community to connect with like-minded people.',
          image: communityData.image,
          category: communityData.category || 'General',
          memberCount: communityData.memberCount || 0,
          isPrivate: communityData.isPrivate || false,
          createdBy: communityData.createdBy || 'system',
          createdAt: communityData.createdAt || new Date().toISOString(),
          tags: communityData.tags || [],
          isMember,
          location: communityData.location,
          rules: communityData.rules || [],
        };

        setCommunities(prev => {
          const filtered = prev.filter(c => c.id !== communityId);
          return [...filtered, community];
        });
      }
    });

    // Create some default communities if none exist
    setTimeout(() => {
      createDefaultCommunities();
      setLoading(false);
    }, 2000);
  };

  const createDefaultCommunities = () => {
    const defaultCommunities = [
      {
        id: generateId(),
        name: 'React Developers',
        description: 'A community for React developers to share knowledge, tips, and best practices. Connect with fellow developers and stay updated with the latest in React ecosystem.',
        image: 'https://images.pexels.com/photos/11035380/pexels-photo-11035380.jpeg?auto=compress&cs=tinysrgb&w=300',
        category: 'Technology',
        memberCount: 12500,
        isPrivate: false,
        createdBy: 'system',
        createdAt: '2023-01-01T00:00:00Z',
        tags: ['React', 'JavaScript', 'Frontend', 'Web Development'],
        location: 'Global',
        rules: [
          'Be respectful to all members',
          'No spam or self-promotion without permission',
          'Stay on topic - React and related technologies',
          'Help others learn and grow',
          'Share quality content and resources'
        ]
      },
      {
        id: generateId(),
        name: 'UI/UX Designers',
        description: 'Connect with fellow designers, share your work, get feedback, and discover the latest design trends. A space for creative minds to collaborate and inspire.',
        image: 'https://images.pexels.com/photos/196644/pexels-photo-196644.jpeg?auto=compress&cs=tinysrgb&w=300',
        category: 'Design',
        memberCount: 8900,
        isPrivate: false,
        createdBy: 'system',
        createdAt: '2023-02-01T00:00:00Z',
        tags: ['Design', 'UI', 'UX', 'Figma', 'Adobe', 'Prototyping'],
        location: 'Global',
        rules: [
          'Constructive feedback only',
          'Credit original creators',
          'No plagiarism or stolen work',
          'Share design resources and tools',
          'Maintain professional conduct'
        ]
      },
      {
        id: generateId(),
        name: 'Travel Photography',
        description: 'Share your travel photos, discover amazing destinations, and connect with fellow travel photographers from around the world. Inspire and be inspired.',
        image: 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=300',
        category: 'Photography',
        memberCount: 15600,
        isPrivate: false,
        createdBy: 'system',
        createdAt: '2023-01-15T00:00:00Z',
        tags: ['Photography', 'Travel', 'Adventure', 'Landscape', 'Culture'],
        location: 'Global',
        rules: [
          'Original photos only',
          'Include location information',
          'Respect local cultures and privacy',
          'Share photography tips and techniques',
          'No commercial promotion without permission'
        ]
      },
      {
        id: generateId(),
        name: 'Startup Founders',
        description: 'A community for entrepreneurs and startup founders to share experiences, seek advice, and build meaningful connections in the startup ecosystem.',
        image: 'https://images.pexels.com/photos/3184291/pexels-photo-3184291.jpeg?auto=compress&cs=tinysrgb&w=300',
        category: 'Business',
        memberCount: 7200,
        isPrivate: false,
        createdBy: 'system',
        createdAt: '2023-03-01T00:00:00Z',
        tags: ['Startup', 'Entrepreneurship', 'Business', 'Funding', 'Growth'],
        location: 'Global',
        rules: [
          'Share genuine experiences and insights',
          'No direct sales pitches',
          'Respect confidentiality',
          'Support fellow entrepreneurs',
          'Quality over quantity in posts'
        ]
      },
      {
        id: generateId(),
        name: 'Digital Nomads',
        description: 'Connect with remote workers and digital nomads worldwide. Share tips about destinations, coworking spaces, and the nomadic lifestyle.',
        image: 'https://images.pexels.com/photos/4050315/pexels-photo-4050315.jpeg?auto=compress&cs=tinysrgb&w=300',
        category: 'Lifestyle',
        memberCount: 9800,
        isPrivate: false,
        createdBy: 'system',
        createdAt: '2023-02-15T00:00:00Z',
        tags: ['Remote Work', 'Travel', 'Nomad', 'Coworking', 'Lifestyle'],
        location: 'Global',
        rules: [
          'Share practical travel and work tips',
          'Be helpful to newcomers',
          'Respect local communities',
          'No spam or excessive self-promotion',
          'Keep discussions relevant to nomad life'
        ]
      }
    ];

    // Only create if we don't have many communities yet
    if (communities.length < 3) {
      defaultCommunities.forEach(community => {
        gun.get('onx_communities').get(community.id).put(community);
      });
    }
  };

  const handleJoinCommunity = (communityId: string) => {
    if (!currentUser) return;

    const community = communities.find(c => c.id === communityId);
    if (!community) return;

    const newMemberStatus = !community.isMember;
    
    if (newMemberStatus) {
      // Join community
      gun.get('onx_community_members').get(communityId).get(currentUser.username).put({
        role: 'member',
        joinedAt: new Date().toISOString(),
        isNotificationsEnabled: true,
        contributionScore: 0
      });
      
      // Update member count
      gun.get('onx_communities').get(communityId).get('memberCount').put(community.memberCount + 1);
    } else {
      // Leave community
      gun.get('onx_community_members').get(communityId).get(currentUser.username).put(null);
      
      // Update member count
      gun.get('onx_communities').get(communityId).get('memberCount').put(Math.max(0, community.memberCount - 1));
    }

    // Update local state
    setCommunities(prev => prev.map(c => 
      c.id === communityId 
        ? { 
            ...c, 
            isMember: newMemberStatus,
            memberCount: newMemberStatus 
              ? c.memberCount + 1 
              : Math.max(0, c.memberCount - 1)
          }
        : c
    ));
  };

  const openCommunity = (communityId: string) => {
    router.push({
      pathname: '/community/[id]',
      params: { id: communityId }
    });
  };

  const renderCommunity = ({ item }: { item: Community }) => (
    <TouchableOpacity 
      style={styles.communityCard}
      onPress={() => openCommunity(item.id)}
      activeOpacity={0.9}
    >
      <Image source={{ uri: item.image }} style={styles.communityImage} />
      
      <View style={styles.communityContent}>
        <View style={styles.communityHeader}>
          <Text style={styles.communityName}>{item.name}</Text>
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryText}>{item.category}</Text>
          </View>
        </View>
        
        <Text style={styles.communityDescription} numberOfLines={3}>{item.description}</Text>
        
        <View style={styles.communityMeta}>
          <View style={styles.stat}>
            <Users size={16} color={COLORS.neutral[500]} />
            <Text style={styles.statText}>{formatNumber(item.memberCount)} members</Text>
          </View>
          
          {item.location && (
            <View style={styles.stat}>
              <MapPin size={16} color={COLORS.neutral[500]} />
              <Text style={styles.statText}>{item.location}</Text>
            </View>
          )}
          
          <View style={styles.stat}>
            <Calendar size={16} color={COLORS.neutral[500]} />
            <Text style={styles.statText}>Created {formatTimeAgo(item.createdAt)}</Text>
          </View>
        </View>

        <View style={styles.tagsContainer}>
          {item.tags.slice(0, 3).map((tag, index) => (
            <View key={index} style={styles.tag}>
              <Text style={styles.tagText}>{tag}</Text>
            </View>
          ))}
          {item.tags.length > 3 && (
            <Text style={styles.moreTags}>+{item.tags.length - 3}</Text>
          )}
        </View>

        <View style={styles.communityActions}>
          <Button
            title={item.isMember ? 'Leave' : 'Join Community'}
            onPress={() => handleJoinCommunity(item.id)}
            variant={item.isMember ? 'outline' : 'primary'}
            size="sm"
            style={styles.joinButton}
          />
          
          {item.isPrivate && (
            <View style={styles.privateBadge}>
              <Text style={styles.privateBadgeText}>Private</Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>Communities</Text>
            <Text style={styles.headerSubtitle}>Join groups with shared interests</Text>
          </View>
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading communities...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Communities</Text>
          <Text style={styles.headerSubtitle}>Join groups with shared interests</Text>
        </View>
        <TouchableOpacity style={styles.createButton} activeOpacity={0.7}>
          <Plus size={20} color={COLORS.white} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={communities}
        renderItem={renderCommunity}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.communitiesContainer}
        showsVerticalScrollIndicator={false}
        numColumns={1}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Users size={48} color={COLORS.neutral[400]} />
            <Text style={styles.emptyText}>No communities found</Text>
            <Text style={styles.emptySubtext}>Check back later for new communities to join!</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.neutral[50],
  },
  header: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: FONT_SIZES.xxl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
  },
  headerSubtitle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginTop: 2,
  },
  createButton: {
    backgroundColor: COLORS.primary[500],
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.full,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.sm,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
  },
  communitiesContainer: {
    padding: SPACING.md,
  },
  communityCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
    overflow: 'hidden',
  },
  communityImage: {
    width: '100%',
    height: 120,
  },
  communityContent: {
    padding: SPACING.md,
  },
  communityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  communityName: {
    flex: 1,
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    marginRight: SPACING.sm,
  },
  categoryBadge: {
    backgroundColor: COLORS.secondary[50],
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  categoryText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.secondary[600],
  },
  communityDescription: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    lineHeight: 20,
    marginBottom: SPACING.md,
  },
  communityMeta: {
    marginBottom: SPACING.md,
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  statText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    marginLeft: SPACING.xs,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  tag: {
    backgroundColor: COLORS.neutral[100],
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  tagText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
  },
  moreTags: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
  },
  communityActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  joinButton: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  privateBadge: {
    backgroundColor: COLORS.warning,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  privateBadgeText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.white,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
  },
  emptyText: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    textAlign: 'center',
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  emptySubtext: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    textAlign: 'center',
  },
});