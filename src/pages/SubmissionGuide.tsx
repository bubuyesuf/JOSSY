import { Globe, Smartphone, CheckCircle2, AlertCircle, FileText, ExternalLink, Shield, Info } from 'lucide-react';
import { motion } from 'motion/react';

export default function SubmissionGuide() {
  return (
    <div className="min-h-screen bg-slate-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <header className="text-center mb-16">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-600 rounded-full text-xs font-bold uppercase tracking-widest mb-4"
          >
            <Rocket className="w-3 h-3" /> Publishing Guide
          </motion.div>
          <h1 className="text-4xl font-bold text-slate-900 tracking-tight mb-4">App Store Submission Guide</h1>
          <p className="text-lg text-slate-500 max-w-2xl mx-auto">Everything you need to know to get your generated apps live on Google Play and the Apple App Store.</p>
        </header>

        <div className="space-y-12">
          {/* Android Section */}
          <section className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="p-8 bg-indigo-600 text-white">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center">
                  <Smartphone className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold">Google Play Store (Android)</h2>
                  <p className="text-indigo-100 text-sm">Publishing APK or AAB files</p>
                </div>
              </div>
            </div>
            
            <div className="p-8 space-y-8">
              <div>
                <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-indigo-600" /> Requirements
                </h3>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    'Google Play Console account ($25 one-time fee)',
                    'App Icon (512x512, 32-bit PNG)',
                    'Feature Graphic (1024x500, JPG or 24-bit PNG)',
                    'At least 2 phone screenshots',
                    'Privacy Policy URL',
                    'Short and Long descriptions'
                  ].map((item, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-slate-600">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
                <h3 className="font-bold text-slate-900 mb-2 flex items-center gap-2">
                  <Info className="w-4 h-4 text-indigo-600" /> Best Practices
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Google now requires new personal accounts to test their apps with at least 20 people for 14 days before they can apply for production access. Plan your timeline accordingly.
                </p>
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2 text-red-600">
                  <AlertCircle className="w-5 h-5" /> Common Rejection Reasons
                </h3>
                <div className="space-y-3">
                  {[
                    'Incomplete or broken functionality (WebView URL not loading)',
                    'Lack of a valid Privacy Policy',
                    'Inappropriate content or copyright infringement',
                    'Misleading metadata or descriptions'
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 bg-red-50 rounded-xl border border-red-100 text-sm text-red-700">
                      <div className="w-1.5 h-1.5 bg-red-400 rounded-full" />
                      {item}
                    </div>
                  ))}
                </div>
              </div>

              <a 
                href="https://play.google.com/console/signup" 
                target="_blank" 
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-indigo-600 font-bold hover:underline"
              >
                Go to Google Play Console <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </section>

          {/* iOS Section */}
          <section className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="p-8 bg-slate-900 text-white">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center">
                  <Smartphone className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold">Apple App Store (iOS)</h2>
                  <p className="text-slate-400 text-sm">Publishing IPA files</p>
                </div>
              </div>
            </div>
            
            <div className="p-8 space-y-8">
              <div>
                <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-indigo-600" /> Requirements
                </h3>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    'Apple Developer Program membership ($99/year)',
                    'App Store Connect account',
                    'App Icon (1024x1024 PNG)',
                    'Screenshots for 6.5" and 5.5" displays',
                    'Privacy Policy URL',
                    'Support URL',
                    'App Review contact information'
                  ].map((item, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-slate-600">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
                <h3 className="font-bold text-slate-900 mb-2 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-indigo-600" /> App Store Review Guidelines
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Apple is strict about "Minimum Functionality." If your app is just a wrapper for a simple website, it might be rejected. Ensure your website is mobile-optimized and provides a native-like experience.
                </p>
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2 text-red-600">
                  <AlertCircle className="w-5 h-5" /> Common Rejection Reasons
                </h3>
                <div className="space-y-3">
                  {[
                    'Guideline 4.2 - Minimum Functionality (too simple)',
                    'Guideline 2.1 - Performance (crashes or slow loading)',
                    'Incomplete metadata or placeholder text',
                    'Missing login credentials for review (if app has login)'
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 bg-red-50 rounded-xl border border-red-100 text-sm text-red-700">
                      <div className="w-1.5 h-1.5 bg-red-400 rounded-full" />
                      {item}
                    </div>
                  ))}
                </div>
              </div>

              <a 
                href="https://developer.apple.com/app-store/review/guidelines/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-indigo-600 font-bold hover:underline"
              >
                Read Apple Review Guidelines <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </section>

          {/* General Tips */}
          <section className="bg-indigo-50 rounded-3xl p-8 border border-indigo-100">
            <h2 className="text-xl font-bold text-indigo-900 mb-4 flex items-center gap-2">
              <Rocket className="w-5 h-5 text-indigo-600" /> Pro Tips for Success
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <h4 className="font-bold text-indigo-800 text-sm">1. Test Thoroughly</h4>
                <p className="text-xs text-indigo-700 leading-relaxed">Use our Preview feature and test on real devices before submitting. Fix any UI issues or broken links.</p>
              </div>
              <div className="space-y-2">
                <h4 className="font-bold text-indigo-800 text-sm">2. Quality Screenshots</h4>
                <p className="text-xs text-indigo-700 leading-relaxed">Don't just take raw screenshots. Use framing tools to make them look professional and highlight key features.</p>
              </div>
              <div className="space-y-2">
                <h4 className="font-bold text-indigo-800 text-sm">3. Clear Descriptions</h4>
                <p className="text-xs text-indigo-700 leading-relaxed">Explain exactly what your app does. Avoid using too many keywords; focus on value for the user.</p>
              </div>
              <div className="space-y-2">
                <h4 className="font-bold text-indigo-800 text-sm">4. Be Responsive</h4>
                <p className="text-xs text-indigo-700 leading-relaxed">If your app is rejected, don't panic. Read the feedback carefully, make the changes, and resubmit.</p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function Rocket({ className }: { className?: string }) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width="24" 
      height="24" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" />
      <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" />
      <path d="M9 12H4s.55-3.03 2-5c1.62-2.2 5-3 5-3" />
      <path d="M12 15v5s3.03-.55 5-2c2.2-1.62 3-5 3-5" />
    </svg>
  );
}
