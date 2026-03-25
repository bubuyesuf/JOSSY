import React, { Component, ErrorInfo, ReactNode } from 'react';
import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import firebaseConfig from '../firebase-applet-config.json';
import { User } from './types';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ChatBot from './components/ChatBot';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Builder from './pages/Builder';
import AdminDashboard from './pages/AdminDashboard';
import AdminLogin from './pages/AdminLogin';
import SubmissionGuide from './pages/SubmissionGuide';
import Sitemap from './pages/Sitemap';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      let errorMessage = 'Something went wrong. Please try refreshing the page.';
      try {
        const parsed = JSON.parse(this.state.error?.message || '');
        if (parsed.error) errorMessage = parsed.error;
      } catch (e) {
        // Not a JSON error
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
          <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 text-center border border-slate-100">
            <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <AlertCircle className="text-red-500 w-8 h-8" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mb-4">Application Error</h1>
            <p className="text-slate-500 mb-8">{errorMessage}</p>
            <button 
              onClick={() => window.location.reload()}
              className="w-full py-4 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-5 h-5" /> Refresh Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      console.log("App: Auth state changed:", firebaseUser ? "User logged in" : "User logged out");
      if (firebaseUser) {
        console.log("App: User UID:", firebaseUser.uid);
        console.log("App: User Email:", firebaseUser.email);
        try {
            const isAdminEmail = firebaseUser.email === 'bubuyesuf@gmail.com';
            console.log("App: Fetching user document for UID:", firebaseUser.uid);
            let userDoc;
            try {
              console.log("App: Fetching user document for UID:", firebaseUser.uid);
              console.log("App: Database ID:", (firebaseConfig as any).firestoreDatabaseId);
              userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
            } catch (e) {
              console.error("App: getDoc failed for users/" + firebaseUser.uid, e);
              handleFirestoreError(e, OperationType.GET, `users/${firebaseUser.uid}`);
              throw e; // Re-throw to be caught by outer catch
            }
            
            if (userDoc.exists()) {
              console.log("App: User document found:", userDoc.data());
              const data = userDoc.data();
              // If it's the bootstrap admin but not marked as admin in DB, update it
              if (isAdminEmail && !data.is_admin) {
                console.log("App: Bootstrapping admin status for:", firebaseUser.email);
                await setDoc(doc(db, 'users', firebaseUser.uid), { 
                  ...data, 
                  id: firebaseUser.uid,
                  is_admin: true 
                }, { merge: true });
              }
              
              setUser({
                id: firebaseUser.uid as any,
                email: firebaseUser.email!,
                plan: data.plan || 'free',
                is_admin: isAdminEmail || !!data.is_admin,
                created_at: data.created_at || new Date().toISOString()
              });
            } else {
              console.log("App: User document NOT found, creating new one");
              // Create user doc if it doesn't exist (e.g., first login)
              const newUser: User = {
                id: firebaseUser.uid as any,
                email: firebaseUser.email!,
                plan: 'free',
                is_admin: isAdminEmail,
                created_at: new Date().toISOString()
              };
              try {
                await setDoc(doc(db, 'users', firebaseUser.uid), {
                  id: newUser.id,
                  email: newUser.email,
                  plan: newUser.plan,
                  is_admin: newUser.is_admin,
                  created_at: newUser.created_at
                });
              } catch (e) {
                handleFirestoreError(e, OperationType.CREATE, `users/${firebaseUser.uid}`);
                throw e;
              }
              setUser(newUser);
            }
        } catch (error) {
          console.error('App: Error fetching user profile:', error);
          // Fallback to minimal user object so dashboard can at least try to load
          const isAdminEmail = firebaseUser.email === 'bubuyesuf@gmail.com';
          setUser({
            id: firebaseUser.uid as any,
            email: firebaseUser.email!,
            plan: 'free',
            is_admin: isAdminEmail,
            created_at: new Date().toISOString()
          });
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    try {
      await auth.signOut();
      setUser(null);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleUpdateUser = (userData: User) => {
    setUser(userData);
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  return (
    <ErrorBoundary>
      <Router>
        <div className="min-h-screen flex flex-col bg-slate-50 font-sans text-slate-900">
          <Navbar user={user} onLogout={handleLogout} />
          <main className="flex-grow">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/sitemap" element={<Sitemap />} />
              <Route path="/guide" element={<SubmissionGuide />} />
              <Route path="/login" element={!user ? <Login /> : <Navigate to="/dashboard" />} />
              <Route path="/register" element={!user ? <Register /> : <Navigate to="/dashboard" />} />
              <Route path="/admin/login" element={!user ? <AdminLogin /> : <Navigate to="/admin" />} />
              
              <Route path="/dashboard" element={user ? <Dashboard user={user} onUpdateUser={handleUpdateUser} /> : <Navigate to="/login" />} />
              <Route path="/builder" element={user ? <Builder user={user} /> : <Navigate to="/login" />} />
              <Route path="/builder/:id" element={user ? <Builder user={user} /> : <Navigate to="/login" />} />
              
              <Route path="/admin" element={user?.is_admin === true ? <AdminDashboard user={user} /> : <Navigate to="/admin/login" />} />
            </Routes>
          </main>
          <Footer />
          <ChatBot />
        </div>
      </Router>
    </ErrorBoundary>
  );
}
