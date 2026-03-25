import { AppConfig } from '../types';
import { Smartphone, Battery, Wifi, Signal, Globe, RefreshCw, ChevronLeft, ChevronRight, Share, Moon, Sun, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useState, useEffect } from 'react';

interface AppPreviewProps {
  config: AppConfig;
}

export default function AppPreview({ config }: AppPreviewProps) {
  const [isPreviewDarkMode, setIsPreviewDarkMode] = useState(false);
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [actionCount, setActionCount] = useState(0);

  const handleAction = () => {
    setActionCount(prev => prev + 1);
  };

  useEffect(() => {
    // Reset action count when config changes significantly
    setActionCount(0);
  }, []);

  const statusBarBg = isPreviewDarkMode ? (config.status_bar_bg_dark || '#000000') : (config.status_bar_bg_light || '#ffffff');
  const statusBarIconColor = isPreviewDarkMode 
    ? (config.status_bar_icon_dark === 'light' ? '#ffffff' : '#000000')
    : (config.status_bar_icon_light === 'dark' ? '#000000' : '#ffffff');
  
  const appBg = isPreviewDarkMode ? (config.app_bg_dark || '#121212') : (config.app_bg_light || '#ffffff');
  const themeColor = config.theme_color || '#3b82f6';

  return (
    <div className="flex flex-col items-center p-8 bg-white rounded-3xl border border-slate-100 shadow-sm">
      <div className="text-center mb-6">
        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-1">Live Preview</h3>
        <p className="text-xs text-slate-500">Real-time visualization of your app</p>
      </div>

      {/* Mobile Device Frame */}
      <div 
        className={`relative transition-all duration-500 bg-slate-900 rounded-[3rem] p-3 shadow-2xl border-[8px] border-slate-800 ${
          orientation === 'landscape' ? 'w-[640px] h-[320px]' : 'w-[320px] h-[640px]'
        }`}
      >
        {/* Notch / Speaker */}
        <div className={`absolute bg-slate-800 z-50 flex items-center justify-center gap-2 ${
          orientation === 'landscape' 
            ? 'top-1/2 left-0 -translate-y-1/2 w-7 h-32 rounded-r-2xl flex-col' 
            : 'top-0 left-1/2 -translate-x-1/2 w-32 h-7 rounded-b-2xl'
        }`}>
          <div className="w-2 h-2 rounded-full bg-slate-700" />
          <div className={`${orientation === 'landscape' ? 'w-1 h-10' : 'w-10 h-1'} bg-slate-700 rounded-full`} />
        </div>

        {/* Screen Content */}
        <div className={`w-full h-full rounded-[2rem] overflow-hidden relative flex flex-col transition-colors duration-500`} style={{ backgroundColor: appBg }}>
          {/* Status Bar */}
          <div 
            className="h-10 flex items-center justify-between px-6 pt-2 z-40 transition-all duration-500"
            style={{ 
              backgroundColor: statusBarBg,
              color: statusBarIconColor
            }}
          >
            <span className="text-[10px] font-bold">9:41</span>
            <div className="flex items-center gap-1.5">
              <Signal className="w-3 h-3" />
              <Wifi className="w-3 h-3" />
              <Battery className="w-3 h-3" />
            </div>
          </div>

          {/* App Content (WebView Simulation) */}
          <div className="flex-grow relative overflow-hidden">
            {/* Splash Screen Simulation (Overlay if active) */}
            <motion.div 
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              transition={{ delay: (config.splash_duration || 3000) / 1000, duration: 0.5 }}
              className="absolute inset-0 z-30 flex flex-col items-center justify-center"
              style={{ backgroundColor: appBg }}
            >
              {config.splash_url ? (
                <img src={config.splash_url} className="w-32 h-32 object-contain mb-4" referrerPolicy="no-referrer" />
              ) : (
                <div 
                  className="w-20 h-20 rounded-3xl flex items-center justify-center shadow-xl mb-4 transition-colors duration-500"
                  style={{ backgroundColor: themeColor }}
                >
                  <Globe className="text-white w-10 h-10" />
                </div>
              )}
              <h2 className={`text-xl font-bold transition-colors duration-500 ${isPreviewDarkMode ? 'text-white' : 'text-slate-900'}`}>
                {config.name || 'My App'}
              </h2>
            </motion.div>

            {/* Browser Header (Optional/Simulated) */}
            <div className={`p-3 flex items-center gap-3 border-b transition-colors duration-500 ${
              isPreviewDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'
            }`}>
              <div className="flex items-center gap-2">
                <ChevronLeft className={`w-4 h-4 ${isPreviewDarkMode ? 'text-slate-600' : 'text-slate-400'}`} />
                <ChevronRight className={`w-4 h-4 ${isPreviewDarkMode ? 'text-slate-600' : 'text-slate-400'}`} />
              </div>
              <div className={`flex-grow rounded-lg px-3 py-1.5 flex items-center gap-2 overflow-hidden transition-colors duration-500 ${
                isPreviewDarkMode ? 'bg-slate-800' : 'bg-slate-100'
              }`}>
                <Globe className="w-3 h-3 text-slate-400 flex-shrink-0" />
                <span className={`text-[10px] truncate ${isPreviewDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  {config.url || 'Enter URL...'}
                </span>
              </div>
              <RefreshCw className="w-3 h-3 text-slate-400" />
            </div>

            {/* Website Content Placeholder */}
            <div className="p-4 space-y-4 cursor-pointer" onClick={handleAction}>
              <div className={`h-32 w-full rounded-xl animate-pulse transition-colors duration-500 ${isPreviewDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`} />
              <div className="space-y-2">
                <div className={`h-4 w-3/4 rounded animate-pulse transition-colors duration-500 ${isPreviewDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`} />
                <div className={`h-4 w-1/2 rounded animate-pulse transition-colors duration-500 ${isPreviewDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className={`h-24 rounded-xl animate-pulse transition-colors duration-500 ${isPreviewDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`} />
                <div className={`h-24 rounded-xl animate-pulse transition-colors duration-500 ${isPreviewDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`} />
              </div>
              <div className={`h-40 w-full rounded-xl animate-pulse transition-colors duration-500 ${isPreviewDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`} />
            </div>
          </div>

          {/* Bottom Navigation Bar (Simulated) */}
          <div className={`h-16 border-t flex items-center justify-around px-4 transition-colors duration-500 ${
            isPreviewDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'
          }`}>
            <div 
              className="w-10 h-10 rounded-xl flex items-center justify-center transition-colors duration-500"
              style={{ backgroundColor: `${themeColor}20` }}
            >
              <Globe className="w-5 h-5" style={{ color: themeColor }} />
            </div>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors duration-500 ${isPreviewDarkMode ? 'text-slate-600' : 'text-slate-400'}`}>
              <Share className="w-5 h-5" />
            </div>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors duration-500 ${isPreviewDarkMode ? 'text-slate-600' : 'text-slate-400'}`}>
              <RefreshCw className="w-5 h-5" />
            </div>
          </div>

          {/* Home Indicator */}
          <div className="h-6 flex items-center justify-center pb-2">
            <div className={`w-32 h-1.5 rounded-full transition-colors duration-500 ${isPreviewDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`} />
          </div>
        </div>
      </div>

      {/* Device Controls */}
      <div className="mt-8 flex gap-3">
        <button 
          onClick={() => setOrientation(orientation === 'portrait' ? 'landscape' : 'portrait')}
          className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all flex items-center gap-2 shadow-sm"
        >
          <Smartphone className={`w-4 h-4 transition-transform duration-300 ${orientation === 'landscape' ? 'rotate-90' : ''}`} /> 
          {orientation === 'portrait' ? 'Portrait' : 'Landscape'}
        </button>
        
        <button 
          onClick={() => setIsPreviewDarkMode(!isPreviewDarkMode)}
          className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all flex items-center gap-2 shadow-sm"
        >
          {isPreviewDarkMode ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-indigo-500" />}
          {isPreviewDarkMode ? 'Light Mode' : 'Dark Mode'}
        </button>

        <button 
          onClick={() => {
            handleAction();
            // In a real app we'd reload the iframe, here we just increment action count
          }}
          className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all flex items-center gap-2 shadow-sm"
        >
          <RefreshCw className="w-4 h-4" /> Reload
        </button>
      </div>
    </div>
  );
}
