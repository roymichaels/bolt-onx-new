import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { MapPin, Star, Users, Clock, Phone, Globe, Cannabis } from 'lucide-react-native';
import Button from '@/components/ui/Button';
import { Business } from '@/types/business';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { formatNumber } from '@/utils/helpers';

interface BusinessCardProps {
  business: Business;
  onPress?: () => void;
  onFollow?: () => void;
  isFollowing?: boolean;
  showActions?: boolean;
}

export default function BusinessCard({
  business,
  onPress,
  onFollow,
  isFollowing = false,
  showActions = true,
}: BusinessCardProps) {
  const renderStars = (rating: number) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;

    for (let i = 0; i < fullStars; i++) {
      stars.push(
        <Star key={i} size={14} color={COLORS.warning} fill={COLORS.warning} />
      );
    }

    if (hasHalfStar) {
      stars.push(
        <Star key="half" size={14} color={COLORS.warning} fill={COLORS.warning} />
      );
    }

    const emptyStars = 5 - Math.ceil(rating);
    for (let i = 0; i < emptyStars; i++) {
      stars.push(
        <Star key={`empty-${i}`} size={14} color={COLORS.neutral[600]} />
      );
    }

    return stars;
  };

  const getStatusColor = () => {
    if (!business.isOnline) return COLORS.neutral[600];
    return COLORS.success;
  };

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onPress}
      activeOpacity={0.9}
    >
      {business.banner ? (
        <Image source={{ uri: business.banner }} style={styles.banner} />
      ) : (
        <View style={styles.placeholderBanner} />
      )}

      <View style={styles.content}>
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            {business.logo ? (
              <Image source={{ uri: business.logo }} style={styles.logo} />
            ) : (
              <View style={styles.placeholderLogo}>
                <Cannabis size={24} color={COLORS.primary[500]} />
              </View>
            )}
          </View>

          <View style={styles.businessInfo}>
            <Text style={styles.name}>{business.name}</Text>
            <View style={styles.categoryRow}>
              <View style={styles.categoryBadge}>
                <Text style={styles.categoryText}>{business.category}</Text>
              </View>
              {business.isVerified && (
                <View style={styles.verifiedBadge}>
                  <Text style={styles.verifiedText}>Verified</Text>
                </View>
              )}
            </View>
          </View>
        </View>

        <Text style={styles.description} numberOfLines={3}>
          {business.description}
        </Text>

        {/* Stats */}
        <View style={styles.stats}>
          <View style={styles.statItem}>
            <Star size={16} color={COLORS.warning} />
            <Text style={styles.statText}>
              {business.averageRating.toFixed(1)} ({business.reviewsCount})
            </Text>
          </View>

          <View style={styles.statItem}>
            <Users size={16} color={COLORS.neutral[500]} />
            <Text style={styles.statText}>
              {formatNumber(business.followersCount)} followers
            </Text>
          </View>

          <View style={styles.statItem}>
            <View style={[styles.statusDot, { backgroundColor: getStatusColor() }]} />
            <Text style={styles.statText}>
              {business.isOnline ? 'Open Now' : 'Closed'}
            </Text>
          </View>
        </View>

        {business.address?.city && (
          <View style={styles.addressRow}>
            <MapPin size={16} color={COLORS.neutral[500]} />
            <Text style={styles.addressText}>
              {business.address.city}, {business.address.state || business.address.country}
            </Text>
          </View>
        )}

        {business.tags && business.tags.length > 0 && (
          <View style={styles.tagsContainer}>
            {business.tags.slice(0, 3).map((tag, index) => (
              <View key={index} style={styles.tag}>
                <Text style={styles.tagText}>{tag}</Text>
              </View>
            ))}
            {business.tags.length > 3 && (
              <Text style={styles.moreTags}>+{business.tags.length - 3}</Text>
            )}
          </View>
        )}

        {showActions && (
          <View style={styles.actions}>
            <Button
              title={isFollowing ? 'Following' : 'Follow'}
              onPress={onFollow}
              variant={isFollowing ? 'outline' : 'primary'}
              size="sm"
              style={styles.followButton}
            />

            {business.phone && (
              <TouchableOpacity style={styles.iconButton}>
                <Phone size={20} color={COLORS.primary[500]} />
              </TouchableOpacity>
            )}

            {business.website && (
              <TouchableOpacity style={styles.iconButton}>
                <Globe size={20} color={COLORS.primary[500]} />
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.neutral[900],
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
    overflow: 'hidden',
    ...SHADOWS.sm,
    borderWidth: 1,
    borderColor: COLORS.neutral[800],
  },
  banner: {
    width: '100%',
    height: 120,
  },
  placeholderBanner: {
    width: '100%',
    height: 120,
    backgroundColor: COLORS.neutral[800],
  },
  content: {
    padding: SPACING.md,
  },
  header: {
    flexDirection: 'row',
    marginBottom: SPACING.sm,
  },
  logoContainer: {
    marginRight: SPACING.md,
  },
  logo: {
    width: 60,
    height: 60,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 2,
    borderColor: COLORS.neutral[900],
    marginTop: -30,
    backgroundColor: COLORS.neutral[800],
    ...SHADOWS.sm,
  },
  placeholderLogo: {
    width: 60,
    height: 60,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 2,
    borderColor: COLORS.neutral[900],
    marginTop: -30,
    backgroundColor: COLORS.neutral[800],
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.sm,
  },
  businessInfo: {
    flex: 1,
  },
  name: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.xs,
  },
  categoryBadge: {
    backgroundColor: COLORS.primary[900],
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
  },
  categoryText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[400],
  },
  verifiedBadge: {
    backgroundColor: COLORS.success + '20',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  verifiedText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.success,
  },
  description: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    lineHeight: 20,
    marginBottom: SPACING.md,
  },
  stats: {
    flexDirection: 'row',
    marginBottom: SPACING.sm,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  statText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    marginLeft: SPACING.xs,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  addressText: {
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
    backgroundColor: COLORS.neutral[800],
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.xs,
    marginBottom: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.neutral[700],
  },
  tagText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[500],
  },
  moreTags: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  followButton: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.neutral[800],
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.neutral[700],
  },
});