import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, getDocs } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { useApp } from '../App';
import { Invoice, Product } from '../types';
import { 
  TrendingUp, 
  Clock, 
  AlertTriangle, 
  IndianRupee, 
  Calendar,
  ChevronRight,
  TrendingDown,
  Plus
} from 'lucide-react';
import { motion } from 'motion/react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import { format, subDays, isWithinInterval, startOfDay, endOfDay } from 'date-fns';

export default function Dashboard() {
  const { user, business } = useApp();
  const [stats, setStats] = useState({
    totalSales: 0,
    outstanding: 0,
    lowStockCount: 0,
  });
  const [agingData, setAgingData] = useState({
    under30: 0,
    under60: 0,
    over60: 0
  });
  const [salesHistory, setSalesHistory] = useState<any[]>([]);
  const [recentInvoices, setRecentInvoices] = useState<Invoice[]>([]);

  useEffect(() => {
    if (!user) return;

    // Real-time Invoices
    const pathInvoices = `users/${user.uid}/invoices`;
    const qInvoices = query(collection(db, 'users', user.uid, 'invoices'));
    const unsubscribeInvoices = onSnapshot(qInvoices, (snapshot) => {
      const invoices = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as Invoice);
      
      let totalSales = 0;
      let outstanding = 0;
      let u30 = 0, u60 = 0, o60 = 0;
      const now = new Date();

      invoices.forEach(inv => {
        totalSales += inv.total;
        outstanding += inv.remainingBalance;

        if (inv.remainingBalance > 0) {
          const createdDate = inv.createdAt?.toDate ? inv.createdAt.toDate() : new Date();
          const diffDays = Math.floor((now.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24));
          
          if (diffDays <= 30) u30 += inv.remainingBalance;
          else if (diffDays <= 60) u60 += inv.remainingBalance;
          else o60 += inv.remainingBalance;
        }
      });

      setStats(prev => ({ ...prev, totalSales, outstanding }));
      setAgingData({ under30: u30, under60: u60, over60: o60 });

      // Calculate Sales Last 7 Days
      const last7Days = Array.from({ length: 7 }, (_, i) => {
        const d = subDays(new Date(), 6 - i);
        return {
          date: format(d, 'MMM dd'),
          fullDate: d,
          total: 0
        };
      });

      last7Days.forEach(day => {
        const dayInvoices = invoices.filter(inv => {
          const invDate = inv.createdAt?.toDate ? inv.createdAt.toDate() : new Date();
          return isWithinInterval(invDate, { 
            start: startOfDay(day.fullDate), 
            end: endOfDay(day.fullDate) 
          });
        });
        day.total = dayInvoices.reduce((sum, current) => sum + current.total, 0);
      });

      setSalesHistory(last7Days);
      setRecentInvoices(invoices.sort((a, b) => {
        const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date();
        const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date();
        return dateB.getTime() - dateA.getTime();
      }).slice(0, 5));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, pathInvoices);
    });

    // Real-time Products (Low Stock)
    const pathProducts = `users/${user.uid}/products`;
    const qProducts = query(collection(db, 'users', user.uid, 'products'), where('stock', '<', 10));
    const unsubscribeProducts = onSnapshot(qProducts, (snapshot) => {
      setStats(prev => ({ ...prev, lowStockCount: snapshot.size }));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, pathProducts);
    });

    return () => {
      unsubscribeInvoices();
      unsubscribeProducts();
    };
  }, [user]);

  const KPICard = ({ title, value, color, isAlert }: any) => (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-brand-surface p-6 rounded-[24px] border border-brand-line transition-all hover:shadow-md h-full"
    >
      <p className="text-[12px] font-bold text-brand-secondary uppercase tracking-[1px] mb-2">{title}</p>
      <h3 className={cn(
        "text-[36px] font-extrabold tracking-tight-lg leading-tight",
        isAlert ? "text-brand-error" : "text-brand-on-surface"
      )}>
        {typeof value === 'number' && title.includes('Total') ? `₹${value.toLocaleString()}` : value}
        {(typeof value === 'number' && title === 'Outstanding') && `₹${value.toLocaleString()}`}
      </h3>
    </motion.div>
  );

  const getStatusStyle = (status: string) => {
    switch(status) {
      case 'Paid': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
      case 'Partial': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300';
      default: return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
    }
  };

  return (
    <div className="space-y-8 pb-32">
      {/* KPI Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <KPICard title="Total Sales" value={stats.totalSales} />
        <KPICard title="Outstanding" value={stats.outstanding} />
        <KPICard title="Low Stock" value={stats.lowStockCount} isAlert={stats.lowStockCount > 10} />
        <KPICard title="Avg. Age" value="22d" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Recent Invoices Table */}
        <div className="xl:col-span-7 bg-brand-surface p-6 rounded-[24px] border border-brand-line shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-[18px] font-bold text-brand-on-surface">Recent Invoices</h3>
            <button className="text-brand-primary text-sm font-bold hover:underline">View All</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-brand-line">
                  <th className="text-left text-[11px] font-bold text-brand-secondary uppercase py-3 px-2">Invoice</th>
                  <th className="text-left text-[11px] font-bold text-brand-secondary uppercase py-3 px-2">Customer</th>
                  <th className="text-left text-[11px] font-bold text-brand-secondary uppercase py-3 px-2">Amount</th>
                  <th className="text-left text-[11px] font-bold text-brand-secondary uppercase py-3 px-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-line/50">
                {recentInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-brand-sidebar/30 transition-colors">
                    <td className="py-4 px-2 text-[13px] font-extrabold text-brand-on-surface">{inv.invoiceNumber}</td>
                    <td className="py-4 px-2 text-[13px] text-brand-secondary font-medium">{inv.customerName}</td>
                    <td className="py-4 px-2 text-[13px] font-bold text-brand-on-surface">₹{inv.total.toLocaleString()}</td>
                    <td className="py-4 px-2">
                      <span className={cn(
                        "px-3 py-1 rounded-full text-[10px] font-bold uppercase",
                        getStatusStyle(inv.status)
                      )}>
                        {inv.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {recentInvoices.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-brand-secondary text-sm italic font-medium">No recent sales records found</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Sidebar Dashboard Items */}
        <div className="xl:col-span-5 space-y-6">
          {/* Aging Report */}
          <div className="bg-brand-surface p-6 rounded-[24px] border border-brand-line">
            <h3 className="text-[18px] font-bold text-brand-on-surface mb-5">Aging Report</h3>
            <div className="space-y-4">
              {[
                { label: '< 30 days', value: agingData.under30, percent: stats.outstanding ? (agingData.under30 / stats.outstanding) * 100 : 0, color: '#005AC1' },
                { label: '30-60 days', value: agingData.under60, percent: stats.outstanding ? (agingData.under60 / stats.outstanding) * 100 : 0, color: '#F2994A' },
                { label: '> 60 days', value: agingData.over60, percent: stats.outstanding ? (agingData.over60 / stats.outstanding) * 100 : 0, color: '#EB5757' },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between gap-4">
                  <span className="text-[13px] text-brand-secondary w-20">{item.label}</span>
                  <div className="flex-1 h-2 bg-brand-sidebar rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${item.percent}%` }}
                      style={{ backgroundColor: item.color }}
                      className="h-full rounded-full" 
                    />
                  </div>
                  <span className="text-[13px] font-bold w-12 text-right">₹{Math.round(item.value/1000)}k</span>
                </div>
              ))}
            </div>

            <h3 className="text-[16px] font-bold text-brand-on-surface mt-10 mb-4">Weekly Growth</h3>
            <div className="h-40 bg-gradient-to-b from-brand-sidebar to-brand-surface rounded-2xl flex items-flex-end gap-3 p-5 overflow-hidden">
              {salesHistory.map((day, idx) => (
                <motion.div 
                  key={idx}
                  initial={{ height: 0 }}
                  animate={{ height: `${(day.total / (Math.max(...salesHistory.map(d => d.total)) || 1)) * 100}%` }}
                  className="flex-1 bg-brand-primary opacity-80 rounded-t-[4px]"
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Floating Action Button */}
      <button 
        onClick={() => {}}
        className="fixed bottom-10 right-10 bg-brand-primary text-white py-4 px-8 rounded-[20px] font-bold text-[16px] shadow-brand hover:scale-105 transition-transform flex items-center gap-3 z-50"
      >
        <Plus className="w-5 h-5" />
        Create Invoice
      </button>
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
