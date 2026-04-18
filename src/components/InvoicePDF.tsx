import React from 'react';
import { Page, Text, View, Document, StyleSheet, Font } from '@react-pdf/renderer';
import { Invoice, BusinessProfile, Customer } from '../types';
import { format } from 'date-fns';

// Register standard fonts
Font.register({
  family: 'Inter',
  fonts: [
    { src: 'https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfMZhrib2Bg-4.ttf', fontWeight: 400 },
    { src: 'https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuGKYfMZhrib2Bg-4.ttf', fontWeight: 700 },
    { src: 'https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuFuYfMZhrib2Bg-4.ttf', fontWeight: 800 },
  ],
});

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: 'Inter',
    backgroundColor: '#FFFFFF',
    color: '#1A1C1E',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 40,
    borderBottom: 1,
    borderBottomColor: '#DEE2E6',
    paddingBottom: 20,
  },
  brand: {
    fontSize: 24,
    fontWeight: 800,
    color: '#005AC1',
    letterSpacing: -0.5,
  },
  invoiceInfo: {
    textAlign: 'right',
  },
  invoiceTitle: {
    fontSize: 20,
    fontWeight: 800,
    marginBottom: 4,
  },
  invoiceMeta: {
    fontSize: 10,
    color: '#535F70',
    marginBottom: 2,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: 700,
    color: '#535F70',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 10,
  },
  grid: {
    flexDirection: 'row',
    gap: 40,
  },
  col: {
    flex: 1,
  },
  address: {
    fontSize: 12,
    lineHeight: 1.5,
  },
  table: {
    marginTop: 20,
  },
  tableHeader: {
    flexDirection: 'row',
    borderBottom: 1,
    borderBottomColor: '#DEE2E6',
    paddingBottom: 8,
    marginBottom: 8,
  },
  tableRow: {
    flexDirection: 'row',
    paddingBottom: 8,
    marginBottom: 8,
    borderBottom: 1,
    borderBottomColor: '#F1F3F4',
  },
  col1: { flex: 3 },
  col2: { flex: 1, textAlign: 'right' },
  col3: { flex: 1, textAlign: 'right' },
  col4: { flex: 1, textAlign: 'right' },
  col5: { flex: 1, textAlign: 'right' },
  th: {
    fontSize: 10,
    fontWeight: 700,
    color: '#535F70',
    textTransform: 'uppercase',
  },
  td: {
    fontSize: 11,
  },
  totals: {
    marginTop: 20,
    alignItems: 'flex-end',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    width: 200,
    marginBottom: 6,
  },
  totalLabel: {
    fontSize: 11,
    color: '#535F70',
    flex: 1,
    textAlign: 'right',
    marginRight: 20,
  },
  totalValue: {
    fontSize: 11,
    fontWeight: 700,
    width: 80,
    textAlign: 'right',
  },
  grandTotal: {
    borderTop: 2,
    borderTopColor: '#005AC1',
    paddingTop: 8,
    marginTop: 8,
  },
  grandTotalLabel: {
    fontSize: 14,
    fontWeight: 800,
    color: '#1A1C1E',
  },
  grandTotalValue: {
    fontSize: 16,
    fontWeight: 800,
    color: '#005AC1',
  },
  footer: {
    position: 'absolute',
    bottom: 40,
    left: 40,
    right: 40,
    borderTop: 1,
    borderTopColor: '#DEE2E6',
    paddingTop: 20,
    textAlign: 'center',
  },
  footerText: {
    fontSize: 10,
    color: '#535F70',
  },
  statusBadge: {
    padding: '4 12',
    borderRadius: 100,
    fontSize: 10,
    fontWeight: 700,
    textAlign: 'center',
    marginTop: 10,
  },
});

interface Props {
  invoice: Invoice;
  business: BusinessProfile;
}

export const InvoicePDF: React.FC<Props> = ({ invoice, business }) => {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>MSME One</Text>
            <Text style={[styles.invoiceMeta, { marginTop: 4 }]}>{business.name}</Text>
          </View>
          <View style={styles.invoiceInfo}>
            <Text style={styles.invoiceTitle}>INVOICE</Text>
            <Text style={styles.invoiceMeta}>No: {invoice.invoiceNumber}</Text>
            <Text style={styles.invoiceMeta}>Date: {invoice.createdAt?.toDate ? format(invoice.createdAt.toDate(), 'dd MMM yyyy') : format(new Date(), 'dd MMM yyyy')}</Text>
          </View>
        </View>

        {/* Addresses */}
        <View style={[styles.section, styles.grid]}>
          <View style={styles.col}>
            <Text style={styles.sectionTitle}>From</Text>
            <Text style={[styles.address, { fontWeight: 700 }]}>{business.name}</Text>
            <Text style={styles.address}>{business.address}</Text>
            <Text style={[styles.address, { marginTop: 4 }]}>GSTIN: {business.gstin}</Text>
          </View>
          <View style={styles.col}>
            <Text style={styles.sectionTitle}>Bill To</Text>
            <Text style={[styles.address, { fontWeight: 700 }]}>{invoice.customerName}</Text>
            {/* Assume billing address might be added later, for now just name */}
            <Text style={styles.address}>Customer ID: {invoice.customerId}</Text>
          </View>
        </View>

        {/* Table */}
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.th, styles.col1]}>Item Description</Text>
            <Text style={[styles.th, styles.col2]}>Price</Text>
            <Text style={[styles.th, styles.col3]}>Qty</Text>
            <Text style={[styles.th, styles.col4]}>GST %</Text>
            <Text style={[styles.th, styles.col5]}>Amount</Text>
          </View>
          {invoice.items.map((item, index) => (
            <View key={index} style={styles.tableRow}>
              <Text style={[styles.td, styles.col1]}>{item.name}</Text>
              <Text style={[styles.td, styles.col2]}>₹{item.price.toLocaleString()}</Text>
              <Text style={[styles.td, styles.col3]}>{item.quantity}</Text>
              <Text style={[styles.td, styles.col4]}>{item.gstRate}%</Text>
              <Text style={[styles.td, styles.col5]}>₹{(item.price * item.quantity).toLocaleString()}</Text>
            </View>
          ))}
        </View>

        {/* Totals */}
        <View style={styles.totals}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Subtotal</Text>
            <Text style={styles.totalValue}>₹{invoice.subtotal.toLocaleString()}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>GST</Text>
            <Text style={styles.totalValue}>₹{invoice.gst.toLocaleString()}</Text>
          </View>
          <View style={[styles.totalRow, styles.grandTotal]}>
            <Text style={[styles.totalLabel, styles.grandTotalLabel]}>Grand Total</Text>
            <Text style={[styles.totalValue, styles.grandTotalValue]}>₹{invoice.total.toLocaleString()}</Text>
          </View>
          <View style={[styles.totalRow, { marginTop: 10 }]}>
            <Text style={styles.totalLabel}>Amount Paid</Text>
            <Text style={[styles.totalValue, { color: '#005AC1' }]}>₹{invoice.amountPaid.toLocaleString()}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Balance Due</Text>
            <Text style={[styles.totalValue, { color: invoice.remainingBalance > 0 ? '#BA1A1A' : '#1C4532' }]}>
              ₹{invoice.remainingBalance.toLocaleString()}
            </Text>
          </View>
        </View>

        {/* Status */}
        <View style={{ marginTop: 20, alignItems: 'center' }}>
          <View style={[
            styles.statusBadge,
            { 
              backgroundColor: invoice.status === 'Paid' ? '#C6F6D5' : invoice.status === 'Partial' ? '#FFF1CB' : '#FFDADA',
              color: invoice.status === 'Paid' ? '#1C4532' : invoice.status === 'Partial' ? '#664D03' : '#BA1A1A'
            }
          ]}>
            <Text>{invoice.status.toUpperCase()}</Text>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Thank you for your business!</Text>
          <Text style={[styles.footerText, { marginTop: 4 }]}>
            This is a computer-generated invoice. No signature required.
          </Text>
        </View>
      </Page>
    </Document>
  );
};
