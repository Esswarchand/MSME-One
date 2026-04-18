import * as functions from 'firebase-functions/v1';
import * as admin from 'firebase-admin';
import * as nodemailer from 'nodemailer';

admin.initializeApp();

const db = admin.firestore();

// SMTP configuration - In a real app, these should be set via environment variables
// firebase functions:config:set mailer.user="YOUR_EMAIL" mailer.pass="YOUR_PASSWORD"
const mailTransport = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.MAILER_EMAIL || functions.config().mailer?.user,
    pass: process.env.MAILER_PASSWORD || functions.config().mailer?.pass,
  },
});

/**
 * 1. Notify Customer on New Invoice
 */
export const onInvoiceCreated = functions.firestore
  .document('users/{userId}/invoices/{invoiceId}')
  .onCreate(async (snap, context) => {
    const invoice = snap.data();
    if (invoice.status === 'Paid') return;

    const { userId } = context.params;
    const userDoc = await db.collection('users').doc(userId).get();
    const business = userDoc.data();

    // In a real app, we'd fetch the customer document to get their email
    // For this MVP, we assume customerEmail is stored on the invoice
    const customerEmail = invoice.customerEmail || 'customer@example.com'; 

    const mailOptions = {
      from: `"MSME One Notifications" <${process.env.MAILER_EMAIL || functions.config().mailer?.user}>`,
      to: customerEmail,
      subject: `New Invoice from ${business?.name || 'MSME One'}`,
      text: `Hello ${invoice.customerName}, a new invoice (${invoice.invoiceNumber}) for ₹${invoice.total} has been issued. Current balance: ₹${invoice.remainingBalance}.`,
      html: `
        <h3>New Invoice from ${business?.name}</h3>
        <p>Hello ${invoice.customerName},</p>
        <p>A new invoice <strong>${invoice.invoiceNumber}</strong> has been created.</p>
        <ul>
          <li><strong>Total Amount:</strong> ₹${invoice.total}</li>
          <li><strong>Balance Due:</strong> ₹${invoice.remainingBalance}</li>
          <li><strong>Due Date:</strong> ${invoice.dueDate || 'N/A'}</li>
        </ul>
        <p>Please make the payment at your earliest convenience.</p>
        <p>Regards,<br>${business?.name}</p>
      `,
    };

    try {
      await mailTransport.sendMail(mailOptions);
      console.log('Email sent to customer:', customerEmail);
    } catch (error) {
      console.error('Error sending email:', error);
    }
  });

/**
 * 2. Notify Owner on Low Stock
 */
export const onStockChanged = functions.firestore
  .document('users/{userId}/products/{productId}')
  .onUpdate(async (change, context) => {
    const newData = change.after.data();
    const oldData = change.before.data();

    const lowStockThreshold = 10; // This could be configurable per product

    if (newData.stock < lowStockThreshold && oldData.stock >= lowStockThreshold) {
      const { userId } = context.params;
      const userDoc = await db.collection('users').doc(userId).get();
      const user = userDoc.data();
      const userEmail = user?.email;

      if (!userEmail) return;

      const mailOptions = {
        from: '"MSME One Alerts" <noreply@msmeone.ai>',
        to: userEmail,
        subject: `Low Stock Alert: ${newData.name}`,
        text: `The stock for ${newData.name} (SKU: ${newData.sku}) has fallen below the threshold. Current stock: ${newData.stock}.`,
        html: `
          <h3 style="color: #BA1A1A;">Low Stock Alert</h3>
          <p>The following product is running low on stock:</p>
          <ul>
            <li><strong>Product:</strong> ${newData.name}</li>
            <li><strong>SKU:</strong> ${newData.sku}</li>
            <li><strong>Current Stock:</strong> ${newData.stock}</li>
          </ul>
          <p><a href="${process.env.APP_URL}/inventory">View Inventory</a></p>
        `,
      };

      try {
        await mailTransport.sendMail(mailOptions);
        console.log('Low stock alert sent to owner:', userEmail);
      } catch (error) {
        console.error('Error sending low stock alert:', error);
      }
    }
  });

/**
 * 3. Outstanding Balance Reminders (Daily Check)
 */
export const dailyPaymentReminders = functions.pubsub
  .schedule('0 9 * * *') // Every day at 9 AM
  .onRun(async (context) => {
    const now = admin.firestore.Timestamp.now();
    const threeDaysFromNow = new admin.firestore.Timestamp(now.seconds + 3 * 24 * 60 * 60, 0);

    // This query would be complex because invoices are in subcollections
    // In production, we'd use a top-level "allInvoices" collection or iterate users
    const usersSnap = await db.collection('users').get();

    for (const userDoc of usersSnap.docs) {
      const invoicesSnap = await db.collection('users').doc(userDoc.id).collection('invoices')
        .where('remainingBalance', '>', 0)
        .where('status', 'in', ['Unpaid', 'Partial'])
        .get();

      for (const invDoc of invoicesSnap.docs) {
        const inv = invDoc.data();
        // Simple logic for reminder
        const mailOptions = {
          to: inv.customerEmail || 'customer@example.com',
          subject: `Payment Reminder: ${inv.invoiceNumber}`,
          text: `Dear ${inv.customerName}, this is a reminder regarding your outstanding balance of ₹${inv.remainingBalance} for invoice ${inv.invoiceNumber}.`,
        };
        await mailTransport.sendMail(mailOptions).catch(console.error);
      }
    }
  });
