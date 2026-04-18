import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useApp } from '../App';
import { motion } from 'motion/react';
import { Building2, MapPin, Hash, Calculator, ArrowRight } from 'lucide-react';

export default function Onboarding() {
  const { user, setBusiness } = useApp();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    gstin: '',
    address: '',
    currency: 'INR'
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);

    try {
      const businessData = {
        ...formData,
        updatedAt: serverTimestamp()
      };
      const path = `businesses/${user.uid}`;
      try {
        await setDoc(doc(db, 'businesses', user.uid), businessData);
        setBusiness(businessData as any);
        navigate('/');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    } catch (error) {
      console.error('Onboarding failed:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-brand-bg p-6">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-xl w-full"
      >
        <div className="mb-10 text-center">
          <span className="inline-block px-4 py-1.5 bg-brand-active text-brand-primary rounded-full text-xs font-bold uppercase tracking-wider mb-4">
            Setup Wizard
          </span>
          <h1 className="text-3xl font-bold text-brand-on-surface mb-2">Welcome to MSME One</h1>
          <p className="text-brand-secondary font-medium">Let's set up your business profile to get started.</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-brand-surface p-6 sm:p-10 rounded-[32px] sm:rounded-[40px] shadow-brand border border-brand-line">
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-brand-on-surface-variant mb-2 ml-1">Business Name</label>
              <div className="relative">
                <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-brand-secondary font-medium opacity-60" />
                <input
                  required
                  type="text"
                  placeholder="e.g. Acme Solutions"
                  className="w-full pl-12 pr-4 py-4 rounded-2xl font-medium"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-bold text-brand-on-surface-variant mb-2 ml-1">GSTIN</label>
                <div className="relative">
                  <Hash className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-brand-secondary font-medium opacity-60" />
                  <input
                    required
                    type="text"
                    placeholder="22AAAAA0000A1Z5"
                    className="w-full pl-12 pr-4 py-4 rounded-2xl font-medium"
                    value={formData.gstin}
                    onChange={e => setFormData({ ...formData, gstin: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-brand-on-surface-variant mb-2 ml-1">Currency</label>
                <div className="relative">
                  <Calculator className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-brand-secondary font-medium opacity-60" />
                  <select
                    className="w-full pl-12 pr-4 py-4 rounded-2xl font-medium appearance-none"
                    value={formData.currency}
                    onChange={e => setFormData({ ...formData, currency: e.target.value })}
                  >
                    <option value="INR" className="bg-brand-surface text-brand-on-surface">INR (₹)</option>
                    <option value="USD" className="bg-brand-surface text-brand-on-surface">USD ($)</option>
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-brand-on-surface-variant mb-2 ml-1">Business Address</label>
              <div className="relative">
                <MapPin className="absolute left-4 top-6 w-5 h-5 text-brand-secondary font-medium opacity-60" />
                <textarea
                  required
                  rows={3}
                  placeholder="Enter full business address"
                  className="w-full pl-12 pr-4 py-4 rounded-2xl font-medium resize-none text-brand-on-surface"
                  value={formData.address}
                  onChange={e => setFormData({ ...formData, address: e.target.value })}
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-10 py-4 bg-brand-primary hover:bg-brand-primary-hover text-white font-bold rounded-2xl shadow-brand flex items-center justify-center gap-3 transition-all disabled:opacity-50 disabled:cursor-not-allowed group border-none"
          >
            {loading ? 'Creating Profile...' : (
              <>
                <span>Complete Setup</span>
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
