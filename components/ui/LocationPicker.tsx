import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Modal, 
  FlatList, 
  TextInput,
  ActivityIndicator
} from 'react-native';
import { X, MapPin, Search } from 'lucide-react-native';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';

interface LocationPickerProps {
  visible: boolean;
  onClose: () => void;
  onLocationSelected: (location: string) => void;
  currentLocation?: string;
}

// Sample locations for demonstration
const SAMPLE_LOCATIONS = [
  'San Francisco, CA',
  'New York, NY',
  'Los Angeles, CA',
  'Chicago, IL',
  'Houston, TX',
  'Phoenix, AZ',
  'Philadelphia, PA',
  'San Antonio, TX',
  'San Diego, CA',
  'Dallas, TX',
  'San Jose, CA',
  'Austin, TX',
  'Jacksonville, FL',
  'Fort Worth, TX',
  'Columbus, OH',
  'Charlotte, NC',
  'Indianapolis, IN',
  'Seattle, WA',
  'Denver, CO',
  'Washington, DC',
];

export default function LocationPicker({ 
  visible, 
  onClose, 
  onLocationSelected,
  currentLocation
}: LocationPickerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [recentLocations, setRecentLocations] = useState<string[]>([
    'San Francisco, CA',
    'New York, NY',
    'Los Angeles, CA',
  ]);

  const filteredLocations = searchQuery
    ? SAMPLE_LOCATIONS.filter(location => 
        location.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

  const handleSelectLocation = (location: string) => {
    onLocationSelected(location);
    
    // Add to recent locations if not already there
    if (!recentLocations.includes(location)) {
      setRecentLocations(prev => [location, ...prev].slice(0, 5));
    }
  };

  const renderLocationItem = ({ item }: { item: string }) => (
    <TouchableOpacity 
      style={styles.locationItem} 
      onPress={() => handleSelectLocation(item)}
    >
      <MapPin size={16} color={COLORS.neutral[300]} />
      <Text style={styles.locationText}>{item}</Text>
    </TouchableOpacity>
  );

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>Add Location</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <X size={24} color={COLORS.neutral[300]} />
            </TouchableOpacity>
          </View>
          
          <View style={styles.searchContainer}>
            <View style={styles.searchInputContainer}>
              <Search size={16} color={COLORS.neutral[300]} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search for a location"
                placeholderTextColor={COLORS.neutral[300]}
                value={searchQuery}
                onChangeText={setSearchQuery}
                autoFocus
              />
              {searchQuery ? (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <X size={16} color={COLORS.neutral[300]} />
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
          
          {currentLocation ? (
            <View style={styles.currentLocationContainer}>
              <Text style={styles.sectionTitle}>Current Location</Text>
              <TouchableOpacity 
                style={styles.currentLocationItem}
                onPress={() => handleSelectLocation(currentLocation)}
              >
                <MapPin size={16} color={COLORS.primary[500]} />
                <Text style={styles.currentLocationText}>{currentLocation}</Text>
              </TouchableOpacity>
            </View>
          ) : null}
          
          {isSearching ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color={COLORS.primary[500]} />
              <Text style={styles.loadingText}>Searching locations...</Text>
            </View>
          ) : searchQuery ? (
            <FlatList
              data={filteredLocations}
              renderItem={renderLocationItem}
              keyExtractor={(item) => item}
              style={styles.locationsList}
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>No locations found</Text>
                </View>
              }
            />
          ) : (
            <>
              <View style={styles.recentContainer}>
                <Text style={styles.sectionTitle}>Recent Locations</Text>
                <FlatList
                  data={recentLocations}
                  renderItem={renderLocationItem}
                  keyExtractor={(item) => item}
                  style={styles.recentList}
                  ListEmptyComponent={
                    <Text style={styles.emptyText}>No recent locations</Text>
                  }
                />
              </View>
              
              <View style={styles.popularContainer}>
                <Text style={styles.sectionTitle}>Popular Locations</Text>
                <FlatList
                  data={SAMPLE_LOCATIONS.slice(0, 5)}
                  renderItem={renderLocationItem}
                  keyExtractor={(item) => item}
                  style={styles.popularList}
                />
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: BORDER_RADIUS.lg,
    borderTopRightRadius: BORDER_RADIUS.lg,
    maxHeight: '70%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  title: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
  },
  closeButton: {
    padding: SPACING.xs,
  },
  searchContainer: {
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginLeft: SPACING.sm,
  },
  currentLocationContainer: {
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  currentLocationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  currentLocationText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[500],
    marginLeft: SPACING.sm,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[300],
    marginBottom: SPACING.sm,
  },
  locationsList: {
    padding: SPACING.md,
  },
  locationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  locationText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginLeft: SPACING.sm,
  },
  recentContainer: {
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  recentList: {
    maxHeight: 150,
  },
  popularContainer: {
    padding: SPACING.md,
  },
  popularList: {
    maxHeight: 200,
  },
  loadingContainer: {
    padding: SPACING.xl,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    marginTop: SPACING.sm,
  },
  emptyContainer: {
    padding: SPACING.lg,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
});