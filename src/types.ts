export interface User {
  id: string;
  email: string;
  plan: 'free' | 'basic' | 'pro';
  is_admin: boolean;
  created_at: string;
}

export interface AppConfig {
  id?: string;
  name: string;
  url: string;
  icon_url?: string;
  logo_url?: string;
  splash_url?: string;
  splash_duration?: number;
  theme_color?: string;
  package_name?: string;
  version?: string;
  version_code?: number;
  
  // Design
  status_bar_bg_light?: string;
  status_bar_bg_dark?: string;
  status_bar_icon_light?: 'light' | 'dark';
  status_bar_icon_dark?: 'light' | 'dark';
  app_bg_light?: string;
  app_bg_dark?: string;
  loader_bg_light?: string;
  loader_bg_dark?: string;
  pull_to_refresh?: number;
  pull_to_refresh_bg_light?: string;
  
  // Features
  deep_link_scheme?: string;
  deep_link_host?: string;
  
  // Monetization
  admob_enabled?: number;
  admob_app_id?: string;
  admob_banner_id?: string;
  admob_interstitial_id?: string;
  
  // Advanced Build Options
  min_sdk_version?: number;
  target_sdk_version?: number;
  
  // iOS
  ios_team_id?: string;
  ios_bundle_id?: string;
  
  // PWA
  pwa_start_url?: string;
  pwa_display?: 'standalone' | 'minimal-ui' | 'browser';
  pwa_theme_color?: string;
  pwa_background_color?: string;
  
  created_at?: string;
  updated_at?: string;
}

export interface Build {
  id: string;
  app_id: string;
  app_name?: string;
  user_id: string;
  user_email?: string;
  platform: 'android_apk' | 'android_aab' | 'ios_ipa' | 'pwa';
  status: 'queued' | 'building' | 'completed' | 'failed';
  priority: 'normal' | 'high' | 'urgent';
  version_tag?: string;
  version_code?: number;
  progress: number;
  download_url?: string;
  logs?: string;
  started_at?: string;
  completed_at?: string;
  created_at: string;
}

export interface AppVersion {
  id: string;
  app_id: string;
  user_id: string;
  build_id: string;
  version_tag: string;
  config_snapshot: string; // JSON string
  download_url?: string;
  created_at: string;
}

export interface PricingPlan {
  id: string;
  name: string;
  price_monthly: number;
  features: string[];
}
