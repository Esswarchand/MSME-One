import React, { useState, useEffect } from 'react';
import { Routes, Route, useNavigate, Link } from 'react-router-dom';
import { collection, query, onSnapshot, addDoc, updateDoc, doc, serverTimestamp, getDocs, orderBy, limit, increment } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { useApp } from '../App';
import { Product, Customer, Invoice, InvoiceItem } from '../types';
import { 
  Plus, 
  Search, 
  FileText, 
  Trash2, 
  UserPlus, 
  CreditCard, 
  CheckCircle2, 
  Clock, 
  Receipt,
  ChevronLeft,
  X,
  IndianRupee,
  Calendar,
  Eye,
  Users,
  Package,
  Download
} from 'lucide-react';
import { PDFDownloadLink } from '@react-pdf/renderer';
import { InvoicePDF } from '../components/InvoicePDF';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';

// --- List View ---
const InvoiceList = () => {
  const { user, business } = useApp();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;
    const path = `users/${user.uid}/invoices`;
    const q = query(collection(db, 'users', user.uid, 'invoices'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      setInvoices(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as Invoice));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });
  }, [user]);

  const getStatusStyle = (status: string) => {
    switch(status) {
      case 'Paid': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
      case 'Partial': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300';
      case 'Unpaid': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
      default: return 'bg-brand-sidebar text-brand-secondary';
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-extrabold text-brand-on-surface tracking-tight-lg">Invoices</h1>
          <p className="text-brand-secondary font-medium">Manage sales and billings</p>
        </div>
        <button 
          onClick={() => navigate('create')}
          className="flex items-center gap-2 px-6 py-3 bg-brand-primary text-white font-bold rounded-full shadow-brand hover:scale-105 transition-all text-sm"
        >
          <Plus className="w-5 h-5" />
          Create Invoice
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {invoices.map((inv) => (
          <motion.div 
            key={inv.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-brand-surface p-6 rounded-[24px] border border-brand-line flex flex-col sm:flex-row sm:items-center justify-between gap-6 hover:shadow-md transition-all group"
          >
            <div className="flex items-center gap-6">
              <div className="w-14 h-14 bg-brand-sidebar rounded-full flex items-center justify-center text-brand-secondary group-hover:bg-brand-active group-hover:text-brand-primary transition-colors">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h4 className="text-lg font-extrabold text-brand-on-surface">{inv.invoiceNumber}</h4>
                  <span className={cn("px-3 py-1 rounded-full text-[11px] font-bold uppercase", getStatusStyle(inv.status))}>
                    {inv.status}
                  </span>
                </div>
                <div className="flex items-center gap-4 text-sm font-medium text-brand-secondary">
                  <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4 opacity-40" /> {inv.createdAt?.toDate ? format(inv.createdAt.toDate(), 'dd MMM yyyy') : 'Just now'}</span>
                  <span className="flex items-center gap-1.5 text-brand-on-surface font-bold"><Receipt className="w-4 h-4 opacity-40 font-normal" /> {inv.customerName}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-8 text-right">
              <div>
                <p className="text-[10px] font-bold text-brand-secondary uppercase tracking-[1px] mb-1">Total</p>
                <h4 className="text-xl font-extrabold text-brand-on-surface">₹{inv.total.toLocaleString()}</h4>
              </div>
              {inv.remainingBalance > 0 && (
                <div>
                  <p className="text-[10px] font-bold text-brand-error uppercase tracking-[1px] mb-1">Pending</p>
                  <h4 className="text-xl font-extrabold text-brand-error">₹{inv.remainingBalance.toLocaleString()}</h4>
                </div>
              )}
              <div className="w-px h-10 bg-brand-line hidden sm:block" />
              {business && (
                <PDFDownloadLink 
                  document={<InvoicePDF invoice={inv} business={business} />} 
                  fileName={`invoice-${inv.invoiceNumber}.pdf`}
                  className="p-3 bg-brand-sidebar hover:bg-brand-active rounded-full text-brand-secondary hover:text-brand-primary transition-all flex items-center justify-center"
                >
                  <Download className="w-5 h-5" />
                </PDFDownloadLink>
              )}
              <button 
                onClick={() => {}}
                className="p-3 bg-brand-sidebar hover:bg-brand-active rounded-full text-brand-secondary hover:text-brand-primary transition-all flex items-center justify-center"
              >
                <Eye className="w-5 h-5" />
              </button>
            </div>
          </motion.div>
        ))}
        {invoices.length === 0 && (
          <div className="py-20 text-center">
            <div className="w-20 h-20 bg-brand-sidebar rounded-[32px] flex items-center justify-center text-brand-secondary/30 mx-auto mb-6">
              <FileText className="w-10 h-10" />
            </div>
            <h3 className="text-xl font-bold text-brand-on-surface mb-2">No invoices yet</h3>
            <p className="text-brand-secondary max-w-xs mx-auto mb-8 font-medium">Start billing your customers by creating your first invoice today.</p>
            <button 
              onClick={() => navigate('create')}
              className="px-8 py-3 bg-brand-primary text-white font-bold rounded-2xl shadow-brand hover:bg-brand-primary-hover transition-all"
            >
              Create New Invoice
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// --- Create Invoice View ---
const CreateInvoice = () => {
  const { user } = useApp();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [cart, setCart] = useState<InvoiceItem[]>([]);
  const [amountPaidToday, setAmountPaidToday] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'UPI' | 'Credit'>('Cash');
  const [invoiceNumber, setInvoiceNumber] = useState('');

  // New Customer Modal
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '', email: '', gstin: '' });

  useEffect(() => {
    if (!user) return;
    
    // Fetch Products & Customers
    const pathProducts = `users/${user.uid}/products`;
    const pathCustomers = `users/${user.uid}/customers`;
    onSnapshot(query(collection(db, 'users', user.uid, 'products')), (s) => setProducts(s.docs.map(d => ({id: d.id, ...d.data()}) as Product)), (error) => handleFirestoreError(error, OperationType.LIST, pathProducts));
    onSnapshot(query(collection(db, 'users', user.uid, 'customers')), (s) => setCustomers(s.docs.map(d => ({id: d.id, ...d.data()}) as Customer)), (error) => handleFirestoreError(error, OperationType.LIST, pathCustomers));
    
    // Generate Invoice Number
    const generateInvoiceNumber = async () => {
      const pathInvoices = `users/${user.uid}/invoices`;
      const q = query(collection(db, 'users', user.uid, 'invoices'), orderBy('createdAt', 'desc'), limit(1));
      try {
        const s = await getDocs(q);
        if (s.empty) {
          setInvoiceNumber('INV-0001');
        } else {
          const lastInv = s.docs[0].data() as Invoice;
          const lastNum = parseInt(lastInv.invoiceNumber.split('-')[1]);
          setInvoiceNumber(`INV-${(lastNum + 1).toString().padStart(4, '0')}`);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, pathInvoices);
      }
    };
    generateInvoiceNumber();
  }, [user]);

  const addToCart = (p: Product) => {
    const existing = cart.find(item => item.productId === p.id);
    if (existing) {
      setCart(cart.map(item => item.productId === p.id 
        ? { ...item, quantity: item.quantity + 1, total: (item.quantity + 1) * item.price } 
        : item
      ));
    } else {
      setCart([...cart, {
        productId: p.id!,
        name: p.name,
        sku: p.sku,
        hsn: p.hsn,
        price: p.price,
        quantity: 1,
        gstRate: 18, // Default 18%
        gstAmount: (p.price * 18) / 100,
        total: p.price
      }]);
    }
  };

  const removeFromCart = (id: string) => setCart(cart.filter(i => i.productId !== id));

  const subtotal = cart.reduce((sum, i) => sum + (i.price * i.quantity), 0);
  const gst = cart.reduce((sum, i) => sum + ((i.price * i.gstRate / 100) * i.quantity), 0);
  const total = subtotal + gst;
  const remainingBalance = Math.max(0, total - amountPaidToday);

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const path = `users/${user.uid}/customers`;
    try {
      const docRef = await addDoc(collection(db, 'users', user.uid, 'customers'), { ...newCustomer, updatedAt: serverTimestamp() });
      setSelectedCustomerId(docRef.id);
      setIsCustomerModalOpen(false);
      setNewCustomer({ name: '', phone: '', email: '', gstin: '' });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const handleCreateInvoice = async () => {
    if (!user || !selectedCustomerId || cart.length === 0) return;
    setLoading(true);

    try {
      const status = amountPaidToday >= total ? 'Paid' : (amountPaidToday === 0 ? 'Unpaid' : 'Partial');
      const customer = customers.find(c => c.id === selectedCustomerId);

      const invoiceData: any = {
        invoiceNumber,
        customerId: selectedCustomerId,
        customerName: customer?.name,
        customerEmail: customer?.email,
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // Default 7 days from now
        items: cart,
        subtotal,
        gst,
        total,
        amountPaid: amountPaidToday,
        paymentMethod,
        status,
        remainingBalance,
        createdAt: serverTimestamp()
      };

      const pathInv = `users/${user.uid}/invoices`;
      let invRef;
      try {
        invRef = await addDoc(collection(db, 'users', user.uid, 'invoices'), invoiceData);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, pathInv);
      }

      // Record initial payment if any
      if (amountPaidToday > 0 && invRef) {
        const pathPay = `users/${user.uid}/payments`;
        try {
          await addDoc(collection(db, 'users', user.uid, 'payments'), {
            invoiceId: invRef.id,
            customerId: selectedCustomerId,
            amount: amountPaidToday,
            paymentMethod,
            date: serverTimestamp()
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, pathPay);
        }
      }

      // Update customer outstanding
      if (remainingBalance > 0) {
        const pathCust = `users/${user.uid}/customers/${selectedCustomerId}`;
        try {
          await updateDoc(doc(db, 'users', user.uid, 'customers', selectedCustomerId), {
            totalOutstanding: increment(remainingBalance)
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, pathCust);
        }
      }

      // Update Stock
      for (const item of cart) {
        const pathProd = `users/${user.uid}/products/${item.productId}`;
        try {
          await updateDoc(doc(db, 'users', user.uid, 'products', item.productId), {
            stock: increment(-item.quantity)
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, pathProd);
        }
      }

      navigate('/invoices');
    } catch (error) {
      console.error('Invoice creation failed:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-10">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="p-3 bg-brand-surface border border-brand-line rounded-2xl text-brand-secondary hover:text-brand-on-surface shadow-sm transition-all">
          <ChevronLeft className="w-6 h-6" />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-brand-on-surface tracking-tight">New Invoice</h1>
          <p className="text-brand-secondary font-medium">Create a new sale record for customer</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-8">
          {/* Customer Selection */}
          <section className="bg-brand-surface p-8 rounded-[40px] border border-brand-line shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-brand-on-surface flex items-center gap-2">
                <Users className="w-5 h-5 text-brand-secondary opacity-50" /> Customer Details
              </h3>
              <button 
                onClick={() => setIsCustomerModalOpen(true)}
                className="text-brand-primary font-bold text-sm flex items-center gap-1 hover:gap-2 transition-all"
              >
                <Plus className="w-4 h-4" /> Add New
              </button>
            </div>
            
            <select 
              className="w-full font-bold appearance-none shadow-sm rounded-2xl p-4"
              value={selectedCustomerId}
              onChange={e => setSelectedCustomerId(e.target.value)}
            >
              <option value="" className="bg-brand-surface">Select a customer...</option>
              {customers.map(c => <option key={c.id} value={c.id} className="bg-brand-surface">{c.name} ({c.phone})</option>)}
            </select>
          </section>

          {/* Product Picker */}
          <section className="bg-brand-surface p-8 rounded-[40px] border border-brand-line shadow-sm">
            <h3 className="text-xl font-bold text-brand-on-surface mb-6 flex items-center gap-2">
              <Package className="w-5 h-5 text-brand-secondary opacity-50" /> Add Items
            </h3>
            <div className="relative mb-6">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-brand-secondary opacity-50" />
              <input 
                type="text" 
                placeholder="Search products to add..." 
                className="w-full pl-12 pr-4 py-4 rounded-2xl font-medium"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {products.map(p => (
                <button 
                  key={p.id}
                  onClick={() => addToCart(p)}
                  className="flex items-center justify-between p-4 bg-brand-surface border border-brand-line rounded-3xl hover:bg-brand-active/50 hover:border-brand-primary transition-all group text-left"
                >
                  <div>
                    <span className="font-bold text-brand-on-surface block">{p.name}</span>
                    <span className="text-xs text-brand-secondary font-bold uppercase tracking-tight">₹{p.price} • {p.stock} in stock</span>
                  </div>
                  <div className="p-2 bg-brand-sidebar text-brand-secondary group-hover:bg-brand-primary group-hover:text-white rounded-xl transition-all">
                    <Plus className="w-4 h-4" />
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Cart Table */}
          <section className="bg-brand-surface p-8 rounded-[40px] border border-brand-line shadow-sm overflow-hidden">
            <h3 className="text-xl font-bold text-brand-on-surface mb-6">Invoice Items</h3>
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-brand-line">
                  <th className="py-4 text-left text-xs font-bold text-brand-secondary uppercase tracking-widest">Description</th>
                  <th className="py-4 text-center text-xs font-bold text-brand-secondary uppercase tracking-widest">Qty</th>
                  <th className="py-4 text-right text-xs font-bold text-brand-secondary uppercase tracking-widest">Price</th>
                  <th className="py-4 text-right text-xs font-bold text-brand-secondary uppercase tracking-widest">Total</th>
                  <th className="py-4"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-line/50">
                {cart.map(item => (
                  <tr key={item.productId}>
                    <td className="py-4">
                      <span className="font-bold text-brand-on-surface block">{item.name}</span>
                      <span className="text-xs text-brand-secondary font-semibold">{item.sku} • HSN {item.hsn}</span>
                    </td>
                    <td className="py-4 text-center">
                      <div className="inline-flex items-center bg-brand-sidebar rounded-xl p-1 border border-brand-line">
                        <button onClick={() => item.quantity > 1 && setCart(cart.map(i => i.productId === item.productId ? {...i, quantity: i.quantity - 1, total: (i.quantity - 1) * i.price} : i))} className="p-1 hover:text-brand-primary text-brand-secondary transition-colors"><Trash2 className="w-4 h-4" /></button>
                        <span className="mx-3 font-bold text-brand-on-surface">{item.quantity}</span>
                        <button onClick={() => setCart(cart.map(i => i.productId === item.productId ? {...i, quantity: i.quantity + 1, total: (i.quantity + 1) * i.price} : i))} className="p-1 hover:text-brand-primary text-brand-secondary transition-colors"><Plus className="w-4 h-4" /></button>
                      </div>
                    </td>
                    <td className="py-4 text-right font-bold text-brand-on-surface">₹{item.price.toLocaleString()}</td>
                    <td className="py-4 text-right font-bold text-brand-primary">₹{(item.price * item.quantity).toLocaleString()}</td>
                    <td className="py-4 text-right">
                      <button onClick={() => removeFromCart(item.productId)} className="p-2 text-brand-secondary/40 hover:text-brand-error transition-colors">
                        <X className="w-5 h-5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>

        {/* Totals & Summary */}
        <div className="space-y-8">
          <section className="bg-brand-surface p-8 rounded-[40px] border border-brand-line shadow-xl overflow-hidden relative">
            <div className="absolute top-0 right-0 p-8">
              <FileText className="w-20 h-20 text-brand-sidebar opacity-40" />
            </div>
            <div className="relative z-10">
              <h3 className="text-sm font-bold text-brand-secondary uppercase tracking-[0.2em] mb-8">Order Summary</h3>
              <div className="space-y-4 mb-8">
                <div className="flex justify-between font-bold text-brand-secondary">
                  <span>Subtotal</span>
                  <span>₹{subtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between font-bold text-brand-secondary">
                  <span>GST (18%)</span>
                  <span>₹{gst.toLocaleString()}</span>
                </div>
                <div className="pt-4 border-t border-brand-line flex justify-between items-end">
                  <span className="text-lg font-bold text-brand-on-surface">Total</span>
                  <span className="text-3xl font-black text-brand-on-surface tracking-tight-lg">₹{total.toLocaleString()}</span>
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-bold text-brand-secondary mb-2">Amount Paid Today</label>
                  <div className="relative">
                    <IndianRupee className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-brand-secondary opacity-40" />
                    <input 
                      type="number" 
                      className="w-full pl-12 pr-4 py-4 rounded-2xl font-bold text-xl text-brand-primary"
                      value={amountPaidToday}
                      onChange={e => setAmountPaidToday(Number(e.target.value))}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-brand-secondary mb-4">Payment Method</label>
                  <div className="grid grid-cols-3 gap-3">
                    {['Cash', 'UPI', 'Credit'].map(method => (
                      <button 
                        key={method}
                        onClick={() => setPaymentMethod(method as any)}
                        className={cn(
                          "py-3 rounded-2xl text-[11px] font-bold border-2 transition-all shadow-sm",
                          paymentMethod === method 
                            ? "bg-brand-primary border-brand-primary text-white" 
                            : "bg-brand-surface border-brand-line text-brand-secondary hover:border-brand-primary"
                        )}
                      >
                        {method}
                      </button>
                    ))}
                  </div>
                </div>

                {remainingBalance > 0 && (
                  <div className="p-4 bg-orange-50 dark:bg-orange-950/20 rounded-2xl border border-orange-100 dark:border-orange-900/30 flex items-center gap-3">
                    <Clock className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                    <div>
                      <p className="text-xs font-bold text-orange-800 dark:text-orange-300 uppercase tracking-wider">Remaining Balance</p>
                      <p className="text-lg font-extrabold text-orange-600 dark:text-orange-400">₹{remainingBalance.toLocaleString()}</p>
                    </div>
                  </div>
                )}
              </div>

              <button 
                onClick={handleCreateInvoice}
                disabled={loading || !selectedCustomerId || cart.length === 0}
                className="w-full mt-10 py-5 bg-brand-primary hover:bg-brand-primary-hover text-white font-black text-lg rounded-[24px] shadow-brand flex items-center justify-center gap-3 transition-all disabled:opacity-50 disabled:cursor-not-allowed group border-none"
              >
                {loading ? 'Processing...' : (
                  <>
                    <span>Generate Invoice</span>
                    <CheckCircle2 className="w-6 h-6 group-hover:scale-110 transition-transform" />
                  </>
                )}
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Customer Modal */}
      <AnimatePresence>
        {isCustomerModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={() => setIsCustomerModalOpen(false)} className="absolute inset-0 bg-black/40 backdrop-blur-md" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="relative bg-brand-surface p-10 rounded-[40px] shadow-2xl max-w-md w-full border border-brand-line">
              <h2 className="text-2xl font-bold mb-8 text-brand-on-surface">Add New Customer</h2>
              <form onSubmit={handleAddCustomer} className="space-y-6">
                <div>
                  <label className="block text-sm font-bold text-brand-secondary mb-2 uppercase tracking-wide">Full Name</label>
                  <input required placeholder="Client Name" className="w-full p-4 rounded-2xl font-medium" value={newCustomer.name} onChange={e => setNewCustomer({...newCustomer, name: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-bold text-brand-secondary mb-2 uppercase tracking-wide">Email Address</label>
                  <input type="email" placeholder="client@example.com" className="w-full p-4 rounded-2xl font-medium" value={newCustomer.email} onChange={e => setNewCustomer({...newCustomer, email: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-bold text-brand-secondary mb-2 uppercase tracking-wide">Phone Number</label>
                  <input required placeholder="+91 00000 00000" className="w-full p-4 rounded-2xl font-medium" value={newCustomer.phone} onChange={e => setNewCustomer({...newCustomer, phone: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-bold text-brand-secondary mb-2 uppercase tracking-wide">GSTIN (Optional)</label>
                  <input placeholder="GST Number" className="w-full p-4 rounded-2xl font-medium" value={newCustomer.gstin} onChange={e => setNewCustomer({...newCustomer, gstin: e.target.value})} />
                </div>
                <button type="submit" className="w-full py-4 bg-brand-primary hover:bg-brand-primary-hover text-white font-bold rounded-2xl transition-all border-none">Create Customer</button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default function Invoices() {
  return (
    <Routes>
      <Route path="/" element={<InvoiceList />} />
      <Route path="/create" element={<CreateInvoice />} />
    </Routes>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
