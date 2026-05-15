import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, db } from './lib/firebase';
import { doc, onSnapshot } from 'firebase/firestore';
import { Toaster } from 'react-hot-toast';
import { APIProvider } from '@vis.gl/react-google-maps';

import { Heart } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Dashboard from './components/Dashboard';
import DonorRegistration from './components/DonorRegistration';
import RequestBlood from './components/RequestBlood';
import SearchDonor from './components/SearchDonor';
import Navbar from './components/Navbar';
import AuthScreen from './components/AuthScreen';
import MobileNav from './components/MobileNav';
import SevaAI from './components/SevaAI';
import { UserProfile } from './types';
import { IS_MAPS_VALID, MAPS_API_KEY } from './lib/utils';

function MapsWrapper({ children }: { children: React.ReactNode }) {
  if (!IS_MAPS_VALID) {
    return <>{children}</>;
  }
  return (
    <APIProvider apiKey={MAPS_API_KEY} version="weekly">
      {children}
    </APIProvider>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let profileUnsubscribe: (() => void) | null = null;

    const authUnsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      
      // Cleanup previous profile listener if exists
      if (profileUnsubscribe) {
        profileUnsubscribe();
        profileUnsubscribe = null;
      }

      if (firebaseUser) {
        // Use onSnapshot for real-time profile updates (like eligibility status)
        profileUnsubscribe = onSnapshot(doc(db, 'users', firebaseUser.uid), (docSnap) => {
          if (docSnap.exists()) {
            setProfile(docSnap.data() as UserProfile);
          } else {
            setProfile(null);
          }
          setLoading(false);
        }, (error) => {
          console.error("Profile fetch error:", error);
          setLoading(false);
        });
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    // Safety timeout: if auth hasn't resolved in 10 seconds, stop loading
    const timeout = setTimeout(() => {
      setLoading(loading => {
        if (loading) {
          console.warn("Auth initialization timed out. Moving to fallback.");
          return false;
        }
        return false;
      });
    }, 10000);

    return () => {
      authUnsubscribe();
      if (profileUnsubscribe) profileUnsubscribe();
      clearTimeout(timeout);
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6">
        <div className="relative mb-8">
          <div className="absolute inset-0 bg-red-600 blur-3xl opacity-20 animate-pulse rounded-full"></div>
          <Heart className="w-16 h-16 text-red-600 fill-current animate-bounce relative z-10" />
        </div>
        <div className="text-center space-y-2">
          <h2 className="text-xl font-black text-slate-900 uppercase tracking-tighter">Rakta Seva Connect</h2>
          <div className="flex items-center justify-center gap-1">
            <span className="w-1 h-1 bg-red-600 rounded-full animate-ping"></span>
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-[0.3em]">Initializing Local Lifeline</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen bg-slate-50 font-sans text-slate-900 overflow-x-hidden">
        <Toaster position="top-right" />
        {user && <Navbar user={user} profile={profile} />}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 mb-24 md:mb-0">
          <AnimatePresence mode="wait">
            <Routes>
              {!user ? (
                <Route path="*" element={
                  <motion.div
                    key="auth"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.05 }}
                    transition={{ duration: 0.3, ease: 'circOut' }}
                  >
                    <AuthScreen />
                  </motion.div>
                } />
              ) : (
                <>
                  <Route path="/" element={
                    <motion.div
                      key="dashboard"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.3 }}
                    >
                      <MapsWrapper>
                        <Dashboard user={user} profile={profile} />
                      </MapsWrapper>
                    </motion.div>
                  } />
                  <Route path="/register" element={
                    <motion.div
                      key="register"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.3 }}
                    >
                      <MapsWrapper>
                        <DonorRegistration user={user} profile={profile} onUpdate={setProfile} />
                      </MapsWrapper>
                    </motion.div>
                  } />
                  <Route path="/request" element={
                    <motion.div
                      key="request"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.3 }}
                    >
                      <MapsWrapper>
                        <RequestBlood user={user} />
                      </MapsWrapper>
                    </motion.div>
                  } />
                  <Route path="/search" element={
                    <motion.div
                      key="search"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.3 }}
                    >
                      <MapsWrapper>
                        <SearchDonor userProfile={profile} />
                      </MapsWrapper>
                    </motion.div>
                  } />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </>
              )}
            </Routes>
          </AnimatePresence>
        </main>
        {user && <MobileNav />}
        {user && <SevaAI />}
      </div>
    </Router>
  );
}
