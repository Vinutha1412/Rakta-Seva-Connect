import { Link, useLocation } from 'react-router-dom';
import { User } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { UserProfile } from '../types';
import { Heart, User as UserIcon, PlusCircle, Activity, LogOut, Search } from 'lucide-react';
import { clsx } from 'clsx';
import toast from 'react-hot-toast';

interface NavbarProps {
  user: User;
  profile: UserProfile | null;
}

export default function Navbar({ user, profile }: NavbarProps) {
  const { pathname } = useLocation();

  const navItems = [
    { label: 'Dashboard', path: '/', icon: Activity },
    { label: 'Request Blood', path: '/request', icon: PlusCircle },
    { label: 'Search Donor', path: '/search', icon: Search },
    { label: 'Profile', path: '/register', icon: UserIcon },
  ];

  const handleLogout = async () => {
    try {
      await auth.signOut();
      toast.success('Signed out safely');
    } catch (error) {
      toast.error('Logout failed');
    }
  };

  return (
    <nav className="bg-white border-bottom border-slate-200 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-2 group">
              <Heart className="w-8 h-8 text-red-600 fill-current group-hover:scale-110 transition-transform" />
              <span className="font-black text-xl tracking-tighter text-slate-900 uppercase">
                Rakta Seva <span className="text-red-600">Connect</span>
              </span>
            </Link>
          </div>

          <div className="hidden md:flex items-center gap-8">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={clsx(
                    'flex items-center gap-2 text-sm font-semibold transition-colors py-2 px-3 rounded-lg',
                    isActive ? 'text-red-600 bg-red-50' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <div className="flex flex-col items-end">
              <span className="text-[10px] font-bold text-slate-900 hidden sm:block">{user.displayName}</span>
              {profile && (
                <span className="text-[10px] font-black uppercase text-red-600 bg-red-50 px-1.5 py-0.5 rounded-full border border-red-100">
                  {profile.bloodGroup}
                </span>
              )}
            </div>
            <button
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-red-600 transition-colors active:scale-95"
              title="Sign Out"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
