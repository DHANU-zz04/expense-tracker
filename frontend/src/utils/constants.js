export const CATEGORIES = [
  { name: 'Housing', icon: '🏠', color: '#6c47ff' },
  { name: 'Transportation', icon: '🚗', color: '#ffd166' },
  { name: 'Food & Dining', icon: '🍕', color: '#ff6b6b' },
  { name: 'Healthcare', icon: '🏥', color: '#10d9a5' },
  { name: 'Entertainment', icon: '🎮', color: '#f78764' },
  { name: 'Shopping', icon: '🛍️', color: '#ff9ff3' },
  { name: 'Education', icon: '📚', color: '#54a0ff' },
  { name: 'Travel', icon: '✈️', color: '#5f27cd' },
  { name: 'Utilities', icon: '💡', color: '#00d2d3' },
  { name: 'Insurance', icon: '🛡️', color: '#3b8eff' },
  { name: 'Savings', icon: '💰', color: '#0abde3' },
  { name: 'Personal Care', icon: '💅', color: '#fd79a8' },
  { name: 'Gifts & Donations', icon: '🎁', color: '#e84393' },
  { name: 'Business', icon: '💼', color: '#636e72' },
  { name: 'Other', icon: '📦', color: '#a29bfe' },
];

export const PAYMENT_METHODS = ['Cash', 'Credit Card', 'Debit Card', 'Bank Transfer', 'Digital Wallet', 'Other'];

export const CURRENCIES = [
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
];

export const getCategoryInfo = (name) =>
  CATEGORIES.find(c => c.name === name) || { name, icon: '📦', color: '#a29bfe' };

export const formatCurrency = (amount, currency = 'USD') => {
  const curr = CURRENCIES.find(c => c.code === currency);
  return `${curr?.symbol || '$'}${Number(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export const formatDate = (date, format = 'short') => {
  const d = new Date(date);
  if (format === 'short') return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  if (format === 'long') return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  if (format === 'input') return d.toISOString().split('T')[0];
  return d.toLocaleDateString();
};

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];
