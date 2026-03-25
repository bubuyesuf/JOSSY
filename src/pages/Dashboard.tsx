import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, AppConfig, AppVersion } from '../types';
import { Plus, Smartphone, Globe, Edit2, Trash2, Rocket, ExternalLink, Clock, CheckCircle2, AlertCircle, Loader2, MoreVertical, History, Download, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, query, where, onSnapshot, doc, deleteDoc, getDocs, orderBy, updateDoc, Timestamp } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';

interface DashboardProps {
  user: User;
  onUpdateUser: (user: User) => void;
}

export default function Dashboard({ user, onUpdateUser }: DashboardProps) {
  const [apps, setApps] = useState<AppConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [expandedAppId, setExpandedAppId] = useState<string | null>(null);
  const [versions, setVersions] = useState<Record<string, AppVersion[]>>({});
  const [isRestoring, setIsRestoring] = useState<string | null>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [isUpgrading, setIsUpgrading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user?.id) {
      console.log("Dashboard: No user ID yet");
      return;
    }

    console.log("Dashboard: Fetching apps for user ID:", user.id);
    console.log("Dashboard: Current auth user UID:", auth.currentUser?.uid);
    console.log("Dashboard: Current auth user Email:", auth.currentUser?.email);

    const q = query(collection(db, 'apps'), where('user_id', '==', user.id));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const appsData = snapshot.docs.map(doc => ({ id: doc.id as any, ...doc.data() } as AppConfig));
      setApps(appsData);
      setLoading(false);
    }, (error) => {
      setLoading(false);
      handleFirestoreError(error, OperationType.LIST, 'apps');
    });

    // Handle payment status from URL
    const params = new URLSearchParams(window.location.search);
    if (params.get('payment') === 'success') {
      alert('Payment successful! Your plan has been upgraded.');
      window.history.replaceState({}, '', window.location.pathname);
    } else if (params.get('payment') === 'cancel') {
      alert('Payment cancelled.');
      window.history.replaceState({}, '', window.location.pathname);
    }

    return () => unsubscribe();
  }, [user?.id]);

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteDoc(doc(db, 'apps', deleteId));
      setDeleteId(null);
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `apps/${deleteId}`);
    }
  };

  const startBuild = async (appId: string, platform: string) => {
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/builds', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ app_id: appId, platform })
      });
      if (res.ok) {
        alert('Build started! You can track progress in the app builder.');
      }
    } catch (e) {
      console.error('Build error', e);
    }
  };

  const fetchVersions = async (appId: string) => {
    try {
      const q = query(
        collection(db, 'app_versions'), 
        where('app_id', '==', appId), 
        where('user_id', '==', user.id),
        orderBy('created_at', 'desc')
      );
      const snapshot = await getDocs(q);
      const data = snapshot.docs.map(doc => ({ id: doc.id as any, ...doc.data() } as AppVersion));
      setVersions(prev => ({ ...prev, [appId]: data }));
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, 'app_versions');
    }
  };

  const toggleVersions = (appId: string) => {
    if (expandedAppId === appId) {
      setExpandedAppId(null);
    } else {
      setExpandedAppId(appId);
      if (!versions[appId]) {
        fetchVersions(appId);
      }
    }
  };

  const restoreVersion = async (appId: string, versionId: string) => {
    if (!confirm('Are you sure you want to restore this version? This will overwrite your current app configuration.')) return;
    
    setIsRestoring(versionId);
    try {
      const version = versions[appId]?.find(v => (v.id as any) === versionId);
      if (!version) throw new Error('Version not found');

      const config = JSON.parse(version.config_snapshot);
      const { id, user_id, created_at, updated_at, ...updates } = config;
      
      await updateDoc(doc(db, 'apps', appId), {
        ...updates,
        updated_at: Timestamp.now()
      });

      alert('Version restored successfully!');
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `apps/${appId}`);
      alert('Error restoring version');
    } finally {
      setIsRestoring(null);
    }
  };

  const handleUpgrade = async (plan: string) => {
    console.log('handleUpgrade called with plan:', plan);
    if (plan === 'free') {
      // Allow downgrading to free directly for demo purposes, 
      // or handle as needed.
      setIsUpgrading(true);
      try {
        const token = await auth.currentUser?.getIdToken();
        const res = await fetch('/api/user/plan', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}` 
          },
          body: JSON.stringify({ plan })
        });
        if (res.ok) {
          const data = await res.json();
          onUpdateUser(data.user);
          setShowUpgradeModal(false);
          alert(`Successfully downgraded to FREE plan!`);
        }
      } catch (e) {
        console.error('Downgrade error', e);
      } finally {
        setIsUpgrading(false);
      }
      return;
    }

    setIsUpgrading(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/create-checkout-session', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ planId: plan })
      });
      
      if (res.ok) {
        const { url } = await res.json();
        window.location.href = url;
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to initiate payment');
      }
    } catch (e) {
      console.error('Upgrade error', e);
      alert('Error initiating payment');
    } finally {
      setIsUpgrading(false);
    }
  };

  if (loading) return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
      <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
      <p className="text-slate-500 font-medium">Loading your dashboard...</p>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight mb-2">My Applications</h1>
          <p className="text-slate-500">Manage your mobile apps and build requests</p>
        </div>
        <Link 
          to="/builder" 
          className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 create-app-button"
        >
          <Plus className="w-5 h-5" /> Create New App
        </Link>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Apps List */}
        <div className="lg:col-span-2 space-y-6">
          {apps.length === 0 ? (
            <div className="bg-white rounded-3xl border-2 border-dashed border-slate-200 p-12 text-center">
              <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <Smartphone className="text-slate-300 w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">No apps yet</h3>
              <p className="text-slate-500 mb-8 max-w-xs mx-auto">Start by creating your first mobile app from any website URL.</p>
              <Link to="/builder" className="text-indigo-600 font-bold hover:text-indigo-700">Create your first app →</Link>
            </div>
          ) : (
            apps.map((app) => (
              <motion.div 
                key={app.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-all p-6 flex flex-col sm:flex-row items-center gap-6"
              >
                <div className="w-20 h-20 bg-slate-50 rounded-2xl flex-shrink-0 overflow-hidden border border-slate-100 flex items-center justify-center">
                  {app.icon_url ? (
                    <img src={app.icon_url} alt={app.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <Globe className="text-slate-300 w-8 h-8" />
                  )}
                </div>
                
                <div className="flex-grow text-center sm:text-left">
                  <h3 className="text-xl font-bold text-slate-900 mb-1">{app.name}</h3>
                  <div className="flex items-center justify-center sm:justify-start gap-2 text-slate-400 text-sm mb-4">
                    <Globe className="w-3 h-3" />
                    <span className="truncate max-w-[200px]">{app.url}</span>
                  </div>
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
                    <button 
                      onClick={() => startBuild(app.id, 'android_apk')}
                      className="px-4 py-1.5 bg-indigo-50 text-indigo-600 text-xs font-bold rounded-full hover:bg-indigo-100 transition-colors flex items-center gap-1.5 start-build-button"
                    >
                      <Rocket className="w-3 h-3" /> Build APK
                    </button>
                    <button 
                      onClick={() => startBuild(app.id, 'pwa')}
                      className="px-4 py-1.5 bg-emerald-50 text-emerald-600 text-xs font-bold rounded-full hover:bg-emerald-100 transition-colors flex items-center gap-1.5"
                    >
                      <Globe className="w-3 h-3" /> Build PWA
                    </button>
                    {user.plan === 'pro' && (
                      <button 
                        onClick={() => startBuild(app.id, 'ios_ipa')}
                        className="px-4 py-1.5 bg-slate-100 text-slate-600 text-xs font-bold rounded-full hover:bg-slate-200 transition-colors flex items-center gap-1.5"
                      >
                        <Smartphone className="w-3 h-3" /> Build iOS
                      </button>
                    )}
                    <button 
                      onClick={() => toggleVersions(app.id)}
                      className={`px-4 py-1.5 text-xs font-bold rounded-full transition-colors flex items-center gap-1.5 ${expandedAppId === app.id ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                    >
                      <History className="w-3 h-3" /> Versions
                    </button>
                    {versions[app.id] && versions[app.id].length > 0 && versions[app.id][0].download_url && (
                      <a 
                        href={versions[app.id][0].download_url}
                        className="px-4 py-1.5 bg-emerald-50 text-emerald-600 text-xs font-bold rounded-full hover:bg-emerald-100 transition-colors flex items-center gap-1.5"
                        title="Download Latest APK"
                      >
                        <Download className="w-3 h-3" /> Download Latest
                      </a>
                    )}
                  </div>

                  <AnimatePresence>
                    {expandedAppId === app.id && (
                      <motion.div 
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden mt-6"
                      >
                        <div className="bg-slate-50 rounded-2xl p-4 space-y-3">
                          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Saved Versions</h4>
                          {!versions[app.id] ? (
                            <div className="flex items-center justify-center py-4">
                              <Loader2 className="w-4 h-4 text-indigo-600 animate-spin" />
                            </div>
                          ) : versions[app.id].length === 0 ? (
                            <p className="text-xs text-slate-400 italic text-center py-2">No versions saved yet.</p>
                          ) : (
                            versions[app.id].map(v => (
                              <div key={v.id} className="flex items-center justify-between bg-white p-3 rounded-xl border border-slate-100 shadow-sm">
                                <div>
                                  <span className="text-sm font-bold text-slate-900">{v.version_tag}</span>
                                  <p className="text-[10px] text-slate-400">{new Date(v.created_at).toLocaleString()}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                  {v.download_url && (
                                    <a 
                                      href={v.download_url}
                                      className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                                      title="Download Build"
                                    >
                                      <Download className="w-4 h-4" />
                                    </a>
                                  )}
                                  <button 
                                    onClick={() => restoreVersion(app.id, v.id)}
                                    disabled={isRestoring === v.id}
                                    className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all"
                                    title="Restore this version"
                                  >
                                    {isRestoring === v.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                                  </button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="flex items-center gap-2 sm:pl-6 sm:border-l border-slate-100">
                  <Link 
                    to={`/builder/${app.id}`}
                    className="p-3 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all edit-app-button"
                    title="Edit App"
                  >
                    <Edit2 className="w-5 h-5" />
                  </Link>
                  <button 
                    onClick={() => setDeleteId(app.id)}
                    className="p-3 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                    title="Delete App"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </motion.div>
            ))
          )}
        </div>

        {/* Stats */}
        <div className="space-y-8">
          <div className="bg-indigo-600 rounded-3xl p-8 text-white shadow-xl shadow-indigo-200">
            <h3 className="text-lg font-bold mb-2">Current Plan: {user.plan.toUpperCase()}</h3>
            <p className="text-indigo-100 text-sm mb-6">Upgrade to Pro for iOS builds and priority queue.</p>
            <button 
              onClick={() => setShowUpgradeModal(true)}
              className="inline-block px-6 py-3 bg-white text-indigo-600 font-bold rounded-xl text-sm hover:bg-slate-50 transition-all"
            >
              Upgrade Plan
            </button>
          </div>
        </div>
      </div>

      {/* Upgrade Modal */}
      <AnimatePresence>
        {showUpgradeModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowUpgradeModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl p-8 overflow-y-auto max-h-[90vh]"
            >
              <div className="text-center mb-12">
                <h2 className="text-3xl font-bold text-slate-900 mb-4">Choose Your Plan</h2>
                <p className="text-slate-500">Select the plan that best fits your needs.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Free Plan */}
                <div className={`p-8 rounded-3xl border-2 transition-all ${user.plan === 'free' ? 'border-indigo-600 bg-indigo-50/30' : 'border-slate-100 bg-white'}`}>
                  <h3 className="text-xl font-bold text-slate-900 mb-2">Free</h3>
                  <div className="text-3xl font-bold text-slate-900 mb-6">$0<span className="text-sm text-slate-400 font-normal">/mo</span></div>
                  <ul className="space-y-4 mb-8 text-sm text-slate-600">
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> 1 Application</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Android APK</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> PWA Support</li>
                    <li className="flex items-center gap-2 text-slate-300"><AlertCircle className="w-4 h-4" /> No iOS Builds</li>
                  </ul>
                  <button 
                    disabled={user.plan === 'free' || isUpgrading}
                    onClick={() => handleUpgrade('free')}
                    className={`w-full py-3 rounded-xl font-bold transition-all ${user.plan === 'free' ? 'bg-slate-100 text-slate-400 cursor-default' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
                  >
                    {user.plan === 'free' ? 'Current Plan' : 'Downgrade to Free'}
                  </button>
                </div>

                {/* Basic Plan */}
                <div className={`p-8 rounded-3xl border-2 transition-all ${user.plan === 'basic' ? 'border-indigo-600 bg-indigo-50/30' : 'border-slate-100 bg-white'}`}>
                  <div className="inline-block px-3 py-1 bg-indigo-100 text-indigo-600 text-[10px] font-bold rounded-full uppercase tracking-widest mb-4">Popular</div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2">Basic</h3>
                  <div className="text-3xl font-bold text-slate-900 mb-6">$7<span className="text-sm text-slate-400 font-normal">/mo</span></div>
                  <ul className="space-y-4 mb-8 text-sm text-slate-600">
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> 5 Applications</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Android APK & AAB</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> High Priority Queue</li>
                    <li className="flex items-center gap-2 text-slate-300"><AlertCircle className="w-4 h-4" /> No iOS Builds</li>
                  </ul>
                  <button 
                    disabled={user.plan === 'basic' || isUpgrading}
                    onClick={() => handleUpgrade('basic')}
                    className={`w-full py-3 rounded-xl font-bold transition-all ${user.plan === 'basic' ? 'bg-slate-100 text-slate-400 cursor-default' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
                  >
                    {user.plan === 'basic' ? 'Current Plan' : user.plan === 'free' ? 'Upgrade to Basic' : 'Downgrade to Basic'}
                  </button>
                </div>

                {/* Pro Plan */}
                <div className={`p-8 rounded-3xl border-2 transition-all ${user.plan === 'pro' ? 'border-indigo-600 bg-indigo-50/30' : 'border-slate-100 bg-white'}`}>
                  <h3 className="text-xl font-bold text-slate-900 mb-2">Pro</h3>
                  <div className="text-3xl font-bold text-slate-900 mb-6">$10<span className="text-sm text-slate-400 font-normal">/mo</span></div>
                  <ul className="space-y-4 mb-8 text-sm text-slate-600">
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Unlimited Apps</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> iOS IPA Builds</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Urgent Priority Queue</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> White-label Support</li>
                  </ul>
                  <button 
                    disabled={user.plan === 'pro' || isUpgrading}
                    onClick={() => handleUpgrade('pro')}
                    className={`w-full py-3 rounded-xl font-bold transition-all ${user.plan === 'pro' ? 'bg-slate-100 text-slate-400 cursor-default' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
                  >
                    {user.plan === 'pro' ? 'Current Plan' : 'Upgrade to Pro'}
                  </button>
                </div>
              </div>

              <button 
                onClick={() => setShowUpgradeModal(false)}
                className="mt-12 w-full py-4 text-slate-400 font-bold hover:text-slate-600 transition-all"
              >
                Maybe Later
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteId && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDeleteId(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl p-8 text-center"
            >
              <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <Trash2 className="text-red-500 w-8 h-8" />
              </div>
              <h3 className="text-2xl font-bold text-slate-900 mb-4">Delete Application?</h3>
              <p className="text-slate-500 mb-8">Are you sure you want to delete this app? This action cannot be undone and all data will be lost.</p>
              <div className="flex gap-4">
                <button 
                  onClick={() => setDeleteId(null)}
                  className="flex-1 py-4 bg-slate-100 text-slate-900 font-bold rounded-xl hover:bg-slate-200 transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleDelete}
                  className="flex-1 py-4 bg-red-500 text-white font-bold rounded-xl hover:bg-red-600 transition-all shadow-lg shadow-red-100"
                >
                  Delete App
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
