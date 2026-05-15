import React, { useState } from 'react';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { Heart, Languages, ArrowRight, ShieldCheck, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
import { motion } from 'motion/react';
import SevaAI from './SevaAI';

export default function AuthScreen() {
  const [step, setStep] = useState<'welcome' | 'signin'>('welcome');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleLogin = async (isNewUser: boolean = false) => {
    if (isLoggingIn) return;
    setIsLoggingIn(true);
    try {
      const provider = new GoogleAuthProvider();
      
      // If user explicitly chose "New User", we force account selection
      // to avoid auto-logging into an unintended existing session.
      if (isNewUser) {
        provider.setCustomParameters({ prompt: 'select_account' });
      }

      await signInWithPopup(auth, provider);
      toast.success('Access granted successfully!');
    } catch (error: any) {
      console.error(error);
      const isIframe = window.self !== window.top;
      
      if (error.code === 'auth/popup-blocked') {
        toast.error('Popup blocked! Please allow popups or open the app in a new tab.');
      } else if (error.code === 'auth/internal-error' || error.message?.includes('internal-error')) {
        toast.error('Sign-in issue detected. Please click "Open in new tab" below to sign in securely.', { duration: 6000 });
      } else if (error.code === 'auth/network-request-failed') {
        toast.error('Network error. Check your connection or disable ad-blockers.');
      } else {
        toast.error('Sign in failed. Try using a new tab.');
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const openInNewTab = () => {
    window.open(window.location.href, '_blank');
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-slate-50">
      {step === 'welcome' ? (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-4xl w-full text-center space-y-12 px-6"
        >
          <div className="flex justify-center">
            <div className="relative">
              <div className="absolute inset-0 bg-red-600 blur-3xl opacity-20 animate-pulse rounded-full"></div>
              <motion.div 
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 4, repeat: Infinity }}
                className="relative bg-white border-2 border-red-100 p-8 md:p-12 rounded-[50px] shadow-2xl"
              >
                <Heart className="w-24 h-24 md:w-32 h-32 text-red-600 fill-current shadow-red-200" />
              </motion.div>
            </div>
          </div>

          <div className="space-y-6">
            <h1 className="text-6xl md:text-8xl font-black text-slate-900 tracking-tighter leading-none">
              Rakta Seva <br /><span className="text-red-600">Connect</span>
            </h1>
            <p className="text-xl md:text-2xl text-slate-500 max-w-2xl mx-auto font-medium leading-relaxed">
              The Real-Time Emergency Hub. <br />Join the digital lifeline connecting donors and hospitals in seconds.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left max-w-5xl mx-auto pt-4">
            <FeatureCard 
              icon={<Zap className="w-8 h-8 text-red-600" />}
              title="10km Radius"
              description="Alerts only reach donors who can actually make it in time."
            />
            <FeatureCard 
              icon={<ShieldCheck className="w-8 h-8 text-red-600" />}
              title="90-Day Rule"
              description="Automatic safety cooldowns to protect our donor's health."
            />
            <FeatureCard 
              icon={<Languages className="w-8 h-8 text-red-600" />}
              title="Multilingual"
              description="AI Assistant speaks your language for clear emergency communication."
            />
          </div>

          <div className="flex flex-col items-center justify-center gap-6 pt-12">
            <button
              onClick={() => {
                setStep('signin');
                toast.dismiss();
              }}
              className="w-full md:w-auto px-16 py-6 bg-red-600 text-white font-black rounded-3xl hover:bg-red-700 transition-all shadow-2xl shadow-red-200 uppercase tracking-[0.2em] text-sm flex items-center justify-center gap-4 active:scale-95 group"
            >
              Get Started 
              <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
            </button>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Available in Hindi, Kannada, Telugu, Tamil & English</p>
          </div>
        </motion.div>
      ) : (
        <div className="max-w-md w-full bg-white rounded-[40px] shadow-2xl border border-slate-100 p-8 md:p-12 text-center animate-in zoom-in-95 duration-500">
          <button 
            onClick={() => setStep('welcome')}
            className="mb-8 text-xs font-black text-slate-400 uppercase tracking-widest hover:text-red-600 transition-colors"
          >
            ← Back
          </button>
          <div className="mb-8">
            <Heart className="w-12 h-12 text-red-600 mx-auto fill-current mb-4" />
            <h2 className="text-3xl font-black text-slate-900 tracking-tight">Secure Access</h2>
            <p className="text-slate-500 mt-2 text-sm">Sign in to join the life-saving network.</p>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                onClick={() => handleLogin(true)}
                disabled={isLoggingIn}
                className="flex flex-col items-center justify-center gap-2 py-6 px-4 bg-red-600 text-white rounded-[2rem] hover:bg-red-700 active:scale-95 transition-all font-black uppercase disabled:opacity-50 shadow-xl shadow-red-100"
              >
                <div className="flex items-center gap-3">
                  {isLoggingIn ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Zap className="w-5 h-5" />
                  )}
                  <span className="text-xs tracking-widest">New Signup</span>
                </div>
                <span className="text-[9px] opacity-70 lowercase font-medium">Create registry profile</span>
              </button>
              
              <button
                onClick={() => handleLogin(false)}
                disabled={isLoggingIn}
                className="flex flex-col items-center justify-center gap-2 py-6 px-4 bg-white border-2 border-slate-100 text-slate-900 rounded-[2rem] hover:bg-slate-50 active:scale-95 transition-all font-black uppercase disabled:opacity-50 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  {isLoggingIn ? (
                    <div className="w-5 h-5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <ShieldCheck className="w-5 h-5" />
                  )}
                  <span className="text-xs tracking-widest">Login</span>
                </div>
                <span className="text-[9px] text-slate-400 lowercase font-medium">Existing contributor</span>
              </button>
            </div>
            
            <div className="pt-4 space-y-4 text-center">
              <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest leading-loose">
                Secure Authentication via Google Infrastructure
              </p>
              {window.self !== window.top && (
                <button 
                  onClick={openInNewTab}
                  className="text-[10px] text-red-600 font-black uppercase tracking-widest hover:underline"
                >
                  Having trouble? Open in new tab
                </button>
              )}
            </div>
            <div className="p-4 bg-slate-50 rounded-2xl">
              <p className="text-[9px] text-slate-400 leading-relaxed font-medium">
                By entering Rakta Seva, you participate in a verified medical coordination network. Your privacy is protected by end-to-end cloud encryption.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Floating AI Helper available everywhere */}
      <SevaAI />
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
  return (
    <div className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
      <div className="mb-4 p-3 bg-red-50 w-fit rounded-2xl">
        {icon}
      </div>
      <h3 className="font-black text-slate-900 mb-1 uppercase tracking-tight">{title}</h3>
      <p className="text-sm text-slate-500 font-medium leading-relaxed">{description}</p>
    </div>
  );
}
