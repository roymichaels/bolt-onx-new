import { ColorValue } from 'react-native';

export const COLORS = {
  primary: {
    50: '#FFF8E1',
    100: '#FFECB3',
    500: '#C88F00', // Gold primary color
    600: '#B37F00',
    700: '#996A00',
    900: '#664600',
  },
  secondary: {
    50: '#f5f8fa',
    100: '#ebeef0',
    500: '#657786', // Secondary gray color
    600: '#5B6B78',
    700: '#505F6A',
  },
  accent: {
    50: '#FFF8E1',
    100: '#FFECB3',
    500: '#C88F00', // Gold accent color
    600: '#B37F00',
    700: '#996A00',
  },
  profile: {
    500: '#1f005c',
    600: '#5b0060',
    700: '#870160',
  },
  neutral: {
    50: '#0E0D0A', // Darkest background
    100: '#1B1A17', // Card background
    200: '#262521', // Borders
    300: '#403F3B', // Disabled text
    400: '#6B6A65', // Placeholder text
    500: '#9E9D96', // Secondary text
    600: '#DAD7CE', // Primary text
    700: '#EDEBE6', // Highlighted text
    800: '#F6F5F2', // Bright text
    900: '#FFFFFF', // White text
  },
  success: '#17BF63',
  warning: '#FFAD1F',
  error: '#E0245E',
  white: '#1B1A17', // Card background in dark mode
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

export const HEADER_GRADIENT: [ColorValue, ColorValue] = [
  '#000000aa',
  '#00000000',
];

export const MOCK_INTERESTS = [
  'Cannabis',
  'Psychedelics',
  'Cultivation',
  'Extracts',
  'Edibles',
  'Microdosing',
  'Strains',
  'Medicinal',
  'Recreational',
  'Legalization',
  'Advocacy',
  'Wellness',
  'Natural Medicine',
  'Holistic Health',
  'Spiritual Growth',
  'Consciousness',
  'Alternative Healing',
  'Plant Medicine',
  'Underground Culture',
  'Community',
];

export const MOCK_SKILLS = [
  'Cultivation',
  'Extraction',
  'Strain Knowledge',
  'Cooking',
  'Advocacy',
  'Community Building',
  'Harm Reduction',
  'Education',
  'Research',
  'Botany',
  'Chemistry',
  'Holistic Health',
  'Spiritual Guidance',
  'Event Planning',
  'Content Creation',
  'Privacy Tech',
  'Security',
  'Networking',
];
