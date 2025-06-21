import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform, ViewStyle, TextStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MainTemplate } from '@/components/templates/MainTemplate/MainTemplate';
import FrostedCard from '@/components/ui/FrostedCard';
import { HEADER_GRADIENT } from '@/utils/constants';
import { ChartBar as BarChart3, TrendingUp, Users, MessageCircle, Calendar, ChevronDown, Building } from 'lucide-react-native';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { AnalyticsService, ActivityPoint } from '@/services/AnalyticsService';

interface AnalyticsPanelProps {
  stats: {
    totalUsers: number;
    activeUsers: number;
    totalPosts: number;
    totalMessages: number;
    totalBusinesses: number;
    flaggedContent: number;
  };
}

const AnalyticsPanel = ({ stats }: AnalyticsPanelProps) => {
  const [timeRange, setTimeRange] = useState('week');
  const [showTimeRangeDropdown, setShowTimeRangeDropdown] = useState(false);

  const [userGrowthData, setUserGrowthData] = useState<ActivityPoint[]>([]);
  const [postActivityData, setPostActivityData] = useState<ActivityPoint[]>([]);
  const [activeUserData, setActiveUserData] = useState<ActivityPoint[]>([]);
  const [messageData, setMessageData] = useState<ActivityPoint[]>([]);

  useEffect(() => {
    const days = timeRange === 'day' ? 1 : timeRange === 'week' ? 7 : timeRange === 'month' ? 30 : 90;
    AnalyticsService.getUserGrowth(days).then(setUserGrowthData);
    AnalyticsService.getPostActivity(days).then(setPostActivityData);
    AnalyticsService.getActiveUsers(days).then(setActiveUserData);
    AnalyticsService.getMessageCounts(days).then(setMessageData);
  }, [timeRange]);

  const renderBarChart = (data: { date: string; value: number }[], maxHeight: number = 150) => {
    const maxValue = Math.max(...data.map(item => item.value));
    
    return (
      <View style={styles.chartContainer}>
        <View style={styles.barContainer}>
          {data.map((item, index) => {
            const barHeight = (item.value / maxValue) * maxHeight;
            
            return (
              <View key={index} style={styles.barGroup}>
                <View style={styles.barLabelContainer}>
                  <Text style={styles.barValue}>{item.value}</Text>
                </View>
                <View style={[styles.bar, { height: barHeight }]} />
                <Text style={styles.barLabel}>{item.date}</Text>
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    <MainTemplate>
      <ScrollView style={styles.container}>
        <LinearGradient colors={HEADER_GRADIENT} style={styles.header}>
          <Text style={styles.title}>Analytics</Text>
          <Text style={styles.subtitle}>Platform performance and metrics</Text>
        </LinearGradient>

      <View style={styles.timeRangeContainer}>
        <Text style={styles.timeRangeLabel}>Time Range:</Text>
        <TouchableOpacity 
          style={styles.timeRangeSelector}
          onPress={() => setShowTimeRangeDropdown(!showTimeRangeDropdown)}
        >
          <Text style={styles.timeRangeText}>
            {timeRange === 'day' ? 'Today' : 
             timeRange === 'week' ? 'This Week' : 
             timeRange === 'month' ? 'This Month' : 'All Time'}
          </Text>
          <ChevronDown size={16} color={COLORS.neutral[600]} />
        </TouchableOpacity>
        
        {showTimeRangeDropdown && (
          <View style={styles.timeRangeDropdown}>
            <TouchableOpacity 
              style={styles.timeRangeOption}
              onPress={() => {
                setTimeRange('day');
                setShowTimeRangeDropdown(false);
              }}
            >
              <Text style={styles.timeRangeOptionText}>Today</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.timeRangeOption}
              onPress={() => {
                setTimeRange('week');
                setShowTimeRangeDropdown(false);
              }}
            >
              <Text style={styles.timeRangeOptionText}>This Week</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.timeRangeOption}
              onPress={() => {
                setTimeRange('month');
                setShowTimeRangeDropdown(false);
              }}
            >
              <Text style={styles.timeRangeOptionText}>This Month</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.timeRangeOption}
              onPress={() => {
                setTimeRange('all');
                setShowTimeRangeDropdown(false);
              }}
            >
              <Text style={styles.timeRangeOptionText}>All Time</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View style={styles.statsContainer}>
        <FrostedCard style={styles.statCard}>
          <View style={styles.statHeader}>
            <Text style={styles.statTitle}>Total Users</Text>
            <Users size={20} color={COLORS.primary[500]} />
          </View>
          <Text style={styles.statValue}>{stats.totalUsers}</Text>
          <View style={styles.statFooter}>
            <TrendingUp size={16} color={COLORS.success} />
            <Text style={styles.statTrend}>+12% from last week</Text>
          </View>
        </FrostedCard>

        <FrostedCard style={styles.statCard}>
          <View style={styles.statHeader}>
            <Text style={styles.statTitle}>Active Users</Text>
            <Users size={20} color={COLORS.success} />
          </View>
          <Text style={styles.statValue}>{stats.activeUsers}</Text>
          <View style={styles.statFooter}>
            <TrendingUp size={16} color={COLORS.success} />
            <Text style={styles.statTrend}>+8% from last week</Text>
          </View>
        </FrostedCard>

        <FrostedCard style={styles.statCard}>
          <View style={styles.statHeader}>
            <Text style={styles.statTitle}>Total Posts</Text>
            <MessageCircle size={20} color={COLORS.primary[500]} />
          </View>
          <Text style={styles.statValue}>{stats.totalPosts}</Text>
          <View style={styles.statFooter}>
            <TrendingUp size={16} color={COLORS.success} />
            <Text style={styles.statTrend}>+15% from last week</Text>
          </View>
        </FrostedCard>

        <FrostedCard style={styles.statCard}>
          <View style={styles.statHeader}>
            <Text style={styles.statTitle}>Total Businesses</Text>
            <Building size={20} color={COLORS.primary[500]} />
          </View>
          <Text style={styles.statValue}>{stats.totalBusinesses}</Text>
          <View style={styles.statFooter}>
            <TrendingUp size={16} color={COLORS.success} />
            <Text style={styles.statTrend}>+5% from last week</Text>
          </View>
        </FrostedCard>
      </View>

      <View style={styles.chartSection}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>User Growth</Text>
          <TouchableOpacity>
            <Text style={styles.sectionAction}>Export</Text>
          </TouchableOpacity>
        </View>
        
        {renderBarChart(userGrowthData)}
      </View>

      <View style={styles.chartSection}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Post Activity</Text>
          <TouchableOpacity>
            <Text style={styles.sectionAction}>Export</Text>
          </TouchableOpacity>
        </View>

        {renderBarChart(postActivityData)}
      </View>

      <View style={styles.chartSection}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Active Users</Text>
          <TouchableOpacity>
            <Text style={styles.sectionAction}>Export</Text>
          </TouchableOpacity>
        </View>

        {renderBarChart(activeUserData)}
      </View>

      <View style={styles.chartSection}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Message Activity</Text>
          <TouchableOpacity>
            <Text style={styles.sectionAction}>Export</Text>
          </TouchableOpacity>
        </View>

        {renderBarChart(messageData)}
      </View>

      <View style={styles.metricsSection}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Key Metrics</Text>
        </View>
        
        <View style={styles.metricItem}>
          <Text style={styles.metricLabel}>User Retention Rate</Text>
          <Text style={styles.metricValue}>78%</Text>
        </View>
        
        <View style={styles.metricItem}>
          <Text style={styles.metricLabel}>Average Session Duration</Text>
          <Text style={styles.metricValue}>12m 34s</Text>
        </View>
        
        <View style={styles.metricItem}>
          <Text style={styles.metricLabel}>Posts per User</Text>
          <Text style={styles.metricValue}>3.2</Text>
        </View>
        
        <View style={styles.metricItem}>
          <Text style={styles.metricLabel}>Messages per User</Text>
          <Text style={styles.metricValue}>8.7</Text>
        </View>
        
        <View style={styles.metricItem}>
          <Text style={styles.metricLabel}>New User Conversion Rate</Text>
          <Text style={styles.metricValue}>42%</Text>
        </View>
      </View>
    </ScrollView>
    </MainTemplate>
  );
};

interface AnalyticsPanelStyles {
  container: ViewStyle;
  header: ViewStyle;
  title: TextStyle;
  subtitle: TextStyle;
  timeRangeContainer: ViewStyle;
  timeRangeLabel: TextStyle;
  timeRangeSelector: ViewStyle;
  timeRangeText: TextStyle;
  timeRangeDropdown: ViewStyle;
  timeRangeOption: ViewStyle;
  timeRangeOptionText: TextStyle;
  statsContainer: ViewStyle;
  statCard: ViewStyle;
  statHeader: ViewStyle;
  statTitle: TextStyle;
  statValue: TextStyle;
  statFooter: ViewStyle;
  statTrend: TextStyle;
  chartSection: ViewStyle;
  sectionHeader: ViewStyle;
  sectionTitle: TextStyle;
  sectionAction: TextStyle;
  chartContainer: ViewStyle;
  barContainer: ViewStyle;
  barGroup: ViewStyle;
  barLabelContainer: ViewStyle;
  barValue: TextStyle;
  bar: ViewStyle;
  barLabel: TextStyle;
  metricsSection: ViewStyle;
  metricItem: ViewStyle;
  metricLabel: TextStyle;
  metricValue: TextStyle;
}

const styles = StyleSheet.create<AnalyticsPanelStyles>({
  container: {
    flex: 1,
  },
  header: {
    marginBottom: SPACING.lg,
  },
  title: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
    marginBottom: SPACING.xs,
  },
  subtitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
  timeRangeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.lg,
    position: 'relative',
  },
  timeRangeLabel: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    marginRight: SPACING.sm,
  },
  timeRangeSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    ...SHADOWS.sm,
  },
  timeRangeText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[500],
    marginRight: SPACING.sm,
  },
  timeRangeDropdown: {
    position: 'absolute',
    top: 40,
    left: 100,
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
    ...SHADOWS.md,
    zIndex: 1000,
  },
  timeRangeOption: {
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
  },
  timeRangeOptionText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  statCard: {
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    width: Platform.OS === 'web' ? '23%' : '100%',
    ...SHADOWS.sm,
  },
  statHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  statTitle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[300],
  },
  statValue: {
    fontSize: FONT_SIZES.xxl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
    marginBottom: SPACING.sm,
  },
  statFooter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statTrend: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.success,
    marginLeft: SPACING.xs,
  },
  chartSection: {
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    ...SHADOWS.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[100],
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
  },
  sectionAction: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[500],
  },
  chartContainer: {
    height: 200,
    marginTop: SPACING.md,
  },
  barContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: '100%',
    paddingBottom: SPACING.lg,
  },
  barGroup: {
    alignItems: 'center',
    flex: 1,
  },
  barLabelContainer: {
    marginBottom: SPACING.xs,
  },
  barValue: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
  bar: {
    width: 20,
    backgroundColor: COLORS.primary[500],
    borderRadius: BORDER_RADIUS.sm,
    marginBottom: SPACING.xs,
  },
  barLabel: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
  metricsSection: {
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    ...SHADOWS.sm,
  },
  metricItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[100],
  },
  metricLabel: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
  },
  metricValue: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
  },
});

export default AnalyticsPanel;