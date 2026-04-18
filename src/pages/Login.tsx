import React from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithGoogle } from '../firebase';
import { motion } from 'motion/react';
import { LogIn } from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();

  const handleLogin = async () => {
    try {
      await signInWithGoogle();
      navigate('/');
    } catch (error) {
      console.error('Login failed:', error);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-brand-bg">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full p-6 text-center"
      >
        <div className="mb-12">
          <h1 className="text-[48px] font-extrabold text-brand-primary tracking-tight-lg leading-none mb-4">
            MSME One
          </h1>
          <p className="text-lg font-medium text-brand-secondary">Management for modern businesses</p>
        </div>

        <div className="bg-brand-surface p-10 rounded-[40px] border border-brand-line shadow-sm">
          <h2 className="text-2xl font-bold text-brand-on-surface mb-8">Login to account</h2>
          
          <button 
            onClick={handleLogin}
            className="w-full flex items-center justify-center gap-4 py-4 bg-brand-surface hover:bg-brand-sidebar text-brand-on-surface font-bold border-2 border-brand-line rounded-full transition-all group"
          >
            <img src="https://www.gstatic.com/firebase/anonymous-app-config/google_logo.svg" className="w-5 h-5" alt="Google" />
            <span>Continue with Google</span>
          </button>
          
          <p className="mt-8 text-xs text-brand-secondary font-medium uppercase tracking-widest">
            Identity secured by Google
          </p>
        </div>
      </motion.div>
    </div>
  );
}
