export const COLORS = {
  primary: {
    50: '#eef2ff',
    100: '#e0e7ff',
    500: '#6366f1',
    600: '#4f46e5',
    700: '#4338ca',
    900: '#312e81',
  },
  secondary: {
    50: '#ecfdf5',
    100: '#d1fae5',
    500: '#10b981',
    600: '#059669',
    700: '#047857',
  },
  accent: {
    50: '#fdf2f8',
    100: '#fce7f3',
    500: '#ec4899',
    600: '#db2777',
    700: '#be185d',
  },
  neutral: {
    50: '#18181b',
    100: '#27272a',
    200: '#3f3f46',
    300: '#52525b',
    400: '#71717a',
    500: '#a1a1aa',
    600: '#d4d4d8',
    700: '#e4e4e7',
    800: '#f4f4f5',
    900: '#09090b',
  },
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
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
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  lg: {
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 15,
    elevation: 5,
  },
};

export const BUSINESS_CATEGORIES = [
  'Cannabis',
  'Psychedelics',
  'Wellness',
  'Cultivation',
  'Accessories',
  'Education',
  'Community',
  'Events',
  'Art & Culture',
  'Other',
];

export const MOCK_INTERESTS = [
  'Cannabis', 'Psychedelics', 'Cultivation', 'Wellness', 'Meditation', 
  'Holistic Health', 'Art', 'Music', 'Nature', 'Sustainability',
  'Activism', 'Education', 'Community', 'Spirituality', 'Technology',
  'Privacy', 'Security', 'Decentralization', 'Alternative Medicine', 'Research',
];

export const MOCK_SKILLS = [
  'Cultivation', 'Extraction', 'Formulation', 'Botany', 'Chemistry',
  'Herbalism', 'Mycology', 'Wellness Coaching', 'Community Building', 'Education',
  'Content Creation', 'Advocacy', 'Security', 'Privacy', 'Blockchain',
  'Decentralized Systems', 'Natural Medicine', 'Research', 'Harm Reduction', 'Sustainability',
];