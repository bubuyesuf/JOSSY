import { Link, useNavigate } from 'react-router-dom';
import { User } from '../types';
import { Rocket, LayoutDashboard, LogOut, User as UserIcon, ShieldCheck, Plus } from 'lucide-react';
import { motion } from 'motion/react';

interface NavbarProps {
  user: User | null;
  onLogout: () => void;
}

export default function Navbar({ user, onLogout }: NavbarProps) {
  const navigate = useNavigate();

  return (
    <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-10 h-10 bg-blue-900 rounded-xl flex items-center justify-center shadow-lg shadow-blue-200 group-hover:scale-110 transition-transform">
              <Rocket className="text-white w-6 h-6" />
            </div>
            <span className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-900 to-emerald-600">
              Web2Apk PRO
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-8">
            <Link to="/" className="text-sm font-medium text-slate-600 hover:text-blue-900 transition-colors">Home</Link>
            <Link to="/#features" className="text-sm font-medium text-slate-600 hover:text-blue-900 transition-colors">Features</Link>
            <Link to="/#pricing" className="text-sm font-medium text-slate-600 hover:text-blue-900 transition-colors">Pricing</Link>
            {user && (
              <>
                <Link to="/dashboard" className="text-sm font-medium text-slate-600 hover:text-blue-900 transition-colors flex items-center gap-1">
                  <LayoutDashboard className="w-4 h-4" /> Dashboard
                </Link>
                {user.is_admin === true && (
                  <Link to="/admin" className="text-sm font-medium text-slate-600 hover:text-blue-900 transition-colors flex items-center gap-1">
                    <ShieldCheck className="w-4 h-4" /> Admin
                  </Link>
                )}
              </>
            )}
          </div>

          <div className="flex items-center gap-4">
            {user ? (
              <div className="flex items-center gap-4">
                {user.plan === 'free' && (
                  <button 
                    onClick={() => navigate('/dashboard?upgrade=pro')}
                    className="hidden lg:flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-600 text-sm font-bold rounded-lg hover:bg-amber-100 transition-all border border-amber-200"
                  >
                    Upgrade to Pro
                  </button>
                )}
                <Link 
                  to="/builder" 
                  className="hidden sm:flex items-center gap-2 px-4 py-2 bg-blue-900 text-white text-sm font-semibold rounded-lg hover:bg-blue-950 transition-all shadow-md shadow-blue-100"
                >
                  <Plus className="w-4 h-4" /> Build App
                </Link>
                <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
                  <div className="hidden lg:flex flex-col items-end">
                    <span className="text-xs font-bold text-slate-900 truncate max-w-[120px]">{user.email.split('@')[0]}</span>
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider">{user.plan}</span>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
                    <UserIcon className="w-4 h-4" />
                  </div>
                  <button 
                    onClick={() => { onLogout(); navigate('/'); }}
                    className="flex items-center gap-2 px-3 py-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all text-sm font-medium"
                  >
                    <LogOut className="w-4 h-4" />
                    <span className="hidden sm:inline">Logout</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link to="/login" className="text-sm font-semibold text-slate-600 hover:text-blue-900 px-4 py-2 transition-colors">
                  Log in
                </Link>
                <Link to="/register" className="px-5 py-2.5 bg-blue-900 text-white text-sm font-semibold rounded-lg hover:bg-blue-950 transition-all shadow-lg shadow-blue-100">
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
