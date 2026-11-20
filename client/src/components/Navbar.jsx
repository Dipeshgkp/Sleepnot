import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { LogOut, LayoutDashboard, Settings, Sun, Moon } from 'lucide-react';
import SleepnotLogo from './SleepnotLogo';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { toggleTheme, isDark } = useTheme();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown on click outside or escape key
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setDropdownOpen(false);
      }
    }
    if (dropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [dropdownOpen]);

  const handleLogout = async () => {
    setDropdownOpen(false);
    await logout();
    navigate('/');
  };

  const initial = user?.email ? user.email.charAt(0).toUpperCase() : 'U';

  return (
    <header className="sticky top-0 z-40 w-full h-16 lg:h-[72px] bg-white/85 dark:bg-slate-900/85 backdrop-blur border-b border-[#DCEBE2] dark:border-slate-800 transition-colors duration-150">
      <div className="w-full h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        {/* Brand: Logo Mark (36px desktop / 32px mobile) + Wordmark (24px desktop / 20px mobile, weight 600) with 10-12px gap, NO trailing dot */}
        <Link
          to="/"
          className="flex items-center gap-2.5 sm:gap-3 group hover:opacity-95 transition-opacity"
          title="Sleepnot Home"
        >
          <SleepnotLogo
            iconOnly
            height={36}
            className="h-8 lg:h-9 w-auto"
          />
          <span className="text-xl lg:text-2xl font-semibold tracking-tight text-slate-900 dark:text-white flex items-center">
            Sleep<span className="text-emerald-600 dark:text-emerald-400">not</span>
          </span>
        </Link>

        {/* Right side actions */}
        <div className="flex items-center gap-3 sm:gap-4">
          {/* Theme Toggle Button (40px touch target) */}
          <button
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-10 h-10 flex items-center justify-center rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 border border-[#DCEBE2] dark:border-slate-800 transition-colors cursor-pointer active:scale-95"
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-emerald-600" />
            )}
          </button>

          {user ? (
            <>
              {/* Nav links at 15px font-size */}
              <Link
                to="/dashboard"
                className="hidden sm:flex items-center gap-1.5 text-[15px] font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white px-3 py-2 rounded-lg hover:bg-[#EAF5EE] dark:hover:bg-slate-800/80 transition"
              >
                <LayoutDashboard className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Dashboard
              </Link>
              <Link
                to="/settings"
                className="hidden sm:flex items-center gap-1.5 text-[15px] font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white px-3 py-2 rounded-lg hover:bg-[#EAF5EE] dark:hover:bg-slate-800/80 transition"
                title="Account Settings"
              >
                <Settings className="w-4 h-4 text-slate-500 hover:text-emerald-500" />
                Settings
              </Link>

              {/* Avatar circle (36px) with dropdown */}
              <div className="relative pl-1 sm:pl-2" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setDropdownOpen((prev) => !prev)}
                  aria-expanded={dropdownOpen}
                  aria-haspopup="true"
                  aria-label="User account menu"
                  title={user.email}
                  className="w-9 h-9 rounded-full bg-emerald-100 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 font-semibold text-sm flex items-center justify-center cursor-pointer hover:ring-2 hover:ring-emerald-500/20 active:scale-95 transition"
                >
                  {initial}
                </button>

                {/* Dropdown Menu */}
                {dropdownOpen && (
                  <div
                    className="absolute right-0 mt-2 w-56 rounded-xl bg-white dark:bg-slate-900 border border-[#DCEBE2] dark:border-slate-800 shadow-lg py-1.5 z-50 text-slate-700 dark:text-slate-200"
                    role="menu"
                  >
                    <div className="px-3.5 py-2 border-b border-[#DCEBE2] dark:border-slate-800">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Signed in as</p>
                      <p className="text-xs font-mono font-medium text-slate-900 dark:text-white truncate mt-0.5" title={user.email}>
                        {user.email}
                      </p>
                    </div>

                    <div className="py-1">
                      <Link
                        to="/dashboard"
                        onClick={() => setDropdownOpen(false)}
                        className="flex sm:hidden items-center gap-2.5 px-3.5 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-[#EAF5EE] dark:hover:bg-slate-800 transition"
                        role="menuitem"
                      >
                        <LayoutDashboard className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        Dashboard
                      </Link>
                      <Link
                        to="/settings"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-[#EAF5EE] dark:hover:bg-slate-800 transition"
                        role="menuitem"
                      >
                        <Settings className="w-4 h-4 text-slate-500" />
                        Settings
                      </Link>
                    </div>

                    <div className="border-t border-[#DCEBE2] dark:border-slate-800 pt-1">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full text-left flex items-center gap-2.5 px-3.5 py-2 text-sm text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition cursor-pointer"
                        role="menuitem"
                      >
                        <LogOut className="w-4 h-4" />
                        Log out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Unauthenticated Nav links at 15px font-size */}
              <Link
                to="/login"
                className="text-[15px] font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white px-3 py-2 rounded-lg hover:bg-[#EAF5EE] dark:hover:bg-slate-800 transition"
              >
                Log In
              </Link>
              <Link
                to="/signup"
                className="text-[15px] font-medium text-white bg-emerald-600 hover:bg-emerald-500 px-4 py-2 rounded-xl shadow-sm shadow-emerald-600/30 transition hover:shadow-emerald-600/50"
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
