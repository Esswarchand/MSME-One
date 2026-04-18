import React, { useState, useEffect, useRef } from 'react';
import { collection, query, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useApp } from '../App';
import { Product } from '../types';
import { 
  Plus, 
  Search, 
  Upload, 
  Download, 
  Edit2, 
  Trash2, 
  X, 
  MoreVertical,
  ArrowUpRight,
  Filter,
  PackageCheck,
  FileSpreadsheet
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import * as XLSX from 'xlsx';

export default function Inventory() {
  const { user } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState<Partial<Product>>({
    name: '', sku: '', hsn: '', price: 0, stock: 0
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) return;
    const path = `users/${user.uid}/products`;
    const q = query(collection(db, 'users', user.uid, 'products'));
    return onSnapshot(q, (snapshot) => {
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as Product));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const data = { ...formData, updatedAt: serverTimestamp() };
      if (editingProduct?.id) {
        const path = `users/${user.uid}/products/${editingProduct.id}`;
        try {
          await updateDoc(doc(db, 'users', user.uid, 'products', editingProduct.id), data);
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      } else {
        const path = `users/${user.uid}/products`;
        try {
          await addDoc(collection(db, 'users', user.uid, 'products'), data);
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      }
      setIsModalOpen(false);
      setEditingProduct(null);
      setFormData({ name: '', sku: '', hsn: '', price: 0, stock: 0 });
    } catch (error) {
      console.error('Error saving product:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!user || !confirm('Are you sure you want to delete this product?')) return;
    const path = `users/${user.uid}/products/${id}`;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'products', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const handleBulkImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: 'binary' });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data: any[] = XLSX.utils.sheet_to_json(ws);

      const batch = writeBatch(db);
      const path = `users/${user.uid}/products`;
      data.forEach((row) => {
        const productRef = doc(collection(db, 'users', user.uid, 'products'));
        batch.set(productRef, {
          name: row['Product Name'] || row['name'] || '',
          sku: String(row['SKU'] || row['sku'] || ''),
          hsn: String(row['HSN Code'] || row['hsn'] || ''),
          price: Number(row['Price'] || row['price'] || 0),
          stock: Number(row['Current Stock'] || row['stock'] || 0),
          updatedAt: serverTimestamp()
        });
      });
      try {
        await batch.commit();
        alert(`Successfully imported ${data.length} products!`);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    };
    reader.readAsBinaryString(file);
  };

  const downloadTemplate = () => {
    const ws = XLSX.utils.json_to_sheet([
      { 'Product Name': 'Sample Product', 'SKU': 'SKU001', 'HSN Code': '1234', 'Price': 499, 'Current Stock': 50 }
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template");
    XLSX.writeFile(wb, "msme_one_product_template.xlsx");
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) || 
    p.sku.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-brand-on-surface tracking-tight-lg">Inventory</h1>
          <p className="text-brand-secondary font-medium text-sm">Manage your products and stock levels</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={downloadTemplate}
            className="flex items-center gap-2 px-4 py-2.5 bg-brand-surface border border-brand-line text-brand-secondary font-semibold rounded-xl hover:bg-brand-sidebar transition-all text-sm"
          >
            <Download className="w-4 h-4" />
            Template
          </button>
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 px-4 py-2.5 bg-brand-active text-brand-primary font-semibold rounded-xl hover:opacity-80 transition-all text-sm"
          >
            <Upload className="w-4 h-4" />
            Bulk Import
          </button>
          <input type="file" ref={fileInputRef} onChange={handleBulkImport} className="hidden" accept=".xlsx, .xls, .csv" />
          <button 
            onClick={() => { setIsModalOpen(true); setEditingProduct(null); setFormData({ name: '', sku: '', hsn: '', price: 0, stock: 0 }); }}
            className="flex items-center gap-2 px-5 py-2.5 bg-brand-primary text-white font-bold rounded-xl shadow-brand hover:bg-brand-primary-hover transition-all text-sm border-none"
          >
            <Plus className="w-5 h-5" />
            Add Product
          </button>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-brand-surface p-6 rounded-3xl border border-brand-line flex items-center gap-4">
          <div className="p-3 bg-brand-active text-brand-primary rounded-xl">
            <PackageCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-brand-secondary uppercase tracking-wider mb-1">Total Items</p>
            <h4 className="text-xl font-bold text-brand-on-surface">{products.length}</h4>
          </div>
        </div>
        <div className="bg-brand-surface p-6 rounded-3xl border border-brand-line flex items-center gap-4">
          <div className="p-3 bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 rounded-xl">
            <ArrowUpRight className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-brand-secondary uppercase tracking-wider mb-1">Low Stock</p>
            <h4 className="text-xl font-bold text-brand-on-surface">{products.filter(p => p.stock < 10).length}</h4>
          </div>
        </div>
        <div className="bg-brand-surface p-6 rounded-3xl border border-brand-line flex items-center gap-4">
          <div className="p-3 bg-purple-50 dark:bg-purple-950/30 text-purple-600 dark:text-purple-400 rounded-xl">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-brand-secondary uppercase tracking-wider mb-1">Categories</p>
            <h4 className="text-xl font-bold text-brand-on-surface">General</h4>
          </div>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex bg-brand-surface p-2 rounded-2xl border border-brand-line items-center gap-2 shadow-sm max-w-md">
        <Search className="w-5 h-5 text-brand-secondary ml-2" />
        <input 
          type="text" 
          placeholder="Search items by name or SKU..." 
          className="flex-1 bg-transparent border-none outline-none p-2 font-medium text-brand-on-surface placeholder:text-brand-secondary/50"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <button className="p-2 hover:bg-brand-sidebar rounded-xl text-brand-secondary">
          <Filter className="w-5 h-5" />
        </button>
      </div>

      {/* Table */}
      <div className="bg-brand-surface rounded-[32px] border border-brand-line overflow-hidden shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-brand-sidebar/50 border-b border-brand-line">
              <th className="px-6 py-4 text-xs font-bold text-brand-secondary uppercase tracking-wider">Product Name</th>
              <th className="px-6 py-4 text-xs font-bold text-brand-secondary uppercase tracking-wider">SKU</th>
              <th className="px-6 py-4 text-xs font-bold text-brand-secondary uppercase tracking-wider">HSN</th>
              <th className="px-6 py-4 text-xs font-bold text-brand-secondary uppercase tracking-wider">Price</th>
              <th className="px-6 py-4 text-xs font-bold text-brand-secondary uppercase tracking-wider">Stock</th>
              <th className="px-6 py-4 text-xs font-bold text-brand-secondary uppercase tracking-wider text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-line">
            {filteredProducts.map((p) => (
              <tr key={p.id} className="group hover:bg-brand-active/30 transition-colors">
                <td className="px-6 py-4">
                  <span className="font-bold text-brand-on-surface block">{p.name}</span>
                </td>
                <td className="px-6 py-4 font-mono text-sm text-brand-secondary">{p.sku}</td>
                <td className="px-6 py-4 text-sm text-brand-secondary">{p.hsn}</td>
                <td className="px-6 py-4 font-bold text-brand-on-surface">₹{p.price.toLocaleString()}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <div className={cn("w-2 h-2 rounded-full", p.stock < 10 ? "bg-brand-error animate-pulse" : "bg-green-500")} />
                    <span className={cn("font-bold", p.stock < 10 ? "text-brand-error" : "text-brand-on-surface")}>{p.stock}</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => { setEditingProduct(p); setFormData(p); setIsModalOpen(true); }}
                      className="p-2 text-brand-secondary hover:text-brand-primary hover:bg-brand-active rounded-xl transition-all"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => handleDelete(p.id!)}
                      className="p-2 text-brand-secondary hover:text-brand-error hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <button className="p-2 text-brand-secondary hover:text-brand-on-surface rounded-xl">
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filteredProducts.length === 0 && (
              <tr>
                <td colSpan={6} className="py-20 text-center text-brand-secondary font-medium italic">
                  No products found. Add your first item or bulk import!
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-brand-surface w-full max-w-lg rounded-[32px] sm:rounded-[40px] shadow-2xl p-6 sm:p-10 border border-brand-line"
            >
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-bold text-brand-on-surface">{editingProduct ? 'Edit Product' : 'Add New Product'}</h2>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-brand-sidebar rounded-full text-brand-secondary transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleSave} className="space-y-6 text-left">
                <div>
                  <label className="block text-sm font-bold text-brand-secondary mb-2 ml-1 uppercase tracking-wider">Product Name</label>
                  <input
                    required
                    type="text"
                    className="w-full px-5 py-4 rounded-2xl font-medium"
                    placeholder="Enter product name"
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-bold text-brand-secondary mb-2 ml-1 uppercase tracking-wider">SKU</label>
                    <input
                      required
                      type="text"
                      className="w-full px-5 py-4 rounded-2xl font-semibold"
                      placeholder="SKU-001"
                      value={formData.sku}
                      onChange={e => setFormData({ ...formData, sku: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-brand-secondary mb-2 ml-1 uppercase tracking-wider">HSN Code</label>
                    <input
                      required
                      type="text"
                      className="w-full px-5 py-4 rounded-2xl font-semibold"
                      placeholder="8481"
                      value={formData.hsn}
                      onChange={e => setFormData({ ...formData, hsn: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-bold text-brand-secondary mb-2 ml-1 uppercase tracking-wider">Price (₹)</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-secondary font-bold">₹</span>
                      <input
                        required
                        type="number"
                        className="w-full pl-10 pr-5 py-4 rounded-2xl font-bold"
                        value={formData.price}
                        onChange={e => setFormData({ ...formData, price: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-brand-secondary mb-2 ml-1 uppercase tracking-wider">Initial Stock</label>
                    <input
                      required
                      type="number"
                      className="w-full px-5 py-4 rounded-2xl font-bold"
                      value={formData.stock}
                      onChange={e => setFormData({ ...formData, stock: Number(e.target.value) })}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-4 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 py-4 bg-brand-sidebar hover:bg-brand-line text-brand-on-surface font-bold rounded-2xl transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-4 bg-brand-primary hover:bg-brand-primary-hover text-white font-bold rounded-2xl shadow-brand transition-all border-none"
                  >
                    {editingProduct ? 'Update Item' : 'Create Item'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
