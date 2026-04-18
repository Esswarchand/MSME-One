import React, { useState, useEffect } from 'react';
import { Routes, Route, useNavigate, useParams, Link } from 'react-router-dom';
import { collection, query, onSnapshot, getDocs, where, doc, updateDoc, increment, addDoc, serverTimestamp, orderBy } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { useApp } from '../App';
import { Customer, Invoice, Payment } from '../types';
import { 
  Users, 
  Search, 
  Plus, 
  ChevronRight, 
  Phone, 
  FileText, 
  ArrowLeft, 
  Clock, 
  CheckCircle2, 
  IndianRupee,
  History,
  TrendingUp,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';

// --- Customer List View ---
const CustomerList = () => {
  const { user } = useApp();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;
    const path = `users/${user.uid}/customers`;
    const q = query(collection(db, 'users', user.uid, 'customers'));
    return onSnapshot(q, (snapshot) => {
      setCustomers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as Customer));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });
  }, [user]);

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase()) || 
    c.phone.includes(search)
  );

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-extrabold text-brand-on-surface tracking-tight-lg">Customers</h1>
          <p className="text-brand-secondary font-medium text-sm">Relationships and outstanding receivables</p>
        </div>
        <button className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white font-bold rounded-2xl shadow-xl shadow-blue-600/20 hover:bg-blue-700 transition-all">
          <Plus className="w-5 h-5" />
          Add Customer
        </button>
      </div>

      <div className="flex bg-brand-surface p-2 rounded-2xl border border-brand-line items-center gap-2 shadow-sm max-w-md">
        <Search className="w-5 h-5 text-brand-secondary ml-2" />
        <input 
          type="text" 
          placeholder="Search by name or phone..." 
          className="flex-1 bg-transparent border-none outline-none p-2 font-medium text-brand-on-surface placeholder:text-brand-secondary/50"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredCustomers.map((c) => (
          <motion.div 
            key={c.id}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={() => navigate(c.id!)}
            className="bg-brand-surface p-8 rounded-[32px] sm:rounded-[40px] border border-brand-line shadow-sm hover:shadow-brand hover:-translate-y-1 transition-all cursor-pointer group"
          >
            <div className="flex items-center gap-4 mb-6">
              <div className="w-14 h-14 bg-brand-sidebar text-brand-secondary rounded-2xl flex items-center justify-center group-hover:bg-brand-primary group-hover:text-white transition-all">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-lg font-bold text-brand-on-surface">{c.name}</h4>
                <p className="text-sm font-medium text-brand-secondary flex items-center gap-1">
                  <Phone className="w-3 h-3" /> {c.phone}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-brand-sidebar rounded-3xl border border-transparent group-hover:border-brand-active group-hover:bg-brand-active/50 transition-all">
              <div>
                <p className="text-[10px] font-bold text-brand-secondary uppercase tracking-widest mb-1">Outstanding</p>
                <p className={cn("text-xl font-black tracking-tight", (c.totalOutstanding || 0) > 0 ? "text-orange-600" : "text-green-600")}>
                  ₹{(c.totalOutstanding || 0).toLocaleString()}
                </p>
              </div>
              <ChevronRight className="w-6 h-6 text-brand-secondary/40 group-hover:text-brand-primary transition-colors" />
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

// --- Customer Ledger View ---
const CustomerLedger = () => {
  const { user } = useApp();
  const { customerId } = useParams();
  const navigate = useNavigate();
  
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [records, setRecords] = useState<Payment[]>([]);
  
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [paymentAmount, setPaymentAmount] = useState(0);

  useEffect(() => {
    if (!user || !customerId) return;
    
    // Fetch Customer
    const pathCustomer = `users/${user.uid}/customers/${customerId}`;
    const unsubCustomer = onSnapshot(doc(db, 'users', user.uid, 'customers', customerId), (doc) => {
      if (doc.exists()) setCustomer({ id: doc.id, ...doc.data() } as Customer);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, pathCustomer);
    });

    // Fetch Invoices
    const pathInvoices = `users/${user.uid}/invoices`;
    const qInvoices = query(collection(db, 'users', user.uid, 'invoices'), where('customerId', '==', customerId), orderBy('createdAt', 'desc'));
    const unsubInvoices = onSnapshot(qInvoices, (s) => setInvoices(s.docs.map(d => ({id: d.id, ...d.data()}) as Invoice)), (error) => {
      handleFirestoreError(error, OperationType.LIST, pathInvoices);
    });

    // Fetch Payments
    const pathPayments = `users/${user.uid}/payments`;
    const qPayments = query(collection(db, 'users', user.uid, 'payments'), where('customerId', '==', customerId), orderBy('date', 'desc'));
    const unsubPayments = onSnapshot(qPayments, (s) => setRecords(s.docs.map(d => ({id: d.id, ...d.data()}) as Payment)), (error) => {
      handleFirestoreError(error, OperationType.LIST, pathPayments);
    });

    return () => {
      unsubCustomer();
      unsubInvoices();
      unsubPayments();
    };
  }, [user, customerId]);

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedInvoice || !customer) return;

    try {
      const remainingAfter = Math.max(0, selectedInvoice.remainingBalance - paymentAmount);
      const newStatus = remainingAfter === 0 ? 'Paid' : 'Partial';

      // 1. Add payment record
      const pathPay = `users/${user.uid}/payments`;
      try {
        await addDoc(collection(db, 'users', user.uid, 'payments'), {
          invoiceId: selectedInvoice.id,
          customerId: customer.id,
          amount: paymentAmount,
          paymentMethod: 'Cash',
          date: serverTimestamp()
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, pathPay);
      }

      // 2. Update invoice status and balance
      const pathInv = `users/${user.uid}/invoices/${selectedInvoice.id}`;
      try {
        await updateDoc(doc(db, 'users', user.uid, 'invoices', selectedInvoice.id!), {
          amountPaid: increment(paymentAmount),
          remainingBalance: remainingAfter,
          status: newStatus
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, pathInv);
      }

      // 3. Update customer total outstanding
      const pathCust = `users/${user.uid}/customers/${customer.id}`;
      try {
        await updateDoc(doc(db, 'users', user.uid, 'customers', customer.id!), {
          totalOutstanding: increment(-paymentAmount)
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, pathCust);
      }

      setIsPaymentModalOpen(false);
      setPaymentAmount(0);
      setSelectedInvoice(null);
    } catch (error) {
      console.error('Payment tracking failed:', error);
    }
  };

  return (
    <div className="space-y-10">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/customers')} className="p-3 bg-brand-surface border border-brand-line rounded-2xl text-brand-secondary hover:text-brand-on-surface shadow-sm transition-all">
          <ArrowLeft className="w-6 h-6" />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-brand-on-surface tracking-tight">{customer?.name}</h1>
          <p className="text-brand-secondary font-medium tracking-tight">Customer Ledger & History</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Statistics Columns */}
        <div className="space-y-6">
          <div className="bg-brand-surface p-8 rounded-[40px] border border-brand-line shadow-sm">
            <p className="text-xs font-bold text-brand-secondary uppercase tracking-[0.2em] mb-4">Current Outstanding</p>
            <h2 className="text-4xl font-black text-orange-600 tracking-tight mb-2">₹{(customer?.totalOutstanding || 0).toLocaleString()}</h2>
            <div className="flex items-center gap-2 text-sm font-bold text-red-500">
              <TrendingUp className="w-4 h-4" />
              <span>Pending Dues</span>
            </div>
          </div>

          <div className="bg-brand-surface p-8 rounded-[40px] border border-brand-line shadow-sm">
            <h3 className="text-sm font-bold text-brand-secondary uppercase tracking-widest mb-6">Recent Payments</h3>
            <div className="space-y-4">
              {records.slice(0, 5).map(record => (
                <div key={record.id} className="flex justify-between items-center py-2">
                  <div>
                    <p className="text-sm font-bold text-brand-on-surface">₹{record.amount.toLocaleString()}</p>
                    <p className="text-xs text-brand-secondary font-medium">{record.date?.toDate ? format(record.date.toDate(), 'dd MMM, HH:mm') : 'Recently'}</p>
                  </div>
                  <div className="p-2 bg-green-50 dark:bg-green-950/20 text-green-600 dark:text-green-400 rounded-lg">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                </div>
              ))}
              {records.length === 0 && <p className="text-center text-brand-secondary py-4 font-medium italic">No payments recorded</p>}
            </div>
          </div>
        </div>

        {/* Invoice Table */}
        <div className="lg:col-span-2 bg-brand-surface p-8 rounded-[40px] border border-brand-line shadow-sm">
          <h3 className="text-xl font-bold text-brand-on-surface mb-8 flex items-center gap-2">
            <History className="w-6 h-6 text-brand-secondary opacity-50" /> Invoice History
          </h3>
          <div className="space-y-4">
            {invoices.map(inv => (
              <div key={inv.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-[32px] border border-brand-line hover:bg-brand-sidebar transition-all group">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <span className="font-bold text-brand-on-surface group-hover:text-brand-primary transition-colors">{inv.invoiceNumber}</span>
                    <span className={cn(
                      "px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest",
                      inv.status === 'Paid' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' : 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300'
                    )}>
                      {inv.status}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-brand-secondary">{inv.createdAt?.toDate ? format(inv.createdAt.toDate(), 'dd MMM yyyy') : ''}</p>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-8">
                  <div className="text-right">
                    <p className="text-[10px] font-bold text-brand-secondary uppercase tracking-widest">Balance</p>
                    <p className="text-lg font-bold text-brand-on-surface">₹{inv.remainingBalance.toLocaleString()}</p>
                  </div>
                  {inv.remainingBalance > 0 && (
                    <button 
                      onClick={() => { setSelectedInvoice(inv); setIsPaymentModalOpen(true); }}
                      className="px-6 py-3 bg-brand-primary text-white text-xs font-bold rounded-2xl shadow-brand hover:bg-brand-primary-hover transition-all border-none"
                    >
                      Collect Payment
                    </button>
                  )}
                  {inv.remainingBalance === 0 && (
                    <div className="w-10 h-10 bg-green-50 dark:bg-green-950/20 text-green-600 dark:text-green-400 rounded-full flex items-center justify-center">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isPaymentModalOpen && selectedInvoice && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={() => setIsPaymentModalOpen(false)} className="absolute inset-0 bg-black/40 backdrop-blur-md" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="relative bg-brand-surface p-10 rounded-[40px] shadow-2xl max-w-md w-full border border-brand-line">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-bold text-brand-on-surface">Record Payment</h2>
                <button onClick={() => setIsPaymentModalOpen(false)} className="text-brand-secondary hover:text-brand-on-surface transition-colors"><X /></button>
              </div>
              <p className="text-brand-secondary mb-6 font-medium tracking-tight">
                Receiving payment against invoice <span className="text-brand-primary font-bold">{selectedInvoice.invoiceNumber}</span>. Total due is <span className="font-bold text-brand-on-surface">₹{selectedInvoice.remainingBalance.toLocaleString()}</span>.
              </p>
              <form onSubmit={handleRecordPayment} className="space-y-8">
                <div>
                  <label className="block text-sm font-bold text-brand-secondary mb-2 uppercase tracking-wide">Payment Amount (₹)</label>
                  <div className="relative">
                    <IndianRupee className="absolute left-4 top-1/2 -translate-y-1/2 w-6 h-6 text-brand-secondary font-bold opacity-40" />
                    <input 
                      required 
                      type="number" 
                      max={selectedInvoice.remainingBalance}
                      className="w-full pl-12 pr-5 py-5 rounded-2xl font-black text-2xl text-brand-primary" 
                      value={paymentAmount} 
                      onChange={e => setPaymentAmount(Number(e.target.value))} 
                    />
                  </div>
                </div>
                <button type="submit" className="w-full py-5 bg-green-600 dark:bg-green-700 text-white font-black text-lg rounded-2xl shadow-brand hover:opacity-90 border-none">Record Payment</button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default function Customers() {
  return (
    <Routes>
      <Route path="/" element={<CustomerList />} />
      <Route path="/:customerId" element={<CustomerLedger />} />
    </Routes>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
