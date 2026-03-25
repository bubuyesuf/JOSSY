import { Check, Rocket, Smartphone, Zap, Shield, Globe, ArrowRight } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { useEffect } from 'react';

const plans = [
  {
    id: 'free',
    name: 'Free',
    price: '0',
    description: 'Perfect for testing and small projects.',
    features: [
      'Watermark included',
      '15-day trial limit',
      'Custom package name',
      'APK download'
    ],
    buttonText: 'Get Started',
    highlight: false
  },
  {
    id: 'basic',
    name: 'Basic',
    price: '7',
    description: 'Everything you need for a professional Android app.',
    features: [
      'Custom package name',
      'APK download',
      'AAB file for Play Store',
      'White-label option'
    ],
    buttonText: 'Choose Basic',
    highlight: true
  },
  {
    id: 'pro',
    name: 'Pro',
    price: '10',
    description: 'The ultimate plan for cross-platform success.',
    features: [
      'Everything in Basic',
      'iOS build (IPA)',
      'Priority build queue',
      'Premium support'
    ],
    buttonText: 'Choose Pro',
    highlight: false
  }
];

export default function Home() {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const element = document.getElementById(location.hash.substring(1));
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [location]);

  return (
    <div className="overflow-hidden">
      {/* Hero Section */}
      <section className="relative pt-20 pb-32 lg:pt-32 lg:pb-48 bg-white">
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-emerald-50 rounded-full blur-3xl opacity-50" />
          <div className="absolute top-[20%] -right-[5%] w-[30%] h-[30%] bg-violet-50 rounded-full blur-3xl opacity-50" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-4xl mx-auto">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-600 text-xs font-bold uppercase tracking-wider mb-8 border border-emerald-100"
            >
              <Zap className="w-3 h-3" />
              <span>The Next Generation of App Building</span>
            </motion.div>
            
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-2xl md:text-4xl font-extrabold tracking-tight text-slate-900 mb-8 leading-[1.1]"
            >
              Turn Your Website into a <br />
              <span className="text-emerald-600">Native Mobile App</span>
            </motion.h1>
            
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="text-sm text-slate-600 mb-12 max-w-2xl mx-auto leading-relaxed"
            >
              Convert any website into a high-performance Android APK, AAB, or iOS app in minutes. No coding required. Professional, white-labeled, and ready for the App Store.
            </motion.p>
            
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4"
            >
              <Link 
                to="/register" 
                className="w-full sm:w-auto px-8 py-4 bg-blue-900 text-white font-bold rounded-xl hover:bg-blue-950 transition-all shadow-xl shadow-blue-200 flex items-center justify-center gap-2 text-lg"
              >
                Build Your App Now <ArrowRight className="w-5 h-5" />
              </Link>
              <Link 
                to="/#pricing" 
                className="w-full sm:w-auto px-8 py-4 bg-white text-slate-900 font-bold rounded-xl hover:bg-slate-50 transition-all border border-slate-200 flex items-center justify-center gap-2 text-lg"
              >
                View Pricing
              </Link>
            </motion.div>
          </div>

          {/* Hero Image / Mockup */}
          <motion.div 
            id="showcase"
            initial={{ opacity: 0, scale: 0.95, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="mt-24 relative max-w-5xl mx-auto"
          >
            <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-slate-200 bg-slate-900 aspect-video group">
              <img 
                src="https://picsum.photos/seed/app-builder/1920/1080" 
                alt="Web2Apk PRO Dashboard" 
                className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-1000"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent" />
              <div className="absolute bottom-8 left-8 right-8 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-900 rounded-xl flex items-center justify-center shadow-lg">
                    <Rocket className="text-white w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-white font-bold text-lg">Web2Apk PRO Builder</h3>
                    <p className="text-slate-300 text-sm">Real-time preview & instant builds</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <div className="px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-white text-xs font-bold border border-white/20">Android</div>
                  <div className="px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-white text-xs font-bold border border-white/20">iOS</div>
                  <div className="px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-white text-xs font-bold border border-white/20">PWA</div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <h2 className="text-3xl md:text-5xl font-bold text-slate-900 mb-6 tracking-tight">Everything You Need to Succeed</h2>
            <p className="text-slate-600 max-w-2xl mx-auto text-lg">Powerful features designed to help you build, deploy, and scale your mobile presence.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: Zap, title: 'Instant Builds', desc: 'Generate your APK or IPA in under 5 minutes with our high-speed cloud build engine.' },
              { icon: Shield, title: 'Secure & Reliable', desc: 'Your code and assets are protected with industry-standard encryption and secure build environments.' },
              { icon: Globe, title: 'Cross-Platform', desc: 'Build for Android, iOS, and PWA from a single source. Reach your users wherever they are.' },
              { icon: Smartphone, title: 'Native Performance', desc: 'Optimized WebView engine ensures your app feels smooth, responsive, and native.' },
              { icon: Check, title: 'White-Label', desc: 'Remove all Web2Apk PRO branding and use your own icons, splash screens, and package names.' },
              { icon: Rocket, title: 'Store Ready', desc: 'We provide AAB files for Google Play and IPA files for the App Store, ready for submission.' }
            ].map((feature, i) => (
              <motion.div 
                key={i}
                whileHover={{ y: -5 }}
                className="p-8 bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all"
              >
                <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center mb-6">
                  <feature.icon className="text-emerald-600 w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-4">{feature.title}</h3>
                <p className="text-slate-500 leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-24 bg-white relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <h2 className="text-3xl md:text-5xl font-bold text-slate-900 mb-6 tracking-tight">Simple, Transparent Pricing</h2>
            <p className="text-slate-600 max-w-2xl mx-auto text-lg">Choose the plan that's right for your business. No hidden fees, cancel anytime.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {plans.map((plan, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className={`relative p-8 rounded-3xl border ${plan.highlight ? 'border-blue-900 shadow-2xl shadow-blue-100' : 'border-slate-200 shadow-sm'} flex flex-col h-full`}
              >
                {plan.highlight && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-blue-900 text-white text-xs font-bold rounded-full uppercase tracking-widest">
                    Most Popular
                  </div>
                )}
                <div className="mb-8">
                  <h3 className="text-2xl font-bold text-slate-900 mb-2">{plan.name}</h3>
                  <p className="text-slate-500 text-sm mb-6">{plan.description}</p>
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold text-slate-900">${plan.price}</span>
                    <span className="text-slate-500 font-medium">/month</span>
                  </div>
                </div>
                <ul className="space-y-4 mb-10 flex-grow">
                  {plan.features.map((feature, j) => (
                    <li key={j} className="flex items-start gap-3 text-sm text-slate-600">
                      <div className="w-5 h-5 bg-indigo-50 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Check className="w-3 h-3 text-indigo-600" />
                      </div>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <Link 
                  to={plan.id === 'free' ? '/register' : `/dashboard?upgrade=${plan.id}`} 
                  className={`w-full py-4 rounded-xl font-bold text-center transition-all ${plan.highlight ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-200' : 'bg-slate-100 text-slate-900 hover:bg-slate-200'}`}
                >
                  {plan.buttonText}
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-blue-900 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent" />
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <h2 className="text-3xl md:text-5xl font-bold text-white mb-8 tracking-tight">Ready to Launch Your Mobile App?</h2>
          <p className="text-emerald-100 text-xl mb-12 max-w-2xl mx-auto">Join thousands of businesses that trust Web2Apk PRO to power their mobile experiences.</p>
          <Link 
            to="/register" 
            className="inline-flex items-center gap-2 px-10 py-5 bg-white text-blue-900 font-bold rounded-2xl hover:bg-slate-50 transition-all shadow-2xl shadow-blue-900/20 text-xl"
          >
            Get Started for Free <ArrowRight className="w-6 h-6" />
          </Link>
        </div>
      </section>
    </div>
  );
}
