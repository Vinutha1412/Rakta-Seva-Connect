import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Search, Heart, User, PlusSquare } from 'lucide-react';
import { clsx } from 'clsx';

const MobileNav: React.FC = () => {
  const navItems = [
    { label: 'Home', path: '/', icon: Home },
    { label: 'Donate', path: '/register', icon: Heart },
    { label: 'Search', path: '/search', icon: Search },
  ];

  return (
    <div className="md:hidden fixed bottom-6 left-6 right-6 bg-slate-900/90 backdrop-blur-xl border border-white/10 z-50 rounded-3xl shadow-2xl overflow-hidden ring-1 ring-white/10">
      <div className="flex justify-around items-center h-16 px-2">
        {navItems.slice(0, 2).map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              clsx(
                "flex flex-col items-center gap-1 w-full py-2 transition-all active:scale-95",
                isActive ? "text-red-500 scale-110" : "text-slate-400"
              )
            }
          >
            <item.icon className="w-5 h-5 flex-shrink-0" strokeWidth={2} />
            <span className="text-[8px] font-black uppercase tracking-widest leading-none">
              {item.label}
            </span>
          </NavLink>
        ))}

        {/* Center Action Button */}
        <NavLink
          to="/request"
          className={({ isActive }) =>
            clsx(
              "flex items-center justify-center -mt-8 w-14 h-14 bg-red-600 rounded-2xl shadow-xl shadow-red-600/40 transition-all active:scale-90 border-2 border-slate-900",
              isActive ? "rotate-12 scale-110" : ""
            )
          }
        >
          <PlusSquare className="w-7 h-7 text-white" />
        </NavLink>

        {navItems.slice(2).map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              clsx(
                "flex flex-col items-center gap-1 w-full py-2 transition-all active:scale-95",
                isActive ? "text-red-500 scale-110" : "text-slate-400"
              )
            }
          >
            <item.icon className="w-5 h-5 flex-shrink-0" strokeWidth={2} />
            <span className="text-[8px] font-black uppercase tracking-widest leading-none">
              {item.label}
            </span>
          </NavLink>
        ))}
      </div>
    </div>
  );
};

export default MobileNav;
