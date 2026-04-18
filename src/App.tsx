import React, { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useNavigate, useLocation } from 'react-router-dom';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot, collection, query, orderBy, limit, where } from 'firebase/firestore';
import { auth, db, signInWithGoogle, logout, handleFirestoreError, OperationType } from './firebase';
import { BusinessProfile } from './types';
import { 
  LayoutDashboard, 
  Package, 
  FileText, 
  Users, 
  LogOut, 
  Menu, 
  X, 
  ChevronRight,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  AlertCircle,
  Sun,
  Moon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// --- Utilities ---
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Context ---
interface AppContextType {
  user: User | null;
  loading: boolean;
  business: BusinessProfile | null;
  setBusiness: (b: BusinessProfile) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};

// --- Error Boundary ---
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean; error: any }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    (this as any).state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  render() {
    if ((this as any).state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
          <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center">
            <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Something went wrong</h1>
            <p className="text-gray-600 mb-6">We encountered an error. Please try refreshing the page.</p>
            <pre className="text-xs bg-red-50 p-4 rounded text-left overflow-auto mb-6 text-red-700 max-h-40">
              {JSON.stringify((this as any).state.error, null, 2)}
            </pre>
            <button 
              onClick={() => window.location.reload()}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl transition-colors"
            >
              Refresh Page
            </button>
          </div>
        </div>
      );
    }
    return (this as any).props.children;
  }
}

// --- Layout Components ---
const Sidebar = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const { user, logout, business } = useApp();
  const location = useLocation();
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 1024);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Inventory', path: '/inventory', icon: Package },
    { name: 'Invoices', path: '/invoices', icon: FileText },
    { name: 'Customers', path: '/customers', icon: Users },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      <motion.aside
        initial={false}
        animate={{ x: (isOpen || !isMobile) ? 0 : -300 }}
        className={cn(
          "fixed top-0 left-0 h-full w-[260px] bg-brand-sidebar border-r border-brand-line z-50 transition-all lg:translate-x-0",
          !isOpen && "hidden lg:block"
        )}
      >
        <div className="p-6">
          <div className="flex items-center gap-3 mb-10">
            <h1 className="text-2xl font-extrabold text-brand-primary tracking-tight-sm leading-none">
              {business?.name || 'MSME One'}
            </h1>
          </div>

          <nav className="space-y-2">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path));
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  onClick={() => onClose()}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-full transition-all duration-200 group relative font-medium text-sm",
                    isActive 
                      ? "bg-brand-active text-brand-on-surface" 
                      : "text-brand-secondary hover:bg-brand-active/30 hover:text-brand-on-surface"
                  )}
                >
                  <item.icon className={cn("w-5 h-5 opacity-60", isActive ? "text-brand-primary opacity-100" : "text-brand-secondary")} />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="absolute bottom-4 left-4 right-4">
          <button 
            onClick={() => logout()}
            className="w-full flex items-center gap-4 px-4 py-3.5 text-brand-secondary hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 rounded-2xl transition-all"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </motion.aside>
    </>
  );
};

const Header = ({ onOpenSidebar }: { onOpenSidebar: () => void }) => {
  const { user, business, theme, toggleTheme } = useApp();
  return (
    <header className="sticky top-0 z-30 bg-brand-bg/80 backdrop-blur-md flex items-center justify-between px-8 py-8 lg:px-10">
      <div className="flex items-center gap-4">
        <button onClick={onOpenSidebar} className="p-2 -ml-2 text-brand-secondary lg:hidden">
          <Menu className="w-6 h-6" />
        </button>
        <div className="header-title">
          <p className="text-sm font-medium text-brand-secondary">Welcome back, {user?.displayName}</p>
          <h1 className="text-3xl font-extrabold text-brand-on-surface tracking-tight-lg leading-tight">Financial Overview</h1>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <button 
          onClick={toggleTheme}
          className="p-3 bg-brand-active border border-brand-line shadow-sm rounded-full text-brand-primary hover:scale-105 transition-transform"
        >
          {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
        </button>
        <div className="w-10 h-10 bg-brand-active border border-brand-line rounded-full overflow-hidden shadow-sm">
          <img 
            src={user?.photoURL || 'https://picsum.photos/seed/user/100/100'} 
            className="w-full h-full object-cover"
            alt="User Profile"
            referrerPolicy="no-referrer"
          />
        </div>
      </div>
    </header>
  );
};

// --- Pages ---
import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import Invoices from './pages/Invoices';
import Customers from './pages/Customers';
import Login from './pages/Login';
import Onboarding from './pages/Onboarding';

function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [business, setBusiness] = useState<BusinessProfile | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>((localStorage.getItem('theme') as 'light' | 'dark') || 'light');

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
  };

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        // Fetch business info
        const path = `businesses/${u.uid}`;
        try {
          const docRef = doc(db, 'businesses', u.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setBusiness(docSnap.data() as BusinessProfile);
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, path);
        }
      }
      setLoading(false);
    });
  }, []);

  return (
    <AppContext.Provider value={{ user, loading, business, setBusiness, theme, toggleTheme }}>
      {children}
    </AppContext.Provider>
  );
}

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { user, loading, business } = useApp();
  const location = useLocation();

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }} className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full" />
    </div>
  );
  
  if (!user) return <Navigate to="/login" state={{ from: location }} />;
  if (!business && location.pathname !== '/onboarding') return <Navigate to="/onboarding" />;
  if (business && location.pathname === '/onboarding') return <Navigate to="/" />;

  return <>{children}</>;
}

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <ErrorBoundary>
      <AppProvider>
        <Router>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/onboarding" element={<PrivateRoute><Onboarding /></PrivateRoute>} />
            <Route
              path="/*"
              element={
                <PrivateRoute>
                  <div className="min-h-screen bg-brand-bg flex">
                    <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
                    <div className="flex-1 flex flex-col lg:pl-[260px]">
                      <Header onOpenSidebar={() => setSidebarOpen(true)} />
                      <main className="p-6 lg:p-10 max-w-7xl mx-auto w-full">
                        <Routes>
                          <Route path="/" element={<Dashboard />} />
                          <Route path="/inventory" element={<Inventory />} />
                          <Route path="/invoices/*" element={<Invoices />} />
                          <Route path="/customers/*" element={<Customers />} />
                        </Routes>
                      </main>
                    </div>
                  </div>
                </PrivateRoute>
              }
            />
          </Routes>
        </Router>
      </AppProvider>
    </ErrorBoundary>
  );
}
