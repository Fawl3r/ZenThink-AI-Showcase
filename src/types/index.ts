/**
 * Comprehensive TypeScript Type Definitions
 * Demonstrates advanced TypeScript usage with complex types,
 * generics, and type safety patterns.
 */

// Base types
export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}

// User and Authentication types
export interface User extends BaseEntity {
  email: string;
  name: string;
  avatar?: string;
  preferences: UserPreferences;
  subscription: Subscription;
  isOnboarded: boolean;
  lastActiveAt: string;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  notifications: NotificationSettings;
  privacy: PrivacySettings;
  accessibility: AccessibilitySettings;
  language: string;
  timezone: string;
}

export interface NotificationSettings {
  push: boolean;
  email: boolean;
  sms: boolean;
  reminders: boolean;
  moodTracking: boolean;
  achievements: boolean;
}

export interface PrivacySettings {
  dataSharing: boolean;
  analytics: boolean;
  crashReporting: boolean;
  personalizedAds: boolean;
}

export interface AccessibilitySettings {
  fontSize: 'small' | 'medium' | 'large';
  highContrast: boolean;
  screenReader: boolean;
  reducedMotion: boolean;
  voiceOver: boolean;
}

// Subscription types
export interface Subscription extends BaseEntity {
  userId: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  trialEnd?: string;
  features: string[];
}

export type SubscriptionPlan = 'free' | 'premium' | 'pro' | 'enterprise';
export type SubscriptionStatus = 'active' | 'canceled' | 'past_due' | 'trialing' | 'incomplete';

// Message and Conversation types
export interface Message extends BaseEntity {
  conversationId: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
  mood?: string;
  sentiment?: SentimentScore;
  suggestions?: string[];
  moodInsights?: string[];
  isError?: boolean;
  metadata?: MessageMetadata;
}

export interface Conversation extends BaseEntity {
  userId: string;
  title: string;
  messageCount: number;
  lastMessage?: string;
  tags: string[];
  isArchived: boolean;
  mood?: string;
  summary?: string;
}

export interface MessageMetadata {
  responseTime?: number;
  wordCount: number;
  language: string;
  topics: string[];
  entities: string[];
}

// AI Response types
export interface AIResponse {
  message: string;
  context: ConversationContext;
  suggestions: string[];
  moodInsights: string[];
  timestamp: string;
  confidence?: number;
  intent?: string;
  entities?: AIEntity[];
}

export interface ConversationContext {
  recentTopics: ConversationTopic[];
  emotionalState: string;
  userGoals: string[];
  preferences: Record<string, any>;
}

export interface ConversationTopic {
  userMessage: string;
  aiResponse: string;
  timestamp: string;
  mood?: string;
}

export interface AIEntity {
  type: 'person' | 'place' | 'emotion' | 'activity' | 'goal';
  value: string;
  confidence: number;
}

// Mood and Analytics types
export interface UserMood {
  current: string;
  intensity: number; // 1-10 scale
  history: MoodEntry[];
  lastUpdated: string;
  trends: MoodTrend[];
}

export interface MoodEntry {
  mood: string;
  timestamp: string;
  context?: string;
  triggers?: string[];
  notes?: string;
}

export interface MoodTrend {
  period: string;
  averageMood: number;
  moodDistribution: Record<string, number>;
  insights: string[];
}

export interface SentimentScore {
  positive: number;
  negative: number;
  neutral: number;
  compound: number;
}

// Analytics and Insights types
export interface AnalyticsData {
  userId: string;
  period: AnalyticsPeriod;
  metrics: AnalyticsMetrics;
  insights: Insight[];
  recommendations: Recommendation[];
}

export type AnalyticsPeriod = 'day' | 'week' | 'month' | 'quarter' | 'year';

export interface AnalyticsMetrics {
  totalMessages: number;
  averageSessionLength: number;
  moodStability: number;
  goalProgress: number;
  featureUsage: Record<string, number>;
  engagementScore: number;
}

export interface Insight {
  type: 'mood' | 'behavior' | 'progress' | 'pattern';
  title: string;
  description: string;
  confidence: number;
  actionable: boolean;
  priority: 'low' | 'medium' | 'high';
}

export interface Recommendation {
  type: 'activity' | 'resource' | 'goal' | 'intervention';
  title: string;
  description: string;
  priority: number;
  estimatedImpact: number;
  timeRequired: number; // in minutes
}

// Voice and Audio types
export interface VoiceSession {
  id: string;
  userId: string;
  duration: number;
  transcript: string;
  sentiment: SentimentScore;
  audioUrl?: string;
  createdAt: string;
}

export interface VoiceSettings {
  enabled: boolean;
  language: string;
  speed: number;
  pitch: number;
  voice: string;
  autoTranscribe: boolean;
}

// API and Service types
export interface ApiResponse<T> {
  data: T;
  success: boolean;
  message?: string;
  errors?: ApiError[];
  metadata?: ResponseMetadata;
}

export interface ApiError {
  code: string;
  message: string;
  field?: string;
  details?: Record<string, any>;
}

export interface ResponseMetadata {
  timestamp: string;
  requestId: string;
  version: string;
  rateLimit?: RateLimitInfo;
}

export interface RateLimitInfo {
  limit: number;
  remaining: number;
  reset: number;
}

// Database and Storage types
export interface DatabaseConfig {
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
  ssl: boolean;
  pool: {
    min: number;
    max: number;
    idle: number;
  };
}

export interface CacheConfig {
  provider: 'redis' | 'memory' | 'file';
  ttl: number;
  maxSize: number;
  compression: boolean;
}

// Component Props types
export interface BaseComponentProps {
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  testID?: string;
}

export interface LoadingProps extends BaseComponentProps {
  isLoading: boolean;
  message?: string;
  size?: 'small' | 'medium' | 'large';
}

export interface ErrorProps extends BaseComponentProps {
  error: string | Error;
  onRetry?: () => void;
  showDetails?: boolean;
}

// Hook types
export interface UseApiOptions {
  immediate?: boolean;
  retries?: number;
  timeout?: number;
  onSuccess?: (data: any) => void;
  onError?: (error: Error) => void;
}

export interface UseApiResult<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
  execute: (...args: any[]) => Promise<T>;
  reset: () => void;
}

// Form types
export interface FormField {
  name: string;
  type: 'text' | 'email' | 'password' | 'number' | 'select' | 'textarea' | 'checkbox' | 'radio';
  label: string;
  placeholder?: string;
  required?: boolean;
  validation?: ValidationRule[];
  options?: SelectOption[];
}

export interface ValidationRule {
  type: 'required' | 'email' | 'minLength' | 'maxLength' | 'pattern' | 'custom';
  value?: any;
  message: string;
}

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

// Navigation types
export interface NavigationRoute {
  name: string;
  component: React.ComponentType<any>;
  options?: any;
}

export interface NavigationState {
  index: number;
  routes: NavigationRoute[];
}

// Theme types
export interface Theme {
  colors: ColorPalette;
  typography: Typography;
  spacing: Spacing;
  borderRadius: BorderRadius;
  shadows: Shadow[];
}

export interface ColorPalette {
  primary: string;
  secondary: string;
  surface: string;
  background: string;
  error: string;
  warning: string;
  success: string;
  info: string;
  onPrimary: string;
  onSecondary: string;
  onSurface: string;
  onBackground: string;
  onError: string;
  onWarning: string;
  onSuccess: string;
  onInfo: string;
}

export interface Typography {
  fontFamily: string;
  fontSize: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
    xxl: number;
  };
  fontWeight: {
    light: number;
    normal: number;
    medium: number;
    semibold: number;
    bold: number;
  };
  lineHeight: {
    tight: number;
    normal: number;
    relaxed: number;
  };
}

export interface Spacing {
  xs: number;
  sm: number;
  md: number;
  lg: number;
  xl: number;
  xxl: number;
}

export interface BorderRadius {
  sm: number;
  md: number;
  lg: number;
  xl: number;
  full: number;
}

export interface Shadow {
  elevation: number;
  shadowColor: string;
  shadowOffset: {
    width: number;
    height: number;
  };
  shadowOpacity: number;
  shadowRadius: number;
}

// Utility types
export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;
export type Required<T, K extends keyof T> = T & { [P in K]-?: T[P] };
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

// Generic types for API responses
export type PaginatedResponse<T> = {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type AsyncState<T> = {
  data: T | null;
  loading: boolean;
  error: string | null;
};

// Event types
export interface AppEvent {
  type: string;
  payload: any;
  timestamp: string;
  userId?: string;
}

export interface EventHandler<T = any> {
  (event: AppEvent & { payload: T }): void;
}

// Configuration types
export interface AppConfig {
  api: {
    baseUrl: string;
    timeout: number;
    retries: number;
  };
  features: {
    voiceEnabled: boolean;
    analyticsEnabled: boolean;
    pushNotifications: boolean;
    offlineMode: boolean;
  };
  limits: {
    maxMessageLength: number;
    maxFileSize: number;
    maxConversations: number;
  };
}
