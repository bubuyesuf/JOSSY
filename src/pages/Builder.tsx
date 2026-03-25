import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { User, AppConfig, Build, AppVersion } from '../types';
import { 
  Globe, Smartphone, Palette, Zap, Rocket, ArrowLeft, ArrowRight, 
  Check, Loader2, Upload, Layout, Bell, DollarSign, Shield, 
  Smartphone as IosIcon, AppWindow as PwaIcon, Info, AlertCircle, 
  Terminal, Download, RefreshCw, Clock, History, Trash2, Save
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from "@google/genai";
import AppPreview from '../components/AppPreview';
import LogViewer from '../components/LogViewer';
import { doc, onSnapshot, updateDoc, addDoc, collection, query, where, orderBy, getDocs, deleteDoc, Timestamp } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';

interface BuilderProps {
  user: User;
}

const steps = [
  { id: 'basics', title: 'Basics', icon: Globe },
  { id: 'design', title: 'Design', icon: Palette },
  { id: 'features', title: 'Features', icon: Zap },
  { id: 'platform', title: 'Platform', icon: Smartphone },
  { id: 'build', title: 'Build', icon: Rocket }
];

export default function Builder({ user }: BuilderProps) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [showSaveSuccess, setShowSaveSuccess] = useState(false);
  const [isValidatingUrl, setIsValidatingUrl] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [packageError, setPackageError] = useState<string | null>(null);
  const [builds, setBuilds] = useState<Build[]>([]);
  const [activeBuild, setActiveBuild] = useState<Build | null>(null);
  const [versions, setVersions] = useState<AppVersion[]>([]);
  const [selectedPlatform, setSelectedPlatform] = useState<'android' | 'ios' | 'pwa'>('android');
  const [versionTag, setVersionTag] = useState('1.0.0');
  const [versionCode, setVersionCode] = useState(1);
  const [config, setConfig] = useState<AppConfig>({
    name: '',
    url: 'https://',
    theme_color: '#3b82f6',
    icon_url: 'https://picsum.photos/seed/web2apk-pro-rocket/1024/1024',
    package_name: 'com.myapp.app',
    version: '1.0.0',
    status_bar_bg_light: '#ffffff',
    status_bar_bg_dark: '#000000',
    status_bar_icon_light: 'dark',
    status_bar_icon_dark: 'light',
    app_bg_light: '#ffffff',
    app_bg_dark: '#000000',
    pull_to_refresh: 1,
    pull_to_refresh_bg_light: '#ffffff',
    splash_duration: 3000,
    pwa_start_url: '/',
    pwa_display: 'standalone',
    pwa_theme_color: '#3b82f6',
    pwa_background_color: '#ffffff',
    min_sdk_version: 21,
    target_sdk_version: 34,
    admob_enabled: 0,
    admob_app_id: '',
    admob_banner_id: '',
    admob_interstitial_id: ''
  });

  const [admobErrors, setAdmobErrors] = useState<{
    appId?: string;
    bannerId?: string;
    interstitialId?: string;
  }>({});

  useEffect(() => {
    if (!id) return;

    // Fetch App with real-time updates
    const unsubscribeApp = onSnapshot(doc(db, 'apps', id), (docSnap) => {
      if (docSnap.exists()) {
        const data = { id: docSnap.id, ...docSnap.data() } as AppConfig;
        setConfig(data);
        if (data.package_name) validatePackageName(data.package_name);
        if (data.version) setVersionTag(data.version);
        if (data.version_code) setVersionCode(data.version_code);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `apps/${id}`);
    });

    // Fetch Builds with real-time updates
    const qBuilds = query(
      collection(db, 'builds'), 
      where('app_id', '==', id), 
      where('user_id', '==', user.id),
      orderBy('created_at', 'desc')
    );
    const unsubscribeBuilds = onSnapshot(qBuilds, (snapshot) => {
      const appBuilds = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Build));
      setBuilds(appBuilds);
      
      const active = appBuilds.find(b => b.status === 'building' || b.status === 'queued');
      if (active) {
        setActiveBuild(active);
      } else if (appBuilds.length > 0) {
        setActiveBuild(appBuilds[0]);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'builds');
    });

    fetchVersions();

    return () => {
      unsubscribeApp();
      unsubscribeBuilds();
    };
  }, [id]);

  const fetchVersions = async () => {
    if (!id) return;
    try {
      const q = query(
        collection(db, 'app_versions'), 
        where('app_id', '==', id), 
        where('user_id', '==', user.id),
        orderBy('created_at', 'desc')
      );
      const snapshot = await getDocs(q);
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AppVersion));
      setVersions(data);
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, 'app_versions');
    }
  };

  const validatePackageName = (pkg: string) => {
    const regex = /^[a-z][a-z0-9_]*(\.[a-z0-9_]+)+[0-9a-z_]$/i;
    if (!pkg) {
      setPackageError('Package name is required');
      return false;
    }
    if (!regex.test(pkg)) {
      setPackageError('Invalid package name format (e.g., com.example.app)');
      return false;
    }
    setPackageError(null);
    return true;
  };

  const validateUrl = (url: string) => {
    if (!url || url === 'https://' || url === 'http://') {
      setUrlError('Please enter a website URL');
      return false;
    }

    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      setUrlError('URL must start with http:// or https://');
      return false;
    }

    if (url.includes(' ')) {
      setUrlError('URL cannot contain spaces');
      return false;
    }

    setUrlError(null);
    
    try {
      const parsedUrl = new URL(url);
      const hostname = parsedUrl.hostname;

      // Check for valid hostname structure (e.g., example.com)
      const domainParts = hostname.split('.');
      if (domainParts.length < 2) {
        setUrlError('URL must include a domain name and a TLD (e.g., .com, .org)');
        return false;
      }

      const tld = domainParts[domainParts.length - 1].toLowerCase();
      
      // Basic TLD validation
      if (!/^[a-z]{2,63}$/.test(tld)) {
        setUrlError(`Invalid top-level domain: ".${tld}"`);
        return false;
      }

      return true;
    } catch (e) {
      setUrlError('Please enter a valid URL format (e.g., https://example.com)');
      return false;
    }
  };

  const handleUrlBlur = (url: string) => {
    const isValid = validateUrl(url);
    if (isValid) {
      setIsValidatingUrl(true);
      setTimeout(() => setIsValidatingUrl(false), 800);
    }
  };

  const validateAdMobId = (id: string, type: 'app' | 'unit') => {
    if (!id) return true;
    
    if (type === 'app') {
      const regex = /^ca-app-pub-\d{16}~\d{10}$/;
      return regex.test(id);
    } else {
      const regex = /^ca-app-pub-\d{16}\/\d{10}$/;
      return regex.test(id);
    }
  };

  const handleAdMobBlur = (field: 'appId' | 'bannerId' | 'interstitialId', value: string) => {
    const type = field === 'appId' ? 'app' : 'unit';
    const isValid = validateAdMobId(value, type);
    
    setAdmobErrors(prev => ({
      ...prev,
      [field]: isValid ? undefined : `Invalid AdMob ${field === 'appId' ? 'App ID' : 'Unit ID'} format`
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const { id: _, ...configData } = config;
      if (id) {
        await updateDoc(doc(db, 'apps', id), {
          ...configData,
          updated_at: Timestamp.now()
        });
      } else {
        const docRef = await addDoc(collection(db, 'apps'), {
          ...configData,
          user_id: user.id,
          created_at: Timestamp.now(),
          updated_at: Timestamp.now()
        });
        navigate(`/builder/${docRef.id}`);
      }
      setShowSaveSuccess(true);
      setTimeout(() => setShowSaveSuccess(false), 3000);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, id ? `apps/${id}` : 'apps');
    } finally {
      setIsSaving(false);
    }
  };

  const startBuild = async (platform: string) => {
    if (!id) return;
    try {
      // Optimistic update
      setActiveBuild({
        id: 'optimistic',
        app_id: id,
        user_id: user.id,
        platform: platform as any,
        status: 'queued',
        priority: 'normal',
        progress: 0,
        created_at: new Date().toISOString()
      });
      setCurrentStep(4);

      const token = await auth.currentUser?.getIdToken();
      const response = await fetch('/api/builds', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          app_id: id,
          platform,
          version_tag: versionTag,
          version_code: versionCode
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to start build');
      }

      const buildData = await response.json();
      console.log('Build started:', buildData.id);
    } catch (e: any) {
      console.error('Build error:', e);
      setActiveBuild(null);
      alert(e.message || 'Failed to start build. Please try again.');
    }
  };

  const nextStep = async () => {
    if (currentStep === 0) {
      if (!config.name || !config.url) return;
      if (!validateUrl(config.url)) return;
    }
    if (currentStep === 2 && config.admob_enabled) {
      const isAppIdValid = validateAdMobId(config.admob_app_id || '', 'app');
      const isBannerValid = validateAdMobId(config.admob_banner_id || '', 'unit');
      const isInterstitialValid = validateAdMobId(config.admob_interstitial_id || '', 'unit');
      
      if (!isAppIdValid || !isBannerValid || !isInterstitialValid) {
        setAdmobErrors({
          appId: isAppIdValid ? undefined : 'Invalid AdMob App ID format',
          bannerId: isBannerValid ? undefined : 'Invalid AdMob Unit ID format',
          interstitialId: isInterstitialValid ? undefined : 'Invalid AdMob Unit ID format'
        });
        return;
      }
    }
    if (currentStep < steps.length - 1) {
      await handleSave();
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) setCurrentStep(currentStep - 1);
  };

  const deleteBuild = async (buildId: string) => {
    try {
      await deleteDoc(doc(db, 'builds', buildId));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `builds/${buildId}`);
    }
  };

  const saveVersion = async (buildId?: string) => {
    try {
      await addDoc(collection(db, 'app_versions'), {
        app_id: id,
        user_id: user.id,
        build_id: buildId || null,
        version_tag: versionTag,
        config_snapshot: JSON.stringify(config),
        created_at: Timestamp.now()
      });
      fetchVersions();
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'app_versions');
    }
  };

  const deleteVersion = async (versionId: string) => {
    try {
      await deleteDoc(doc(db, 'app_versions', versionId));
      fetchVersions();
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `app_versions/${versionId}`);
    }
  };

  const restoreVersion = async (versionId: string) => {
    if (!confirm('Are you sure you want to restore this version? Current settings will be overwritten.')) return;
    try {
      const version = versions.find(v => v.id === versionId);
      if (!version) throw new Error('Version not found');

      const configSnapshot = JSON.parse(version.config_snapshot);
      const { id: _, user_id, created_at, updated_at, ...updates } = configSnapshot;

      await updateDoc(doc(db, 'apps', id!), {
        ...updates,
        updated_at: Timestamp.now()
      });
      
      setCurrentStep(0); // Go back to basics to see restored data
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `apps/${id}`);
    }
  };

  const isUrlValid = config.url && !urlError && /^https?:\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,63}/.test(config.url);
  const hasAdMobErrors = config.admob_enabled === 1 && (!!admobErrors.appId || !!admobErrors.bannerId || !!admobErrors.interstitialId);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Builder Header */}
      <div className="bg-white border-b border-slate-200 sticky top-16 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => navigate('/dashboard')}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-lg transition-all"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h1 className="text-lg font-bold text-slate-900 truncate max-w-[200px]">
                {config.name || 'New Application'}
              </h1>
              {isSaving && <Loader2 className="w-4 h-4 text-indigo-600 animate-spin" />}
            </div>

            <div className="flex items-center gap-6 overflow-x-auto no-scrollbar">
              {steps.map((step, i) => (
                <button 
                  key={step.id}
                  onClick={() => i <= currentStep && setCurrentStep(i)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all whitespace-nowrap ${
                    i === currentStep 
                      ? 'bg-indigo-50 text-indigo-600 font-bold' 
                      : i < currentStep 
                        ? 'text-emerald-600 font-bold' 
                        : 'text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] ${
                    i === currentStep 
                      ? 'bg-indigo-600 text-white' 
                      : i < currentStep 
                        ? 'bg-emerald-600 text-white' 
                        : 'bg-slate-200 text-slate-500'
                  }`}>
                    {i < currentStep ? <Check className="w-3 h-3" /> : i + 1}
                  </div>
                  <span className="text-sm hidden sm:inline">{step.title}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <button 
                onClick={handleSave}
                disabled={isSaving || !config.name}
                className="flex items-center gap-2 px-3 sm:px-4 py-2 text-sm font-bold text-slate-600 hover:text-indigo-600 transition-all disabled:opacity-30"
              >
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span className="hidden xs:inline sm:inline">{showSaveSuccess ? 'Saved!' : 'Save Draft'}</span>
              </button>
              <div className="w-px h-6 bg-slate-200 hidden sm:block mx-1" />
              <button 
                onClick={prevStep}
                disabled={currentStep === 0}
                className="px-4 py-2 text-sm font-bold text-slate-600 hover:text-slate-900 disabled:opacity-30"
              >
                Back
              </button>
              <button 
                onClick={nextStep}
                disabled={currentStep === steps.length - 1 || (currentStep === 0 && (!config.name || !config.url || !!urlError || !!packageError || !isUrlValid)) || (currentStep === 2 && (hasAdMobErrors))}
                className="px-6 py-2 bg-indigo-600 text-white text-sm font-bold rounded-lg hover:bg-indigo-700 transition-all shadow-md shadow-indigo-100 disabled:opacity-50"
              >
                {currentStep === steps.length - 2 ? 'Review' : 'Continue'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Form Area */}
          <div className="lg:col-span-7 space-y-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
                className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8"
              >
                {currentStep === 0 && (
                  <div className="space-y-8">
                    <div>
                      <h2 className="text-2xl font-bold text-slate-900 mb-2">App Basics</h2>
                      <p className="text-slate-500">Tell us about your application's identity.</p>
                    </div>

                    <div className="space-y-6">
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">App Name</label>
                        <input 
                          type="text" 
                          value={config.name || ''}
                          onChange={(e) => setConfig(prev => ({ ...prev, name: e.target.value }))}
                          placeholder="My Awesome App"
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">Website URL</label>
                        <div className="relative">
                          <Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                          <input 
                            type="text" 
                            value={config.url || ''}
                            onChange={(e) => setConfig(prev => ({ ...prev, url: e.target.value }))}
                            onBlur={(e) => handleUrlBlur(e.target.value)}
                            placeholder="https://yourwebsite.com"
                            className={`w-full pl-12 pr-4 py-3 bg-slate-50 border ${urlError ? 'border-red-300' : 'border-slate-200'} rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all`}
                          />
                          {isValidatingUrl && <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-600 animate-spin" />}
                        </div>
                        {urlError && <p className="mt-2 text-xs text-red-500 font-medium">{urlError}</p>}
                        <p className="mt-2 text-xs text-slate-400">This is the website that will be loaded inside your mobile app.</p>
                      </div>

                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">Package Name (Android)</label>
                        <input 
                          type="text" 
                          value={config.package_name || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setConfig(prev => ({ ...prev, package_name: val }));
                            validatePackageName(val);
                          }}
                          onBlur={(e) => validatePackageName(e.target.value)}
                          placeholder="com.company.app"
                          className={`w-full px-4 py-3 bg-slate-50 border ${packageError ? 'border-red-300' : 'border-slate-200'} rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all`}
                        />
                        {packageError && <p className="mt-2 text-xs text-red-500 font-medium">{packageError}</p>}
                        <p className="mt-2 text-xs text-slate-400">Unique identifier for the Play Store. Usually in reverse domain format.</p>
                      </div>
                    </div>
                  </div>
                )}

                {currentStep === 1 && (
                  <div className="space-y-8">
                    <div>
                      <h2 className="text-2xl font-bold text-slate-900 mb-2">Design & Branding</h2>
                      <p className="text-slate-500">Customize the look and feel of your app.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-6">
                        <div>
                          <label className="block text-sm font-bold text-slate-700 mb-2">App Icon (1024×1024 PNG)</label>
                          <div className="flex items-center gap-6">
                            <div className="w-20 h-20 bg-slate-100 rounded-2xl border border-slate-200 flex items-center justify-center overflow-hidden group relative cursor-pointer">
                              {config.icon_url ? (
                                <img src={config.icon_url} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              ) : (
                                <Upload className="text-slate-400 w-6 h-6 group-hover:text-indigo-600 transition-colors" />
                              )}
                              <input 
                                type="file" 
                                accept="image/png"
                                className="absolute inset-0 opacity-0 cursor-pointer"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    const reader = new FileReader();
                                    reader.onloadend = () => {
                                      setConfig(prev => ({ ...prev, icon_url: reader.result as string }));
                                    };
                                    reader.readAsDataURL(file);
                                  }
                                }}
                              />
                            </div>
                            <div className="flex-grow">
                              <p className="text-[10px] leading-relaxed text-slate-400 max-w-[180px]">Recommended: 1024×1024px PNG with no transparency for best results.</p>
                            </div>
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-bold text-slate-700 mb-2">App Logo (PNG)</label>
                          <div className="flex items-center gap-6">
                            <div className="w-20 h-20 bg-slate-100 rounded-2xl border-2 border-indigo-500 flex items-center justify-center overflow-hidden group relative cursor-pointer shadow-[0_0_0_4px_rgba(99,102,241,0.1)]">
                              {config.logo_url ? (
                                <img src={config.logo_url} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              ) : (
                                <Upload className="text-slate-400 w-6 h-6 group-hover:text-indigo-600 transition-colors" />
                              )}
                              <input 
                                type="file" 
                                accept="image/png"
                                className="absolute inset-0 opacity-0 cursor-pointer"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    const reader = new FileReader();
                                    reader.onloadend = () => {
                                      setConfig(prev => ({ ...prev, logo_url: reader.result as string }));
                                    };
                                    reader.readAsDataURL(file);
                                  }
                                }}
                              />
                            </div>
                            <div className="flex-grow">
                              <p className="text-[10px] text-slate-400">Logo for inside the app.</p>
                            </div>
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-bold text-slate-700 mb-2">Splash Screen Image</label>
                          <input 
                            type="text" 
                            value={config.splash_url || ''}
                            onChange={(e) => setConfig(prev => ({ ...prev, splash_url: e.target.value }))}
                            placeholder="https://example.com/splash.png"
                            className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                          />
                        </div>
                      </div>

                      <div className="space-y-6">
                        <div>
                          <label className="block text-sm font-bold text-slate-700 mb-2">Theme Color</label>
                          <div className="flex items-center gap-4">
                            <span className="text-sm font-medium text-slate-900 w-12">{config.theme_color?.substring(0, 5) || '#3b82'}</span>
                            <div className="flex-grow relative">
                              <input 
                                type="text" 
                                value={config.theme_color || '#3b82f6'}
                                onChange={(e) => setConfig(prev => ({ ...prev, theme_color: e.target.value }))}
                                className="w-full px-4 py-3 bg-indigo-50/30 border border-slate-100 rounded-xl text-sm font-mono focus:ring-2 focus:ring-indigo-500/20 outline-none"
                              />
                              <input 
                                type="color" 
                                value={config.theme_color || '#3b82f6'}
                                onChange={(e) => setConfig(prev => ({ ...prev, theme_color: e.target.value }))}
                                className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg border-none cursor-pointer overflow-hidden opacity-0"
                              />
                            </div>
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-bold text-slate-700 mb-2">Status Bar Style</label>
                          <div className="grid grid-cols-2 gap-3 mb-4">
                            <button 
                              onClick={() => setConfig(prev => ({ ...prev, status_bar_icon_light: 'dark' }))}
                              className={`p-3 rounded-xl border text-xs font-bold transition-all ${config.status_bar_icon_light === 'dark' ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-white border-slate-200 text-slate-500'}`}
                            >
                              Dark Icons
                            </button>
                            <button 
                              onClick={() => setConfig(prev => ({ ...prev, status_bar_icon_light: 'light' }))}
                              className={`p-3 rounded-xl border text-xs font-bold transition-all ${config.status_bar_icon_light === 'light' ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-white border-slate-200 text-slate-500'}`}
                            >
                              Light Icons
                            </button>
                          </div>
                          
                          <div className="flex items-center gap-4">
                            <span className="text-sm font-medium text-slate-900 w-12">{config.status_bar_bg_light || '#ffffff'}</span>
                            <div className="flex-grow relative">
                              <input 
                                type="text" 
                                value={config.status_bar_bg_light || '#ffffff'}
                                onChange={(e) => setConfig(prev => ({ ...prev, status_bar_bg_light: e.target.value }))}
                                className="w-full px-4 py-3 bg-indigo-50/30 border border-slate-100 rounded-xl text-sm font-mono focus:ring-2 focus:ring-indigo-500/20 outline-none"
                                placeholder="Status Bar Color"
                              />
                              <input 
                                type="color" 
                                value={config.status_bar_bg_light || '#ffffff'}
                                onChange={(e) => setConfig(prev => ({ ...prev, status_bar_bg_light: e.target.value }))}
                                className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg border-none cursor-pointer overflow-hidden opacity-0"
                              />
                            </div>
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-bold text-slate-700 mb-2">App Background Color</label>
                          <div className="flex items-center gap-4">
                            <span className="text-sm font-medium text-slate-900 w-12">{config.app_bg_light || '#ffffff'}</span>
                            <div className="flex-grow relative">
                              <input 
                                type="text" 
                                value={config.app_bg_light || '#ffffff'}
                                onChange={(e) => setConfig(prev => ({ ...prev, app_bg_light: e.target.value }))}
                                className="w-full px-4 py-3 bg-indigo-50/30 border border-slate-100 rounded-xl text-sm font-mono focus:ring-2 focus:ring-indigo-500/20 outline-none"
                                placeholder="App Background"
                              />
                              <input 
                                type="color" 
                                value={config.app_bg_light || '#ffffff'}
                                onChange={(e) => setConfig(prev => ({ ...prev, app_bg_light: e.target.value }))}
                                className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg border-none cursor-pointer overflow-hidden opacity-0"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {currentStep === 2 && (
                  <div className="space-y-8">
                    <div>
                      <h2 className="text-2xl font-bold text-slate-900 mb-2">Native Features</h2>
                      <p className="text-slate-500">Enable powerful native capabilities for your app.</p>
                    </div>

                    <div className="space-y-6">
                      <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
                        <div className="flex items-center justify-between mb-6">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center">
                              <Terminal className="text-indigo-600 w-5 h-5" />
                            </div>
                            <div>
                              <h3 className="font-bold text-slate-900">Deep Linking</h3>
                              <p className="text-xs text-slate-500">Configure deep link scheme and host.</p>
                            </div>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Scheme</label>
                            <input 
                              type="text" 
                              value={config.deep_link_scheme || ''}
                              onChange={(e) => setConfig(prev => ({ ...prev, deep_link_scheme: e.target.value }))}
                              placeholder="myapp"
                              className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Host</label>
                            <input 
                              type="text" 
                              value={config.deep_link_host || ''}
                              onChange={(e) => setConfig(prev => ({ ...prev, deep_link_host: e.target.value }))}
                              placeholder="example.com"
                              className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
                        <div className="flex items-center justify-between mb-6">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center">
                              <DollarSign className="text-emerald-600 w-5 h-5" />
                            </div>
                            <div>
                              <h3 className="font-bold text-slate-900">AdMob Monetization</h3>
                              <p className="text-xs text-slate-500">Display ads in your application.</p>
                            </div>
                          </div>
                          <button 
                            onClick={() => setConfig(prev => ({ ...prev, admob_enabled: prev.admob_enabled ? 0 : 1 }))}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${config.admob_enabled ? 'bg-indigo-600' : 'bg-slate-200'}`}
                          >
                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${config.admob_enabled ? 'translate-x-6' : 'translate-x-1'}`} />
                          </button>
                        </div>

                        {config.admob_enabled === 1 && (
                          <motion.div 
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            className="space-y-4 pt-4 border-t border-slate-200"
                          >
                            <div>
                              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">AdMob App ID</label>
                              <input 
                                type="text" 
                                value={config.admob_app_id || ''}
                                onChange={(e) => setConfig(prev => ({ ...prev, admob_app_id: e.target.value }))}
                                onBlur={(e) => handleAdMobBlur('appId', e.target.value)}
                                placeholder="ca-app-pub-xxxxxxxxxxxxxxxx~xxxxxxxxxx"
                                className={`w-full px-4 py-2 bg-white border ${admobErrors.appId ? 'border-red-300' : 'border-slate-200'} rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500`}
                              />
                              {admobErrors.appId && <p className="mt-1 text-[10px] text-red-500">{admobErrors.appId}</p>}
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Banner Ad Unit ID</label>
                                <input 
                                  type="text" 
                                  value={config.admob_banner_id || ''}
                                  onChange={(e) => setConfig(prev => ({ ...prev, admob_banner_id: e.target.value }))}
                                  onBlur={(e) => handleAdMobBlur('bannerId', e.target.value)}
                                  placeholder="ca-app-pub-xxxxxxxxxxxxxxxx/xxxxxxxxxx"
                                  className={`w-full px-4 py-2 bg-white border ${admobErrors.bannerId ? 'border-red-300' : 'border-slate-200'} rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500`}
                                />
                                {admobErrors.bannerId && <p className="mt-1 text-[10px] text-red-500">{admobErrors.bannerId}</p>}
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Interstitial Ad Unit ID</label>
                                <input 
                                  type="text" 
                                  value={config.admob_interstitial_id || ''}
                                  onChange={(e) => setConfig(prev => ({ ...prev, admob_interstitial_id: e.target.value }))}
                                  onBlur={(e) => handleAdMobBlur('interstitialId', e.target.value)}
                                  placeholder="ca-app-pub-xxxxxxxxxxxxxxxx/xxxxxxxxxx"
                                  className={`w-full px-4 py-2 bg-white border ${admobErrors.interstitialId ? 'border-red-300' : 'border-slate-200'} rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500`}
                                />
                                {admobErrors.interstitialId && <p className="mt-1 text-[10px] text-red-500">{admobErrors.interstitialId}</p>}
                              </div>
                            </div>
                            <div className="p-3 bg-amber-50 rounded-lg border border-amber-100 flex gap-3">
                              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                              <p className="text-[10px] text-amber-700">
                                Make sure to use the correct IDs from your AdMob dashboard. Using invalid IDs will cause ads to not display or may lead to app crashes.
                              </p>
                            </div>
                          </motion.div>
                        )}
                      </div>

                    </div>
                  </div>
                )}

                {currentStep === 3 && (
                  <div className="space-y-8">
                    <div>
                      <h2 className="text-2xl font-bold text-slate-900 mb-2">Target Platforms</h2>
                      <p className="text-slate-500">Choose where your app will be available.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <button 
                        onClick={() => setSelectedPlatform('android')}
                        className={`p-6 rounded-2xl text-center flex flex-col items-center gap-4 transition-all border-2 ${selectedPlatform === 'android' ? 'bg-indigo-50 border-indigo-600' : 'bg-white border-slate-200 hover:border-indigo-600'}`}
                      >
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-lg ${selectedPlatform === 'android' ? 'bg-indigo-600 shadow-indigo-100' : 'bg-slate-100'}`}>
                          <Smartphone className={`${selectedPlatform === 'android' ? 'text-white' : 'text-slate-400'} w-6 h-6`} />
                        </div>
                        <div>
                          <h3 className={`font-bold ${selectedPlatform === 'android' ? 'text-indigo-900' : 'text-slate-900'}`}>Android</h3>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">APK & AAB</p>
                        </div>
                        {selectedPlatform === 'android' && <Check className="w-5 h-5 text-indigo-600" />}
                      </button>

                      <button 
                        disabled={user.plan !== 'pro'}
                        onClick={() => setSelectedPlatform('ios')}
                        className={`p-6 rounded-2xl text-center flex flex-col items-center gap-4 transition-all border-2 ${selectedPlatform === 'ios' ? 'bg-indigo-50 border-indigo-600' : user.plan === 'pro' ? 'bg-white border-slate-200 hover:border-indigo-600' : 'bg-slate-50 border-slate-100 opacity-60 cursor-not-allowed'}`}
                      >
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-lg ${selectedPlatform === 'ios' ? 'bg-slate-900' : 'bg-slate-100'}`}>
                          <IosIcon className={`${selectedPlatform === 'ios' ? 'text-white' : 'text-slate-400'} w-6 h-6`} />
                        </div>
                        <div>
                          <h3 className={`font-bold ${selectedPlatform === 'ios' ? 'text-indigo-900' : 'text-slate-900'}`}>iOS</h3>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">IPA File</p>
                        </div>
                        {selectedPlatform === 'ios' && <Check className="w-5 h-5 text-indigo-600" />}
                        {user.plan !== 'pro' && <Shield className="w-4 h-4 text-slate-400" />}
                      </button>

                      <button 
                        onClick={() => setSelectedPlatform('pwa')}
                        className={`p-6 rounded-2xl text-center flex flex-col items-center gap-4 transition-all border-2 ${selectedPlatform === 'pwa' ? 'bg-indigo-50 border-indigo-600' : 'bg-white border-slate-200 hover:border-indigo-600'}`}
                      >
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-lg ${selectedPlatform === 'pwa' ? 'bg-emerald-600 shadow-emerald-100' : 'bg-slate-100'}`}>
                          <PwaIcon className={`${selectedPlatform === 'pwa' ? 'text-white' : 'text-slate-400'} w-6 h-6`} />
                        </div>
                        <div>
                          <h3 className={`font-bold ${selectedPlatform === 'pwa' ? 'text-indigo-900' : 'text-slate-900'}`}>PWA</h3>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Progressive Web App</p>
                        </div>
                        {selectedPlatform === 'pwa' && <Check className="w-5 h-5 text-indigo-600" />}
                      </button>
                    </div>

                    {selectedPlatform === 'android' && (
                      <div className="h-4" />
                    )}

                    {selectedPlatform === 'ios' && user.plan === 'pro' && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-6 bg-slate-900 rounded-2xl text-white"
                      >
                        <h3 className="font-bold mb-4 flex items-center gap-2">
                          <Shield className="w-4 h-4 text-indigo-400" /> iOS Build Configuration
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Apple Team ID</label>
                            <input 
                              type="text" 
                              value={config.ios_team_id || ''}
                              onChange={(e) => setConfig(prev => ({ ...prev, ios_team_id: e.target.value }))}
                              placeholder="ABC123XYZ"
                              className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-sm text-white outline-none focus:border-indigo-500"
                            />
                            <p className="mt-1 text-[10px] text-slate-500">Found in your Apple Developer Account under Membership.</p>
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Bundle Identifier</label>
                            <input 
                              type="text" 
                              value={config.ios_bundle_id || ''}
                              onChange={(e) => setConfig(prev => ({ ...prev, ios_bundle_id: e.target.value }))}
                              placeholder="com.company.app"
                              className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-sm text-white outline-none focus:border-indigo-500"
                            />
                            <p className="mt-1 text-[10px] text-slate-500">Must match your App ID in App Store Connect.</p>
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {selectedPlatform === 'pwa' && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-6 bg-emerald-50 rounded-2xl border border-emerald-100"
                      >
                        <h3 className="font-bold text-emerald-900 mb-4 flex items-center gap-2">
                          <PwaIcon className="w-4 h-4 text-emerald-600" /> PWA Manifest Configuration
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-4">
                            <div>
                              <label className="block text-[10px] font-bold text-emerald-700 uppercase mb-1">Start URL</label>
                              <input 
                                type="text" 
                                value={config.pwa_start_url || '/'}
                                onChange={(e) => setConfig(prev => ({ ...prev, pwa_start_url: e.target.value }))}
                                placeholder="/"
                                className="w-full px-4 py-2 bg-white border border-emerald-200 rounded-lg text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-emerald-700 uppercase mb-1">Display Mode</label>
                              <select 
                                value={config.pwa_display || 'standalone'}
                                onChange={(e) => setConfig(prev => ({ ...prev, pwa_display: e.target.value as any }))}
                                className="w-full px-4 py-2 bg-white border border-emerald-200 rounded-lg text-sm"
                              >
                                <option value="standalone">Standalone (Native Feel)</option>
                                <option value="minimal-ui">Minimal UI</option>
                                <option value="browser">Browser</option>
                              </select>
                            </div>
                          </div>
                          <div className="space-y-4">
                            <div>
                              <label className="block text-[10px] font-bold text-emerald-700 uppercase mb-1">Theme Color</label>
                              <div className="flex gap-2">
                                <input 
                                  type="color" 
                                  value={config.pwa_theme_color || '#3b82f6'}
                                  onChange={(e) => setConfig(prev => ({ ...prev, pwa_theme_color: e.target.value }))}
                                  className="w-10 h-10 rounded-lg border-none cursor-pointer"
                                />
                                <input 
                                  type="text" 
                                  value={config.pwa_theme_color || '#3b82f6'}
                                  onChange={(e) => setConfig(prev => ({ ...prev, pwa_theme_color: e.target.value }))}
                                  className="flex-grow px-4 py-2 bg-white border border-emerald-200 rounded-lg text-sm font-mono"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-emerald-700 uppercase mb-1">Background Color</label>
                              <div className="flex gap-2">
                                <input 
                                  type="color" 
                                  value={config.pwa_background_color || '#ffffff'}
                                  onChange={(e) => setConfig(prev => ({ ...prev, pwa_background_color: e.target.value }))}
                                  className="w-10 h-10 rounded-lg border-none cursor-pointer"
                                />
                                <input 
                                  type="text" 
                                  value={config.pwa_background_color || '#ffffff'}
                                  onChange={(e) => setConfig(prev => ({ ...prev, pwa_background_color: e.target.value }))}
                                  className="flex-grow px-4 py-2 bg-white border border-emerald-200 rounded-lg text-sm font-mono"
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </div>
                )}

                {currentStep === 4 && (
                  <div className="space-y-8">
                    <div>
                      <h2 className="text-2xl font-bold text-slate-900 mb-2">Build & Download</h2>
                      <p className="text-slate-500">Review your settings and start the build process.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-6">
                        <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                          <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                            <Info className="w-4 h-4 text-indigo-600" /> App Summary
                          </h3>
                          <div className="space-y-3">
                            <div className="flex justify-between text-sm">
                              <span className="text-slate-500">Name</span>
                              <span className="font-bold text-slate-900">{config.name}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-slate-500">URL</span>
                              <span className="font-bold text-slate-900 truncate max-w-[150px]">{config.url}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-slate-500">Package</span>
                              <span className="font-bold text-slate-900">{config.package_name}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-slate-500">Plan</span>
                              <span className="font-bold text-indigo-600 uppercase">{user.plan}</span>
                            </div>
                          </div>
                        </div>

                        <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                          <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                            <History className="w-4 h-4 text-indigo-600" /> Version Info
                          </h3>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Version Tag</label>
                              <input 
                                type="text" 
                                value={versionTag}
                                onChange={(e) => setVersionTag(e.target.value)}
                                placeholder="e.g. 1.0.0"
                                className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-900"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Version Code</label>
                              <input 
                                type="number" 
                                value={versionCode}
                                onChange={(e) => setVersionCode(parseInt(e.target.value) || 1)}
                                placeholder="e.g. 1"
                                className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-900"
                              />
                            </div>
                          </div>
                          <button 
                            onClick={() => saveVersion()}
                            className="mt-4 w-full py-2 bg-slate-100 text-slate-600 text-xs font-bold rounded-xl hover:bg-slate-200 transition-all flex items-center justify-center gap-2"
                          >
                            <History className="w-3 h-3" /> Save Current Snapshot
                          </button>
                          <p className="mt-2 text-[10px] text-slate-400 italic">
                            Used to identify this specific build in your history.
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col gap-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <button 
                            onClick={() => startBuild('android_apk')}
                            disabled={!!activeBuild}
                            className="w-full py-4 bg-indigo-600 text-white font-bold rounded-2xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 flex items-center justify-center gap-3 disabled:opacity-50"
                          >
                            <Rocket className="w-5 h-5" /> Android APK
                          </button>
                          <button 
                            onClick={() => startBuild('android_aab')}
                            disabled={!!activeBuild || user.plan === 'free'}
                            className={`w-full py-4 bg-emerald-600 text-white font-bold rounded-2xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 flex items-center justify-center gap-3 disabled:opacity-50 ${user.plan === 'free' ? 'grayscale opacity-70' : ''}`}
                          >
                            <PwaIcon className="w-5 h-5" /> Android AAB
                            {user.plan === 'free' && <Shield className="w-3 h-3" />}
                          </button>
                        </div>
                        {user.plan === 'pro' && (
                          <button 
                            onClick={() => startBuild('ios_ipa')}
                            disabled={!!activeBuild}
                            className="w-full py-4 bg-slate-900 text-white font-bold rounded-2xl hover:bg-black transition-all shadow-lg shadow-slate-200 flex items-center justify-center gap-3 disabled:opacity-50"
                          >
                            <IosIcon className="w-5 h-5" /> Start iOS Build (IPA)
                          </button>
                        )}
                        <button 
                          onClick={() => startBuild('pwa')}
                          disabled={!!activeBuild}
                          className="w-full py-4 bg-white border-2 border-slate-200 text-slate-900 font-bold rounded-2xl hover:bg-slate-50 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                        >
                          <RefreshCw className="w-5 h-5" /> Generate PWA
                        </button>
                      </div>
                    </div>

                    {activeBuild && (
                      <div className="mt-8">
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="font-bold text-slate-900 flex items-center gap-2">
                            <Terminal className="w-4 h-4 text-indigo-600" /> Build Progress
                          </h3>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-indigo-600 uppercase tracking-widest">{activeBuild.status}</span>
                            <span className="text-xs font-bold text-slate-400">{activeBuild.progress}%</span>
                          </div>
                        </div>
                        <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden mb-6">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${activeBuild.progress}%` }}
                            className="h-full bg-indigo-600"
                          />
                        </div>

                        {activeBuild.status === 'completed' && activeBuild.download_url && (
                          <motion.div 
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="mb-6 p-8 bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100 rounded-3xl flex flex-col items-center text-center gap-6 shadow-xl shadow-emerald-100/50"
                          >
                            <div className="w-16 h-16 bg-emerald-500 rounded-full flex items-center justify-center shadow-lg shadow-emerald-200 animate-bounce">
                              <Check className="w-8 h-8 text-white" />
                            </div>
                            <div>
                              <h4 className="text-xl font-black text-emerald-900 mb-1">Build Ready!</h4>
                              <p className="text-emerald-700 font-medium">Your {activeBuild.platform.replace('_', ' ').toUpperCase()} is ready for download.</p>
                            </div>
                            <a 
                              href={activeBuild.download_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full sm:w-auto px-12 py-4 bg-emerald-600 text-white font-black text-lg rounded-2xl hover:bg-emerald-700 transition-all shadow-2xl shadow-emerald-200 flex items-center justify-center gap-3 group"
                            >
                              <Download className="w-6 h-6 group-hover:translate-y-1 transition-transform" /> 
                              Download Now
                            </a>
                            <p className="text-[10px] text-emerald-600/60 font-bold uppercase tracking-widest">
                              Version {activeBuild.version_tag} • Build #{activeBuild.id}
                            </p>
                          </motion.div>
                        )}

                        <LogViewer logs={activeBuild.logs || ''} />
                      </div>
                    )}

                    {builds.length > 0 && (
                      <div className="mt-12">
                        <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                          <History className="w-4 h-4 text-indigo-600" /> Recent Builds
                        </h3>
                        <div className="space-y-3">
                          {builds.slice(0, 5).map((build) => (
                            <div key={build.id} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                                  build.platform.includes('android') ? 'bg-indigo-50 text-indigo-600' : 
                                  build.platform.includes('ios') ? 'bg-slate-900 text-white' : 'bg-emerald-50 text-emerald-600'
                                }`}>
                                  {build.platform.includes('android') ? <Smartphone className="w-5 h-5" /> : 
                                   build.platform.includes('ios') ? <IosIcon className="w-5 h-5" /> : <PwaIcon className="w-5 h-5" />}
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-bold text-slate-900 text-sm">{build.platform.replace('_', ' ').toUpperCase()}</span>
                                    <StatusBadge status={build.status} />
                                  </div>
                                  <p className="text-[10px] text-slate-400">
                                    v{build.version_tag} ({build.version_code}) • {new Date(build.created_at).toLocaleString()}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                {build.status === 'completed' && build.download_url && (
                                  <>
                                    <button 
                                      onClick={() => saveVersion(build.id)}
                                      className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all"
                                      title="Save as Version"
                                    >
                                      <History className="w-4 h-4" />
                                    </button>
                                    <a 
                                      href={build.download_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                                      title="Download"
                                    >
                                      <Download className="w-4 h-4" />
                                    </a>
                                  </>
                                )}
                                <button 
                                  onClick={() => deleteBuild(build.id)}
                                  className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                                  title="Delete"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {versions.length > 0 && (
                      <div className="mt-12">
                        <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                          <History className="w-4 h-4 text-emerald-600" /> Saved Versions
                        </h3>
                        <div className="space-y-3">
                          {versions.map((v) => (
                            <div key={v.id} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
                                  <History className="w-5 h-5" />
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-bold text-slate-900 text-sm">Version {v.version_tag}</span>
                                    {v.download_url && <span className="text-[10px] bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full font-bold">HAS BUILD</span>}
                                  </div>
                                  <p className="text-[10px] text-slate-400">
                                    Saved on {new Date(v.created_at).toLocaleString()}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                {v.download_url && (
                                  <a 
                                    href={v.download_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                                    title="Download Build"
                                  >
                                    <Download className="w-4 h-4" />
                                  </a>
                                )}
                                <button 
                                  onClick={() => restoreVersion(v.id)}
                                  className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all"
                                  title="Restore Settings"
                                >
                                  <RefreshCw className="w-4 h-4" />
                                </button>
                                <button 
                                  onClick={() => deleteVersion(v.id)}
                                  className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                                  title="Delete Version"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
                {currentStep < steps.length - 1 && (
                  <div className="mt-10 pt-8 border-t border-slate-100 flex items-center justify-between">
                    <button 
                      onClick={handleSave}
                      disabled={isSaving || !config.name}
                      className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-slate-600 hover:text-indigo-600 transition-all disabled:opacity-30"
                    >
                      {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      {showSaveSuccess ? 'Saved Successfully!' : 'Save Progress as Draft'}
                    </button>
                    <div className="flex items-center gap-3">
                      <button 
                        onClick={prevStep}
                        disabled={currentStep === 0}
                        className="px-4 py-2 text-sm font-bold text-slate-600 hover:text-slate-900 disabled:opacity-30"
                      >
                        Back
                      </button>
                      <button 
                        onClick={nextStep}
                        disabled={currentStep === steps.length - 1 || (currentStep === 0 && (!config.name || !config.url || !!urlError || !!packageError || !isUrlValid)) || (currentStep === 2 && (hasAdMobErrors))}
                        className="px-6 py-2 bg-indigo-600 text-white text-sm font-bold rounded-lg hover:bg-indigo-700 transition-all shadow-md shadow-indigo-100 disabled:opacity-50"
                      >
                        {currentStep === steps.length - 2 ? 'Review Build' : 'Save & Continue'}
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Preview Area */}
          <div className="lg:col-span-5 hidden lg:block sticky top-32 h-fit">
            <AppPreview config={config} />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case 'queued':
      return <span className="px-2 py-1 bg-slate-100 text-slate-500 text-[10px] font-bold rounded-md uppercase tracking-wider">Queued</span>;
    case 'building':
      return <span className="px-2 py-1 bg-indigo-100 text-indigo-600 text-[10px] font-bold rounded-md uppercase tracking-wider flex items-center gap-1"><Loader2 className="w-2 h-2 animate-spin" /> Building</span>;
    case 'completed':
      return <span className="px-2 py-1 bg-emerald-100 text-emerald-600 text-[10px] font-bold rounded-md uppercase tracking-wider flex items-center gap-1"><Check className="w-2 h-2" /> Completed</span>;
    case 'failed':
      return <span className="px-2 py-1 bg-red-100 text-red-600 text-[10px] font-bold rounded-md uppercase tracking-wider flex items-center gap-1"><AlertCircle className="w-2 h-2" /> Failed</span>;
    default:
      return null;
  }
}
