import React, { useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Text,
  Platform,
} from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { COLORS, SPACING, BORDER_RADIUS } from '@/utils/constants';

interface PostCarouselProps {
  images: string[];
  onImagePress?: (index: number) => void;
  onIndexChange?: (index: number) => void;
  /**
   * Allows overriding the aspect ratio of the carousel container.
   * Defaults to 1 (square) to match the behaviour used for post images.
   */
  aspectRatio?: number;
  /**
   * Control how images are resized within the carousel.
   * Defaults to 'cover'.
   */
  resizeMode?: 'cover' | 'contain' | 'stretch' | 'center';
}

const { width } = Dimensions.get('window');
const MAX_WIDTH = Platform.OS === 'web' ? Math.min(1200, width * 0.6) : width;

export default function PostCarousel({
  images,
  onImagePress,
  onIndexChange,
  aspectRatio = 1,
  resizeMode = 'cover',
}: PostCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);

  if (!images || images.length === 0) {
    return null;
  }

  const handleScroll = (event: any) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const newIndex = Math.round(contentOffsetX / MAX_WIDTH);
    if (newIndex !== activeIndex) {
      setActiveIndex(newIndex);
      onIndexChange?.(newIndex);
    }
  };

  const scrollToIndex = (index: number) => {
    if (scrollViewRef.current) {
      scrollViewRef.current.scrollTo({ x: index * MAX_WIDTH, animated: true });
    }
  };

  const handlePrevious = () => {
    if (activeIndex > 0) {
      scrollToIndex(activeIndex - 1);
    }
  };

  const handleNext = () => {
    if (activeIndex < images.length - 1) {
      scrollToIndex(activeIndex + 1);
    }
  };

  return (
    <View style={[styles.container, { aspectRatio }]}>
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
      >
        {images.map((image, index) => (
          <TouchableOpacity
            key={index}
            activeOpacity={0.9}
            onPress={() => onImagePress?.(index)}
            style={styles.imageContainer}
          >
            <Image
              source={{ uri: image }}
              style={styles.image}
              resizeMode={resizeMode}
            />
          </TouchableOpacity>
        ))}
      </ScrollView>

      {images.length > 1 && (
        <>
          {/* Navigation arrows */}
          {activeIndex > 0 && (
            <TouchableOpacity
              style={[styles.navButton, styles.prevButton]}
              onPress={handlePrevious}
            >
              <ChevronLeft size={24} color={COLORS.white} />
            </TouchableOpacity>
          )}

          {activeIndex < images.length - 1 && (
            <TouchableOpacity
              style={[styles.navButton, styles.nextButton]}
              onPress={handleNext}
            >
              <ChevronRight size={24} color={COLORS.white} />
            </TouchableOpacity>
          )}

          {/* Pagination indicators */}
          <View style={styles.pagination}>
            {images.map((_, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.paginationDot,
                  index === activeIndex && styles.paginationDotActive,
                ]}
                onPress={() => scrollToIndex(index)}
              />
            ))}
          </View>

          {/* Image counter */}
          <View style={styles.counter}>
            <Text style={styles.counterText}>
              {activeIndex + 1}/{images.length}
            </Text>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    // aspectRatio is provided via inline style to allow overrides
    position: 'relative',
    overflow: 'hidden',
    ...Platform.select({
      web: {
        maxWidth: MAX_WIDTH,
        alignSelf: 'center',
      },
    }),
  },
  scrollView: {
    width: '100%',
    height: '100%',
  },
  scrollContent: {
    height: '100%',
  },
  imageContainer: {
    width: MAX_WIDTH,
    height: '100%',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  navButton: {
    position: 'absolute',
    top: '50%',
    transform: [{ translateY: -20 }],
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  prevButton: {
    left: 10,
  },
  nextButton: {
    right: 10,
  },
  pagination: {
    position: 'absolute',
    bottom: 10,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    marginHorizontal: 4,
  },
  paginationDotActive: {
    backgroundColor: COLORS.white,
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  counter: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.full,
  },
  counterText: {
    color: COLORS.white,
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
  },
});
