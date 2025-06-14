export const COLORS = {
  primary: {
    50: '#e8f5fd',
    100: '#d1ebfb',
    500: '#1DA1F2', // Twitter blue as primary color
    600: '#1A91DA',
    700: '#1681C2',
    900: '#0D4D73',
  },
  secondary: {
    50: '#f5f8fa',
    100: '#ebeef0',
    500: '#657786', // Twitter secondary color
    600: '#5B6B78',
    700: '#505F6A',
  },
  accent: {
    50: '#f5f8fa',
    100: '#ebeef0',
    500: '#E1E8ED', // Twitter accent color
    600: '#AAB8C2',
    700: '#657786',
  },
  neutral: {
    50: '#15202B', // Darkest background (Twitter dark mode)
    100: '#192734', // Card background
    200: '#22303C', // Borders
    300: '#8899A6', // Disabled elements/Secondary text
    400: '#8899A6', // Placeholder text
    500: '#8899A6', // Secondary text
    600: '#FFFFFF', // Primary text
    700: '#FFFFFF', // Highlighted text
    800: '#FFFFFF', // Bright text
    900: '#FFFFFF', // White text
  },
  success: '#17BF63', // Twitter green
  warning: '#FFAD1F', // Twitter yellow
  error: '#E0245E', // Twitter red
  white: '#192734', // Card background in dark mode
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

export const BREAKPOINTS = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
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
  xl: {
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.5,
    shadowRadius: 30,
    elevation: 8,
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