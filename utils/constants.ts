export const COLORS = {
  primary: {
    50: '#1a1a1a',
    100: '#262626',
    500: '#8e44ad', // Purple as primary color
    600: '#7d3c98',
    700: '#6c3483',
    900: '#4a235a',
  },
  secondary: {
    50: '#1a1a1a',
    100: '#262626',
    500: '#27ae60', // Green as secondary color
    600: '#229954',
    700: '#1e8449',
  },
  accent: {
    50: '#1a1a1a',
    100: '#262626',
    500: '#e67e22', // Orange as accent color
    600: '#d35400',
    700: '#a04000',
  },
  neutral: {
    50: '#121212', // Darkest background
    100: '#1a1a1a', // Card background
    200: '#262626', // Borders
    300: '#404040', // Disabled elements
    400: '#6b7280', // Placeholder text
    500: '#9ca3af', // Secondary text
    600: '#d1d5db', // Primary text
    700: '#e5e7eb', // Highlighted text
    800: '#f3f4f6', // Bright text
    900: '#ffffff', // White text
  },
  success: '#27ae60',
  warning: '#f39c12',
  error: '#e74c3c',
  white: '#ffffff',
  black: '#000000',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const FONT_SIZES = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const BORDER_RADIUS = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  full: 9999,
};

export const SHADOWS = {
  sm: {
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  lg: {
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 15,
    elevation: 6,
  },
};

export const MOCK_INTERESTS = [
  'Cannabis', 'Psychedelics', 'Cultivation', 'Extracts', 'Edibles', 'Microdosing',
  'Strains', 'Medicinal', 'Recreational', 'Legalization', 'Advocacy', 'Wellness',
  'Natural Medicine', 'Holistic Health', 'Spiritual Growth', 'Consciousness',
  'Alternative Healing', 'Plant Medicine', 'Underground Culture', 'Community',
];

export const MOCK_SKILLS = [
  'Cultivation', 'Extraction', 'Strain Knowledge', 'Cooking', 'Advocacy',
  'Community Building', 'Harm Reduction', 'Education', 'Research', 'Botany',
  'Chemistry', 'Holistic Health', 'Spiritual Guidance', 'Event Planning',
  'Content Creation', 'Privacy Tech', 'Security', 'Networking',
];