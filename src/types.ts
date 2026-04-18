export interface Product {
  id?: string;
  name: string;
  sku: string;
  hsn: string;
  price: number;
  stock: number;
  updatedAt?: any;
}

export interface Customer {
  id?: string;
  name: string;
  phone: string;
  email?: string;
  gstin?: string;
  totalOutstanding?: number;
  updatedAt?: any;
}

export interface InvoiceItem {
  productId: string;
  name: string;
  sku: string;
  hsn: string;
  price: number;
  quantity: number;
  gstRate: number;
  gstAmount: number;
  total: number;
}

export interface Invoice {
  id?: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  customerEmail?: string;
  dueDate?: string;
  items: InvoiceItem[];
  subtotal: number;
  gst: number;
  total: number;
  amountPaid: number;
  paymentMethod: 'Cash' | 'UPI' | 'Credit';
  status: 'Paid' | 'Partial' | 'Unpaid';
  remainingBalance: number;
  createdAt: any;
}

export interface Payment {
  id?: string;
  invoiceId: string;
  customerId: string;
  amount: number;
  paymentMethod: string;
  date: any;
}

export interface BusinessProfile {
  name: string;
  gstin: string;
  address: string;
  currency: string;
  updatedAt: any;
}
