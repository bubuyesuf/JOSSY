import { Link } from 'react-router-dom';
import { Rocket, Mail } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-slate-200 pt-16 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
          <div className="col-span-1 md:col-span-1">
            <Link to="/" className="flex items-center gap-2 mb-6">
              <div className="w-8 h-8 bg-blue-900 rounded-lg flex items-center justify-center">
                <Rocket className="text-white w-5 h-5" />
              </div>
              <span className="text-lg font-bold tracking-tight">Web2Apk PRO</span>
            </Link>
            <p className="text-slate-500 text-sm leading-relaxed">
              Empowering businesses to turn their web presence into powerful native mobile experiences without writing a single line of code.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-slate-900 mb-6">Product</h4>
            <ul className="space-y-4 text-sm text-slate-500">
              <li><Link to="/builder" className="hover:text-indigo-600 transition-colors">App Builder</Link></li>
              <li><Link to="/#pricing" className="hover:text-indigo-600 transition-colors">Pricing</Link></li>
              <li><Link to="/#features" className="hover:text-indigo-600 transition-colors">Features</Link></li>
              <li><Link to="/#showcase" className="hover:text-indigo-600 transition-colors">Showcase</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-slate-900 mb-6">Support</h4>
            <ul className="space-y-4 text-sm text-slate-500">
              <li><Link to="/guide" className="hover:text-indigo-600 transition-colors">Publishing Guide</Link></li>
              <li><a href="#" className="hover:text-indigo-600 transition-colors">Documentation</a></li>
              <li><a href="#" className="hover:text-indigo-600 transition-colors">Help Center</a></li>
              <li><a href="#" className="hover:text-indigo-600 transition-colors">API Reference</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-slate-900 mb-6">Company</h4>
            <ul className="space-y-4 text-sm text-slate-500">
              <li><a href="#" className="hover:text-indigo-600 transition-colors">About Us</a></li>
              <li><a href="#" className="hover:text-indigo-600 transition-colors">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-indigo-600 transition-colors">Terms of Service</a></li>
              <li><Link to="/sitemap" className="hover:text-indigo-600 transition-colors">Sitemap</Link></li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-slate-100 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-slate-400 text-xs text-center">
            © {new Date().getFullYear()} Web2Apk PRO Inc. All rights reserved. Built with passion for the web.
          </p>
          <div className="flex items-center gap-2 text-slate-400 text-xs">
            <Mail className="w-3 h-3" />
            <span>support@web2apk.pro</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
