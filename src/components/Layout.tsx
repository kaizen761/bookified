import React, { useState, useEffect } from 'react';
import { BookOpen, Library as LibraryIcon, Github, Menu, X, Sun, Moon, LogIn, LayoutDashboard } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/src/lib/utils';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  user: any;
  darkMode: boolean;
  setDarkMode: (dark: boolean) => void;
}

export function Layout({ children, activeTab, setActiveTab, user, darkMode, setDarkMode }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const navItems = [
    { id: 'library', name: 'Library', icon: LibraryIcon },
    { id: 'reader', name: 'Reader', icon: BookOpen },
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
  ];

  return (
    <div className="min-h-screen flex text-slate-900 dark:text-bento-text dark:bg-bento-bg transition-colors duration-300">
      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-md"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-bento-bg border-r border-slate-200 dark:border-bento-border transition-transform duration-300 transform lg:static lg:translate-x-0 font-sans",
          sidebarOpen ? "translate-x-0" : "-translate-x-0 -left-64 lg:left-0"
        )}
      >
        <div className="h-full flex flex-col p-6">
          <div className="mb-10 flex items-center gap-3">
            <div className="w-8 h-8 bg-bento-accent rounded-[6px] flex items-center justify-center text-white font-black text-xs">B</div>
            <h1 className="text-xl font-extrabold tracking-tighter text-indigo-600 dark:text-white uppercase transition-colors">Bookified</h1>
          </div>

          <nav className="flex-1 space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all group",
                  activeTab === item.id
                    ? "bg-slate-100 dark:bg-[#18181b] text-indigo-600 dark:text-white font-semibold"
                    : "text-slate-500 dark:text-bento-muted hover:bg-slate-50 dark:hover:text-white"
                )}
              >
                <item.icon className={cn("w-4.5 h-4.5", activeTab === item.id ? "text-indigo-600 dark:text-white" : "text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300")} />
                {item.name}
              </button>
            ))}
          </nav>

          <div className="mt-auto pt-6 border-t border-slate-200 dark:border-bento-border">
            <div className="flex flex-col gap-4">
               <div className="flex items-center gap-3">
                 <button
                  onClick={() => setDarkMode(!darkMode)}
                  className="p-2 rounded-lg bg-slate-100 dark:bg-[#27272a] hover:bg-slate-200 dark:hover:bg-[#3f3f46] transition-colors"
                >
                  {darkMode ? <Sun className="w-4 h-4 text-white" /> : <Moon className="w-4 h-4 text-slate-600" />}
                </button>
                {user && (
                    <div className="text-xs">
                        <p className="font-bold text-slate-400 uppercase tracking-widest hidden lg:block">Pro Plan</p>
                        <p className="font-semibold text-slate-900 dark:text-[#71717a] truncate max-w-[120px]">{user.displayName || user.email?.split('@')[0]}</p>
                    </div>
                )}
               </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header */}
        <header className="h-16 flex items-center justify-between px-6 border-bottom border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md sticky top-0 z-30">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 -ml-2 text-slate-600 dark:text-slate-400 lg:hidden"
          >
            <Menu className="w-6 h-6" />
          </button>
          
          <div className="flex-1" />
          
          <div className="flex items-center gap-4">
             <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors">
              <Github className="w-5 h-5" />
            </a>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 md:p-10 max-w-7xl mx-auto w-full">
          {children}
        </div>
      </main>
    </div>
  );
}
