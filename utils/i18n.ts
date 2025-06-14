import { I18n } from 'i18n-js';
import * as Localization from 'expo-localization';

// Define translations
const translations = {
  en: {
    // Common
    cancel: 'Cancel',
    save: 'Save',
    delete: 'Delete',
    edit: 'Edit',
    loading: 'Loading...',
    error: 'Error',
    success: 'Success',
    
    // Auth
    login: 'Sign In',
    signup: 'Sign Up',
    logout: 'Sign Out',
    username: 'Username',
    password: 'Password',
    fullName: 'Full Name',
    email: 'Email',
    welcomeBack: 'Welcome back',
    createAccount: 'Create account',
    signInToAccount: 'Sign in to your account to continue',
    signUpToConnect: 'Sign up to connect with amazing people',
    
    // Navigation
    home: 'Home',
    discover: 'Discover',
    messages: 'Messages',
    posts: 'Posts',
    profile: 'Profile',
    admin: 'Admin',
    
    // Posts
    createPost: 'Create Post',
    createProduct: 'Create Product',
    post: 'Post',
    product: 'Product',
    content: 'Content',
    price: 'Price',
    category: 'Category',
    location: 'Location',
    deliveryOptions: 'Delivery Options',
    cashOnDelivery: 'Cash on Delivery',
    pickupOnly: 'Pickup Only',
    bankTransfer: 'Bank Transfer',
    mobileMoneyTransfer: 'Mobile Money',
    available: 'Available',
    soldOut: 'Sold Out',
    contactSeller: 'Contact Seller',
    
    // Image Upload
    addImage: 'Add Image',
    takePhoto: 'Take Photo',
    chooseFromLibrary: 'Choose from Library',
    cropImage: 'Crop Image',
    uploadingImage: 'Uploading...',
    
    // Messages
    typeMessage: 'Type a message...',
    sendMessage: 'Send',
    noConversations: 'No conversations yet',
    startConversation: 'Start a conversation or create a group!',
    
    // Profile
    editProfile: 'Edit Profile',
    bio: 'Bio',
    interests: 'Interests',
    followers: 'Followers',
    following: 'Following',
    
    // Discovery
    searchPeople: 'Search people...',
    noUsersFound: 'No users found',
    tryDifferentSearch: 'Try a different search term',
    
    // Validation
    usernameRequired: 'Username is required',
    passwordRequired: 'Password is required',
    fullNameRequired: 'Full name is required',
    contentRequired: 'Please enter some content',
    priceRequired: 'Please enter a valid price',
    categoryRequired: 'Please enter a category',
    
    // Permissions
    permissionNeeded: 'Permission needed',
    cameraPermission: 'Please grant permission to access camera',
    libraryPermission: 'Please grant permission to access your photo library',
  },
  he: {
    // Common
    cancel: 'ביטול',
    save: 'שמירה',
    delete: 'מחיקה',
    edit: 'עריכה',
    loading: 'טוען...',
    error: 'שגיאה',
    success: 'הצלחה',
    
    // Auth
    login: 'התחברות',
    signup: 'הרשמה',
    logout: 'התנתקות',
    username: 'שם משתמש',
    password: 'סיסמה',
    fullName: 'שם מלא',
    email: 'אימייל',
    welcomeBack: 'ברוך שובך',
    createAccount: 'יצירת חשבון',
    signInToAccount: 'התחבר לחשבון שלך כדי להמשיך',
    signUpToConnect: 'הירשם כדי להתחבר עם אנשים מדהימים',
    
    // Navigation
    home: 'בית',
    discover: 'גילוי',
    messages: 'הודעות',
    posts: 'פוסטים',
    profile: 'פרופיל',
    admin: 'ניהול',
    
    // Posts
    createPost: 'יצירת פוסט',
    createProduct: 'יצירת מוצר',
    post: 'פוסט',
    product: 'מוצר',
    content: 'תוכן',
    price: 'מחיר',
    category: 'קטגוריה',
    location: 'מיקום',
    deliveryOptions: 'אפשרויות משלוח',
    cashOnDelivery: 'תשלום במזומן בעת המסירה',
    pickupOnly: 'איסוף עצמי בלבד',
    bankTransfer: 'העברה בנקאית',
    mobileMoneyTransfer: 'כסף נייד',
    available: 'זמין',
    soldOut: 'אזל מהמלאי',
    contactSeller: 'צור קשר עם המוכר',
    
    // Image Upload
    addImage: 'הוספת תמונה',
    takePhoto: 'צילום תמונה',
    chooseFromLibrary: 'בחירה מהגלריה',
    cropImage: 'חיתוך תמונה',
    uploadingImage: 'מעלה...',
    
    // Messages
    typeMessage: 'הקלד הודעה...',
    sendMessage: 'שלח',
    noConversations: 'אין שיחות עדיין',
    startConversation: 'התחל שיחה או צור קבוצה!',
    
    // Profile
    editProfile: 'עריכת פרופיל',
    bio: 'ביוגרפיה',
    interests: 'תחומי עניין',
    followers: 'עוקבים',
    following: 'עוקב אחרי',
    
    // Discovery
    searchPeople: 'חיפוש אנשים...',
    noUsersFound: 'לא נמצאו משתמשים',
    tryDifferentSearch: 'נסה מונח חיפוש אחר',
    
    // Validation
    usernameRequired: 'שם משתמש נדרש',
    passwordRequired: 'סיסמה נדרשת',
    fullNameRequired: 'שם מלא נדרש',
    contentRequired: 'אנא הזן תוכן כלשהו',
    priceRequired: 'אנא הזן מחיר תקין',
    categoryRequired: 'אנא הזן קטגוריה',
    
    // Permissions
    permissionNeeded: 'נדרשת הרשאה',
    cameraPermission: 'אנא תן הרשאה לגישה למצלמה',
    libraryPermission: 'אנא תן הרשאה לגישה לגלריית התמונות שלך',
  },
};

// Create i18n instance
const i18n = new I18n(translations);

// Set the locale based on device settings
i18n.locale = Localization.locale;

// Enable fallback to English if translation is missing
i18n.enableFallback = true;
i18n.defaultLocale = 'en';

export default i18n;

// Helper function to get current locale
export const getCurrentLocale = () => i18n.locale;

// Helper function to check if current locale is RTL
export const isRTL = () => {
  const rtlLanguages = ['he', 'ar', 'fa', 'ur'];
  return rtlLanguages.includes(i18n.locale.split('-')[0]);
};

// Helper function to set locale manually
export const setLocale = (locale: string) => {
  i18n.locale = locale;
};