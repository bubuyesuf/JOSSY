import { Link } from 'react-router-dom';
import { Globe, Map, ArrowRight } from 'lucide-react';

export default function Sitemap() {
  const links = [
    { title: 'Main Pages', items: [
      { name: 'Home', path: '/' },
      { name: 'Pricing', path: '/#pricing' },
      { name: 'Features', path: '/#features' },
      { name: 'Showcase', path: '/#showcase' },
    ]},
    { title: 'App Builder', items: [
      { name: 'Dashboard', path: '/dashboard' },
      { name: 'Create New App', path: '/builder' },
      { name: 'Android Build', path: '/builder' },
      { name: 'iOS Build', path: '/builder' },
      { name: 'PWA Generator', path: '/builder' },
    ]},
    { title: 'Account', items: [
      { name: 'Login', path: '/login' },
      { name: 'Register', path: '/register' },
      { name: 'Forgot Password', path: '/login' },
    ]},
    { title: 'Legal', items: [
      { name: 'Privacy Policy', path: '#' },
      { name: 'Terms of Service', path: '#' },
      { name: 'Cookie Policy', path: '#' },
    ]}
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
      <div className="text-center mb-16">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-indigo-50 rounded-2xl mb-6">
          <Map className="text-indigo-600 w-8 h-8" />
        </div>
        <h1 className="text-4xl font-bold text-slate-900 mb-4 tracking-tight">Sitemap</h1>
        <p className="text-slate-500 max-w-2xl mx-auto">A complete map of all pages and features available on the Web2Apk PRO platform.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
        {links.map((section, i) => (
          <div key={i}>
            <h3 className="text-lg font-bold text-slate-900 mb-6 border-b border-slate-100 pb-4">{section.title}</h3>
            <ul className="space-y-4">
              {section.items.map((item, j) => (
                <li key={j}>
                  <Link to={item.path} className="text-slate-500 hover:text-indigo-600 transition-colors flex items-center gap-2 group">
                    <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-all -ml-5 group-hover:ml-0" />
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
