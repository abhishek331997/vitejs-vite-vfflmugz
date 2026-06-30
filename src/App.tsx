import React, { useState, useEffect, useRef } from 'react';
import { 
  Coffee, Utensils, Clipboard, BarChart3, Settings, ShieldAlert,
  Printer, Trash2, Plus, Minus, Bell, Clock, CheckCircle2,
  AlertTriangle, DollarSign, Smartphone, Monitor, Search, Lock, LogOut, Edit3, PlusCircle, X, Check
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { 
  getFirestore, doc, setDoc, deleteDoc, collection, onSnapshot, updateDoc 
} from 'firebase/firestore';
import { getAuth, signInAnonymously } from 'firebase/auth';

// --- DATABASE SYNC CONFIGURATION ---
let db: any = null;
let auth: any = null;
const appId = 'dhulikhel-beans-brew';

// OPTIONAL: Insert your Firebase credentials here to enable Multi-Device Cloud Sync
const firebaseConfig = null; 

try {
  if (firebaseConfig) {
    const app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  }
} catch (error) {
  console.error("Firebase startup error:", error);
}

// --- STRICT DATA MODEL INTERFACES (TypeScript Compliant) ---
interface MenuItem {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  options?: string[];
  optionPrices?: Record<string, number>;
}

interface OrderItem {
  id: string;
  name: string;
  qty: number;
  option: string;
  total: number;
}

interface Order {
  docId?: string;
  orderId: string;
  tableNo: number;
  customerPhone: string;
  items: OrderItem[];
  subtotal: number;
  loyaltyDiscount: number;
  tax: number;
  total: number;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  timestamp: number;
  timer?: number;
}

interface SalesLog {
  invoiceNo: string;
  tableNo: number;
  total: number;
  paymentMethod: string;
  timestamp: number;
}

// --- DYNAMIC SEED MENU WITH ALL CATEGORIES ---
const INITIAL_MENU: MenuItem[] = [
  // HOT COFFEE
  { id: 'hc-espresso', name: 'Espresso', category: '☕ HOT COFFEE', price: 120, stock: 150 },
  { id: 'hc-americano', name: 'Americano', category: '☕ HOT COFFEE', price: 140, stock: 150 },
  { id: 'hc-cappuccino', name: 'Cappuccino', category: '☕ HOT COFFEE', price: 180, stock: 150 },
  { id: 'hc-latte', name: 'Cafe Latte', category: '☕ HOT COFFEE', price: 180, stock: 150 },
  { id: 'hc-mocha', name: 'Mocha', category: '☕ HOT COFFEE', price: 210, stock: 100 },
  { id: 'hc-hotchoc', name: 'Hot Chocolate', category: '☕ HOT COFFEE', price: 220, stock: 80 },
  { id: 'hc-black', name: 'Black Coffee', category: '☕ HOT COFFEE', price: 100, stock: 200 },
  { id: 'hc-iced', name: 'Iced Coffee', category: '☕ HOT COFFEE', price: 190, stock: 120 },
  { id: 'hc-icedamer', name: 'Iced Americano', category: '☕ HOT COFFEE', price: 160, stock: 120 },

  // TEA
  { id: 'tea-normal', name: 'Normal Tea', category: '🍵 TEA', price: 40, stock: 300 },
  { id: 'tea-milk', name: 'Milk Tea', category: '🍵 TEA', price: 60, stock: 250 },
  { id: 'tea-masala', name: 'Masala Tea', category: '🍵 TEA', price: 90, stock: 200 },
  { id: 'tea-matka', name: 'Matka Tea', category: '🍵 TEA', price: 110, stock: 100 },
  { id: 'tea-special', name: 'Special Dhulikhel Tea', category: '🍵 TEA', price: 130, stock: 150 },

  // SUMMER REFRESHERS
  { id: 'sr-lemonmint', name: 'Lemon Mint Cooler', category: '🧊 SUMMER REFRESHERS', price: 180, stock: 90 },
  { id: 'sr-limesoda', name: 'Fresh Lime Soda', category: '🧊 SUMMER REFRESHERS', price: 130, stock: 100 },
  { id: 'sr-mojito', name: 'Virgin Mojito', category: '🧊 SUMMER REFRESHERS', price: 220, stock: 80 },
  { id: 'sr-lemontea', name: 'Iced Lemon Tea', category: '🧊 SUMMER REFRESHERS', price: 160, stock: 100 },
  { id: 'sr-coldcoffee', name: 'Cold Coffee', category: '🧊 SUMMER REFRESHERS', price: 190, stock: 120 },

  // COLD DRINKS
  { id: 'cd-coke', name: 'Coke', category: '🥤 COLD DRINKS', price: 80, stock: 200 },
  { id: 'cd-sprite', name: 'Sprite', category: '🥤 COLD DRINKS', price: 80, stock: 150 },
  { id: 'cd-fanta', name: 'Fanta', category: '🥤 COLD DRINKS', price: 80, stock: 150 },
  { id: 'cd-water', name: 'Mineral Water', category: '🥤 COLD DRINKS', price: 40, stock: 400 },

  // MOMO
  { 
    id: 'momo-chic', 
    name: 'Chicken Momo', 
    category: '🥟 MOMO', 
    price: 180, 
    stock: 80,
    options: ['Steam', 'Fried', 'Chilli'],
    optionPrices: { 'Steam': 0, 'Fried': 30, 'Chilli': 50 }
  },
  { 
    id: 'momo-veg', 
    name: 'Veg Momo', 
    category: '🥟 MOMO', 
    price: 140, 
    stock: 60,
    options: ['Steam', 'Fried', 'Chilli'],
    optionPrices: { 'Steam': 0, 'Fried': 20, 'Chilli': 40 }
  },

  // FAST FOOD
  { id: 'ff-vegchow', name: 'Veg Chowmein', category: '🍜 FAST FOOD', price: 130, stock: 100 },
  { id: 'ff-chicchow', name: 'Chicken Chowmein', category: '🍜 FAST FOOD', price: 180, stock: 80 },
  { id: 'ff-vegfr', name: 'Veg Fried Rice', category: '🍜 FAST FOOD', price: 140, stock: 100 },
  { id: 'ff-chicfr', name: 'Chicken Fried Rice', category: '🍜 FAST FOOD', price: 190, stock: 80 },
  { id: 'ff-fries', name: 'French Fries', category: '🍜 FAST FOOD', price: 120, stock: 150 },

  // CHICKEN ITEMS
  { id: 'ch-curry', name: 'Chicken Curry', category: '🍗 CHICKEN ITEMS', price: 250, stock: 50 },
  { id: 'ch-khana', name: 'Chicken Khana Set', category: '🍗 CHICKEN ITEMS', price: 320, stock: 60 },

  // SEKUWA & BBQ
  { 
    id: 'seq-chic', 
    name: 'Chicken Sekuwa', 
    category: '🥩 SEKUWA & BBQ', 
    price: 320, 
    stock: 50,
    options: ['250g', '500g', '1kg'],
    optionPrices: { '250g': 0, '500g': 280, '1kg': 850 }
  },
  { 
    id: 'seq-mutton', 
    name: 'Mutton Sekuwa', 
    category: '🥩 SEKUWA & BBQ', 
    price: 450, 
    stock: 30,
    options: ['250g', '500g', '1kg'],
    optionPrices: { '250g': 0, '500g': 400, '1kg': 1250 }
  },

  // PIZZA
  { id: 'pz-cheese', name: 'Cheese Pizza', category: '🍕 PIZZA', price: 280, stock: 40 },
  { id: 'pz-chic', name: 'Chicken Pizza', category: '🍕 PIZZA', price: 360, stock: 35 },

  // DESSERT
  { id: 'ds-cake', name: 'Cake Slice', category: '🍰 DESSERT', price: 150, stock: 30 },
  { id: 'ds-brownie', name: 'Brownie', category: '🍰 DESSERT', price: 160, stock: 25 },

  // BEER
  { id: 'br-pilsner', name: 'Pilsner', category: '🍺 BEER', price: 350, stock: 100 },
  { id: 'br-craft', name: 'Craft Beer', category: '🍺 BEER', price: 450, stock: 80 }
];

interface CartItem extends MenuItem {
  quantity: number;
}

export default function App() {
  const [viewMode, setViewMode] = useState<'customer' | 'staff'>('customer'); 
  const [staffTab, setStaffTab] = useState<string>('pos'); 
  const [customerTab, setCustomerTab] = useState<'menu' | 'status'>('menu'); 
  const [syncStatus, setSyncStatus] = useState<string>('offline');
  const [isStaffAuthenticated, setIsStaffAuthenticated] = useState<boolean>(() => sessionStorage.getItem('bb_auth') === 'true');
  const [securityOpen, setSecurityOpen] = useState<boolean>(false);
  const [passcodeAttempt, setPasscodeAttempt] = useState<string>('');
  const [systemPasscode, setSystemPasscode] = useState<string>('1234');
  const [authError, setAuthError] = useState<string>('');

  const [menuItems, setMenuItems] = useState<MenuItem[]>(INITIAL_MENU);
  const [orders, setOrders] = useState<Order[]>([]);
  const [salesLogs, setSalesLogs] = useState<SalesLog[]>([]);
  const [loyaltyLedger, setLoyaltyLedger] = useState<Record<string, number>>({});
  const [toast, setToast] = useState<{ msg: string; status: string } | null>(null);

  // Customer options
  const [tableNo, setTableNo] = useState<number>(1);
  const [searchFilter, setSearchFilter] = useState<string>('');
  const [activeCategory, setActiveCategory] = useState<string>('☕ HOT COFFEE');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [momoSpecs, setMomoSpecs] = useState<Record<string, string>>({});
  const [sekuwaSpecs, setSekuwaSpecs] = useState<Record<string, string>>({});
  const [phoneInput, setPhoneInput] = useState<string>('');
  const [userPoints, setUserPoints] = useState<number>(0);
  const [usePointsDiscount, setUsePointsDiscount] = useState<boolean>(false);
  const [paymentGateway, setPaymentGateway] = useState<string>('Cash');

  // Staff options
  const [editItem, setEditItem] = useState<MenuItem | null>(null);
  const [posSearch, setPosSearch] = useState<string>('');
  const [posCart, setPosCart] = useState<(MenuItem & { qty: number })[]>([]);
  const [posTable, setPosTable] = useState<number>(1);
  const [checkoutTarget, setCheckoutTarget] = useState<Order | null>(null);
  const [posDiscount, setPosDiscount] = useState<number>(0);
  const [receiptPrintData, setReceiptPrintData] = useState<Order | null>(null);
  const [newItem, setNewItem] = useState({ name: '', category: '☕ HOT COFFEE', price: '', stock: '100' });

  const showToast = (msg: string, status: string = 'info') => {
    setToast({ msg, status });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    if (!db) {
      const savedMenu = localStorage.getItem('dbb_menu');
      const savedOrders = localStorage.getItem('dbb_orders');
      const savedSales = localStorage.getItem('dbb_sales');
      const savedLoyalty = localStorage.getItem('dbb_loyalty');
      const savedCode = localStorage.getItem('dbb_passcode');

      if (savedMenu) setMenuItems(JSON.parse(savedMenu));
      if (savedOrders) setOrders(JSON.parse(savedOrders));
      if (savedSales) setSalesLogs(JSON.parse(savedSales));
      if (savedLoyalty) setLoyaltyLedger(JSON.parse(savedLoyalty));
      if (savedCode) setSystemPasscode(savedCode);
      setSyncStatus('local');
      return;
    }

    signInAnonymously(auth).then(() => {
      setSyncStatus('cloud');
      onSnapshot(collection(db, 'artifacts', appId, 'public', 'data', 'inventory'), (snap) => {
        const list: MenuItem[] = [];
        snap.forEach(docSnap => list.push({ id: docSnap.id, ...docSnap.data() } as MenuItem));
        if (list.length > 0) setMenuItems(list);
      });
      onSnapshot(collection(db, 'artifacts', appId, 'public', 'data', 'orders'), (snap) => {
        const list: Order[] = [];
        snap.forEach(docSnap => list.push({ docId: docSnap.id, ...docSnap.data() } as Order));
        list.sort((a, b) => b.timestamp - a.timestamp);
        setOrders(list);
      });
      onSnapshot(collection(db, 'artifacts', appId, 'public', 'data', 'sales'), (snap) => {
        const list: SalesLog[] = [];
        snap.forEach(docSnap => list.push(docSnap.data() as SalesLog));
        list.sort((a, b) => b.timestamp - a.timestamp);
        setSalesLogs(list);
      });
    });
  }, []);

  const saveLocalState = (key: string, payload: any) => {
    if (!db) localStorage.setItem(`dbb_${key}`, JSON.stringify(payload));
  };

  const verifyPasscode = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcodeAttempt === systemPasscode) {
      setIsStaffAuthenticated(true);
      sessionStorage.setItem('bb_auth', 'true');
      setSecurityOpen(false);
      setViewMode('staff');
      showToast('Welcome Back Manager!', 'success');
    } else {
      setAuthError('Invalid Pin Combination.');
    }
  };

  const submitCustomerOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;

    const itemsDelta = cart.map(item => {
      let variant = 'Standard';
      let addedCost = 0;
      if (item.category === '🥟 MOMO' && momoSpecs[item.id]) {
        variant = momoSpecs[item.id];
        addedCost = item.optionPrices?.[variant] || 0;
      } else if (item.category === '🥩 SEKUWA & BBQ' && sekuwaSpecs[item.id]) {
        variant = sekuwaSpecs[item.id];
        addedCost = item.optionPrices?.[variant] || 0;
      }
      return { id: item.id, name: item.name, qty: item.quantity, option: variant, total: (item.price + addedCost) * item.quantity };
    });

    const netSubtotal = itemsDelta.reduce((sum, i) => sum + i.total, 0);
    const transactionId = `ORD-${Date.now().toString().slice(-5)}`;
    const preparedOrder: Order = {
      orderId: transactionId, tableNo, customerPhone: phoneInput || 'Walk-in',
      items: itemsDelta, subtotal: netSubtotal, loyaltyDiscount: 0,
      tax: Math.round(netSubtotal * 0.13), total: Math.round(netSubtotal * 1.13),
      status: 'Pending', paymentMethod: paymentGateway, paymentStatus: 'Pending', timestamp: Date.now()
    };

    if (db) {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'orders', transactionId), preparedOrder);
    } else {
      const revisedOrders = [preparedOrder, ...orders];
      setOrders(revisedOrders);
      saveLocalState('orders', revisedOrders);
    }
    setCart([]);
    showToast('Sent to Kitchen Queue!', 'success');
    setCustomerTab('status');
  };

  const modifyOrderStatus = async (docId: string, nextState: string) => {
    if (db) {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'orders', docId), { status: nextState });
    } else {
      const changed = orders.map(o => o.orderId === docId ? { ...o, status: nextState } : o);
      setOrders(changed);
      saveLocalState('orders', changed);
    }
    showToast(`Order status updated to: ${nextState}`);
  };

  const finalizeBillCheckout = async (order: Order) => {
    const billInvoiceId = `DBB-${Date.now().toString().slice(-4)}`;
    const finalBill = { ...order, invoiceNo: billInvoiceId, status: 'Completed', paymentStatus: 'Paid', total: Math.max(0, order.total - posDiscount) };

    if (db) {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'orders', order.docId || order.orderId), finalBill);
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'sales', billInvoiceId), { invoiceNo: billInvoiceId, tableNo: order.tableNo, total: finalBill.total, paymentMethod: order.paymentMethod, timestamp: Date.now() });
    } else {
      const clearOrders = orders.map(o => o.orderId === order.orderId ? finalBill : o);
      setOrders(clearOrders);
      saveLocalState('orders', clearOrders);
      const archivedSales: SalesLog[] = [{ invoiceNo: billInvoiceId, tableNo: order.tableNo, total: finalBill.total, paymentMethod: order.paymentMethod, timestamp: Date.now() }, ...salesLogs];
      setSalesLogs(archivedSales);
      saveLocalState('sales', archivedSales);
    }
    setReceiptPrintData(finalBill);
    setCheckoutTarget(null);
    showToast('Order Paid & Closed!', 'success');
  };

  return (
    <div className="min-h-screen bg-[#0d1527] text-slate-100 flex flex-col font-sans">
      
      {/* TOAST PANEL */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#1e293b] border border-amber-500/30 text-amber-400 px-4 py-2.5 rounded-xl text-xs font-bold shadow-2xl flex items-center gap-2">
          <Bell className="w-4 h-4 text-amber-400 animate-bounce" />
          {toast.msg}
        </div>
      )}

      {/* HEADER BANNER */}
      <header className="bg-[#090d16] border-b border-slate-800/80 px-5 py-4 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-amber-500 text-slate-950 rounded-xl shadow-lg shadow-amber-500/20">
            <Coffee className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h1 className="text-base font-black text-white tracking-tight">Dhulikhel Beans & Brew</h1>
            <p className="text-[10px] text-slate-500">PAN: 17799203338 | VAT: 910087000</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          {isStaffAuthenticated ? (
            <button 
              onClick={() => setViewMode(viewMode === 'customer' ? 'staff' : 'customer')} 
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-4 py-1.5 rounded-xl text-xs font-black shadow-md flex items-center gap-1.5 transition"
            >
              {viewMode === 'staff' ? <Smartphone className="w-3.5 h-3.5" /> : <Monitor className="w-3.5 h-3.5" />}
              {viewMode === 'staff' ? 'Customer App' : 'Manager POS'}
            </button>
          ) : (
            <button 
              onClick={() => setSecurityOpen(true)} 
              className="bg-slate-900 border border-slate-800 text-slate-400 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition hover:text-white"
            >
              <Lock className="w-3.5 h-3.5 text-amber-500" /> Staff Gateway
            </button>
          )}
        </div>
      </header>

      {/* SECURITY GATEWAY PIN */}
      {securityOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={verifyPasscode} className="bg-[#111827] border border-slate-800 p-6 rounded-2xl text-center space-y-4 max-w-sm w-full shadow-2xl">
            <Lock className="w-8 h-8 mx-auto text-amber-500" />
            <h3 className="text-sm font-extrabold text-white uppercase tracking-wider">Manager Authentication</h3>
            <p className="text-xs text-slate-400">Enter pin to access secure panel (Default: 1234)</p>
            <input 
              type="password" 
              placeholder="••••" 
              value={passcodeAttempt} 
              onChange={(e) => setPasscodeAttempt(e.target.value)} 
              className="bg-[#0b0f19] border border-slate-800 text-center py-2.5 text-white font-bold tracking-widest rounded-xl focus:outline-none w-40 text-lg" 
              autoFocus 
            />
            {authError && <p className="text-xs text-rose-400 font-bold">{authError}</p>}
            <div className="flex gap-2 text-xs font-bold pt-2">
              <button type="button" onClick={() => setSecurityOpen(false)} className="w-full bg-slate-800 hover:bg-slate-700 py-2.5 rounded-xl text-slate-300">Close</button>
              <button type="submit" className="w-full bg-amber-500 hover:bg-amber-400 py-2.5 rounded-xl text-slate-950 font-black">Verify</button>
            </div>
          </form>
        </div>
      )}

      {/* ==============================================
          PORTAL A: CUSTOMER MENU BOARD & SELF ORDERING
          ============================================== */}
      {viewMode === 'customer' ? (
        <main className="flex-1 max-w-7xl w-full mx-auto p-4 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            
            {/* Table setup indicator */}
            <div className="bg-[#090d16] p-4 rounded-xl border border-slate-800/60 flex justify-between items-center text-xs shadow-md">
              <span className="text-slate-400 font-black uppercase tracking-wider">Table QR Order Panel</span>
              <div className="flex items-center gap-2 bg-[#111827] border border-slate-800 px-3 py-1 rounded-xl">
                <span className="text-slate-400">Select Table:</span>
                <select 
                  value={tableNo} 
                  onChange={(e) => setTableNo(parseInt(e.target.value))} 
                  className="bg-transparent border-none text-amber-400 font-black text-xs focus:outline-none cursor-pointer"
                >
                  {[...Array(10)].map((_, i) => <option key={i+1} value={i+1} className="bg-[#0d1527] text-white">Table {i+1}</option>)}
                </select>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex gap-6 text-xs font-black uppercase tracking-widest border-b border-slate-800">
              <button 
                onClick={() => setCustomerTab('menu')} 
                className={`pb-3 ${customerTab === 'menu' ? 'border-b-2 border-amber-500 text-amber-400' : 'text-slate-400 hover:text-white'}`}
              >
                Menu Options
              </button>
              <button 
                onClick={() => setCustomerTab('status')} 
                className={`pb-3 ${customerTab === 'status' ? 'border-b-2 border-amber-500 text-amber-400' : 'text-slate-400 hover:text-white'}`}
              >
                Track Your Orders
              </button>
            </div>

            {/* MAIN CATALOG VIEW */}
            {customerTab === 'menu' && (
              <div className="space-y-4">
                
                {/* Search Menu Input */}
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-3.5 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Search delicious item options..."
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    className="w-full bg-[#090d16] border border-slate-800/80 py-3 pl-9 pr-4 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 text-white"
                  />
                </div>

                {/* Categories Slider Horizontal Bar */}
                <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                  {Array.from(new Set(menuItems.map(i => i.category))).map(cat => (
                    <button 
                      key={cat} 
                      onClick={() => setActiveCategory(cat)} 
                      className={`px-4 py-2 rounded-xl text-[10px] uppercase font-black shrink-0 border transition-all ${
                        activeCategory === cat 
                          ? 'bg-amber-500 border-amber-500 text-slate-950 shadow-md' 
                          : 'bg-[#090d16] text-slate-400 border-slate-800 hover:text-white hover:bg-[#111827]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Items Grid Layout Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {menuItems.filter(i => i.category === activeCategory && i.name.toLowerCase().includes(searchFilter.toLowerCase())).map(item => (
                    <div key={item.id} className="bg-[#090d16] p-4 rounded-xl border border-slate-800/80 flex flex-col justify-between h-44 shadow-lg hover:border-slate-700/60 transition duration-200">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-extrabold text-white text-sm">{item.name}</h4>
                          <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold mt-1 inline-block">{item.category}</span>
                        </div>
                        <span className="text-amber-400 font-extrabold text-sm">रू. {item.price}</span>
                      </div>

                      {/* Display customizable unit options if they exist */}
                      {item.options && (
                        <div className="bg-[#111827] p-2 rounded-lg border border-slate-800 text-[10px] space-y-1 mt-1">
                          <span className="text-slate-500 block font-bold">Preparation Options:</span>
                          <div className="flex gap-1">
                            {item.options.map(opt => {
                              const isMomo = item.category === '🥟 MOMO';
                              const current = isMomo ? momoSpecs[item.id] || 'Steam' : sekuwaSpecs[item.id] || '250g';
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => {
                                    if (isMomo) setMomoSpecs({ ...momoSpecs, [item.id]: opt });
                                    else setSekuwaSpecs({ ...sekuwaSpecs, [item.id]: opt });
                                  }}
                                  className={`px-2 py-0.5 rounded border font-bold text-[9px] transition ${
                                    current === opt 
                                      ? 'bg-amber-500/10 border-amber-500 text-amber-400' 
                                      : 'bg-[#090d16] border-slate-800 text-slate-400'
                                  }`}
                                >
                                  {opt} (+{item.optionPrices?.[opt] || 0})
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between border-t border-slate-800/60 pt-3">
                        <span className="text-[10px] text-emerald-500 font-bold">In-Stock</span>
                        <button 
                          onClick={() => { 
                            const match = cart.find(c => c.id === item.id); 
                            if (match) {
                              setCart(cart.map(c => c.id === item.id ? {...c, quantity: c.quantity + 1} : c));
                            } else {
                              setCart([...cart, {...item, quantity: 1}]);
                            } 
                            showToast(`${item.name} added to cart`); 
                          }} 
                          className="bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-black uppercase py-2 px-4 rounded-xl shadow-md transition duration-150"
                        >
                          + Add to Order
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ORDER LISTING TRACKERS */}
            {customerTab === 'status' && (
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Active Slips on Table {tableNo}</h3>
                {orders.filter(o => o.tableNo === tableNo && o.status !== 'Completed').length === 0 ? (
                  <p className="text-xs text-slate-500 py-8 text-center bg-[#090d16] rounded-xl border border-slate-800/60">No active orders placed for Table {tableNo} right now.</p>
                ) : (
                  orders.filter(o => o.tableNo === tableNo && o.status !== 'Completed').map((ord, idx) => (
                    <div key={idx} className="bg-[#090d16] p-5 rounded-xl border border-slate-800/60 space-y-3 shadow-lg">
                      <div className="flex justify-between items-center border-b border-slate-800/80 pb-3">
                        <span className="font-mono text-amber-400 font-black text-xs">Token: #{ord.orderId}</span>
                        <span className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2.5 py-1 rounded-full font-black uppercase text-[10px] tracking-wide animate-pulse">
                          {ord.status}
                        </span>
                      </div>
                      <div className="space-y-1 text-xs">
                        {ord.items.map((it, k) => (
                          <div key={k} className="flex justify-between text-slate-300">
                            <span><strong className="text-white">{it.qty}x</strong> {it.name} <span className="text-slate-500 font-bold">({it.option})</span></span>
                            <span>रू. {it.total}</span>
                          </div>
                        ))}
                      </div>
                      <div className="flex justify-between text-xs pt-3 border-t border-slate-800/80 font-black text-white">
                        <span>Grand Invoice Total (Tax Incl)</span>
                        <span className="text-amber-400 text-sm">रू. {ord.total}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* CUSTOMER SHOPPING CART DRAWER */}
          <div className="space-y-5">
            <div className="bg-[#090d16] p-5 rounded-xl border border-slate-800/60 space-y-4 shadow-lg sticky top-24">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-300 flex items-center gap-1.5 border-b border-slate-800 pb-3">
                <Utensils className="w-4 h-4 text-amber-500" /> Your Order Slip
              </h3>

              {cart.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-[11px] text-slate-500">Your basket is currently empty.</p>
                  <p className="text-[9px] text-slate-600 mt-1">Browse categories above to add items.</p>
                </div>
              ) : (
                <form onSubmit={submitCustomerOrder} className="space-y-4">
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {cart.map(c => {
                      const isMomo = c.category === '🥟 MOMO';
                      const opt = isMomo ? momoSpecs[c.id] || 'Steam' : sekuwaSpecs[c.id] || '250g';
                      const cost = c.price + (c.optionPrices?.[opt] || 0);

                      return (
                        <div key={c.id} className="bg-[#111827] p-3 rounded-xl border border-slate-800 flex justify-between items-center text-xs shadow-md">
                          <div>
                            <span className="font-extrabold text-white block">{c.name}</span>
                            <span className="text-[10px] text-amber-400 block mt-0.5">({opt}) - रू. {cost * c.quantity}</span>
                          </div>
                          <div className="flex items-center bg-[#090d16] border border-slate-800 rounded-lg p-1 gap-2">
                            <button 
                              type="button" 
                              onClick={() => setCart(cart.map(item => item.id === c.id ? {...item, quantity: Math.max(1, item.quantity - 1)} : item))} 
                              className="p-1 hover:text-white text-slate-500"
                            >
                              <Minus className="w-3" />
                            </button>
                            <span className="font-mono text-white font-bold px-1">{c.quantity}</span>
                            <button 
                              type="button" 
                              onClick={() => setCart(cart.map(item => item.id === c.id ? {...item, quantity: item.quantity + 1} : item))} 
                              className="p-1 hover:text-white text-slate-500"
                            >
                              <Plus className="w-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Loyalty interface fields */}
                  <div className="pt-3 border-t border-slate-800 space-y-2">
                    <label className="text-[10px] text-slate-400 font-black uppercase tracking-wider block">Loyalty Profile Setup</label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        placeholder="Phone Number"
                        value={phoneInput}
                        onChange={(e) => setPhoneInput(e.target.value)}
                        className="bg-[#111827] border border-slate-800 text-xs px-3 py-2 rounded-xl flex-1 focus:outline-none focus:ring-1 focus:ring-amber-500 text-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if(!phoneInput) return;
                          setUserPoints(loyaltyLedger[phoneInput] || 0);
                          showToast('Profile matched successfully', 'success');
                        }}
                        className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 rounded-xl text-xs font-bold transition"
                      >
                        Load
                      </button>
                    </div>

                    {userPoints > 0 && (
                      <div className="flex justify-between items-center bg-amber-500/10 p-2.5 rounded-xl border border-amber-500/20 text-[10px]">
                        <span className="text-amber-400">Available Reward: <strong>{userPoints} pts</strong></span>
                        <input type="checkbox" checked={usePointsDiscount} onChange={(e) => setUsePointsDiscount(e.target.checked)} className="accent-amber-500 w-3.5 h-3.5 cursor-pointer" />
                      </div>
                    )}
                  </div>

                  {/* Payment gateways */}
                  <div className="space-y-2 pt-3 border-t border-slate-800">
                    <label className="text-[10px] text-slate-400 font-black uppercase tracking-wider block">Payment Options</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {['Cash', 'eSewa QR', 'Fonepay QR'].map(method => (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setPaymentGateway(method)}
                          className={`py-2 rounded-xl text-[9px] font-black uppercase tracking-wider border transition ${
                            paymentGateway === method 
                              ? 'bg-amber-500 border-amber-500 text-slate-950' 
                              : 'bg-[#111827] border-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          {method}
                        </button>
                      ))}
                    </div>

                    {paymentGateway !== 'Cash' && (
                      <div className="bg-[#111827] p-3 rounded-xl border border-slate-800 text-center space-y-2">
                        <div className="w-24 h-24 bg-white p-1 rounded-lg mx-auto flex items-center justify-center">
                          <svg className="w-full h-full" viewBox="0 0 100 100">
                            <path d="M5 5h30v30H5zm40 0h10v10H45zm15 0h35v35H60zM15 15h10v10H15zm55 0h10v10H70zM5 45h10v10H5zm20 0h10v10H25zm15 0h10v10H40zm15 0h15v15H55zm20 0h20v10H75zM5 60h35v35H5zm10 10h10v10H15zm35 5h10v15H50zm15 0h10v10H65zm15 5h15v15H80z" fill={paymentGateway === 'eSewa QR' ? '#60bb46' : '#d2232a'} />
                          </svg>
                        </div>
                        <span className="text-[9px] text-slate-500 font-bold block uppercase tracking-wider">Scan QR with your {paymentGateway} App</span>
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black uppercase tracking-wider rounded-xl shadow-lg transition duration-150"
                  >
                    Confirm and Place Order
                  </button>
                </form>
              )}
            </div>
          </div>
        </main>
      ) : (
        /* ==============================================
           PORTAL B: STAFF POS, ORDERS, AND ANALYTICS
           ============================================== */
        <main className="flex-1 max-w-7xl w-full mx-auto p-4 space-y-5">
          
          {/* Section Tab bar */}
          <div className="flex gap-2 overflow-x-auto bg-[#090d16] p-1.5 rounded-2xl border border-slate-800">
            {['pos', 'orders', 'menu', 'analytics'].map(t => (
              <button 
                key={t} 
                onClick={() => setStaffTab(t)} 
                className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition ${
                  staffTab === t 
                    ? 'bg-amber-500 text-slate-950 shadow-md' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {t === 'pos' ? 'Cashier POS' : t === 'orders' ? 'Kitchen Tickets' : t === 'menu' ? 'Menu Editor' : 'Ledgers & Reports'}
              </button>
            ))}
          </div>

          {/* SUBTAB: POS CHECKOUT */}
          {staffTab === 'pos' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              <div className="lg:col-span-2 space-y-5">
                
                {/* Walk in order registrar */}
                <div className="bg-[#090d16] p-5 rounded-xl border border-slate-800/60 space-y-4 shadow-lg">
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                    <div>
                      <h3 className="font-extrabold text-white text-sm">POS Walk-In Order Input</h3>
                      <p className="text-[11px] text-slate-400">Generate quick sales receipts straight from checkout counter.</p>
                    </div>
                    <div className="flex gap-2">
                      <select 
                        value={posTable} 
                        onChange={(e) => setPosTable(parseInt(e.target.value))} 
                        className="bg-[#111827] border border-slate-800 text-xs rounded-xl px-2.5 py-1.5 text-white"
                      >
                        {[...Array(10)].map((_, i) => <option key={i+1} value={i+1}>Table {i+1}</option>)}
                      </select>
                      <input
                        type="text"
                        placeholder="Search items..."
                        value={posSearch}
                        onChange={(e) => setPosSearch(e.target.value)}
                        className="bg-[#111827] border border-slate-800 text-xs px-3 py-1.5 rounded-xl text-white focus:outline-none"
                      />
                    </div>
                  </div>

                  {posSearch && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-36 overflow-y-auto pr-1">
                      {menuItems.filter(i => i.name.toLowerCase().includes(posSearch.toLowerCase())).map(item => (
                        <button
                          key={item.id}
                          onClick={() => {
                            const match = posCart.find(p => p.id === item.id);
                            if (match) setPosCart(posCart.map(p => p.id === item.id ? { ...p, qty: p.qty + 1 } : p));
                            else setPosCart([...posCart, { ...item, qty: 1 }]);
                          }}
                          className="bg-[#111827] p-2.5 rounded-xl border border-slate-800 text-left text-xs hover:border-slate-700 transition"
                        >
                          <span className="font-extrabold text-white block truncate">{item.name}</span>
                          <span className="text-amber-400 font-black mt-0.5 block">Rs. {item.price}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {posCart.length > 0 && (
                    <div className="bg-[#111827] p-4 rounded-xl border border-slate-800 space-y-3 text-xs shadow-md">
                      <div className="flex justify-between items-center text-slate-500">
                        <span className="font-bold">Staff Basket (Table {posTable})</span>
                        <button onClick={() => setPosCart([])} className="text-rose-400 hover:underline">Clear Items</button>
                      </div>
                      <div className="space-y-1">
                        {posCart.map((p, idx) => (
                          <div key={idx} className="flex justify-between text-slate-300">
                            <span>{p.qty}x {p.name}</span>
                            <span>Rs. {p.price * p.qty}</span>
                          </div>
                        ))}
                      </div>
                      <div className="flex justify-end pt-2 border-t border-slate-800">
                        <button
                          onClick={async () => {
                            const sub = posCart.reduce((sum, i) => sum + (i.price * i.qty), 0);
                            const tId = `POS-${Date.now().toString().slice(-5)}`;
                            const payload: Order = {
                              orderId: tId, tableNo: posTable, customerPhone: 'Walk-in',
                              items: posCart.map(i => ({ id: i.id, name: i.name, qty: i.qty, option: 'Standard', total: i.price * i.qty })),
                              subtotal: sub, loyaltyDiscount: 0, tax: Math.round(sub * 0.13), total: Math.round(sub * 1.13),
                              status: 'Pending', paymentMethod: 'Cash', paymentStatus: 'Unpaid', timestamp: Date.now()
                            };
                            if (db) await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'orders', tId), payload);
                            else { const up = [payload, ...orders]; setOrders(up); saveLocalState('orders', up); }
                            setPosCart([]);
                            showToast('Walk-in transaction registered!', 'success');
                          }}
                          className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-4 py-2 rounded-lg text-[10px] uppercase transition"
                        >
                          Dispatch Bill
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Queue list awaiting settlements */}
                <div className="bg-[#090d16] p-5 rounded-xl border border-slate-800/60 space-y-4 shadow-lg">
                  <h3 className="font-extrabold text-white text-xs uppercase tracking-wider">Unsettled active tables</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {orders.filter(o => o.status !== 'Completed').map(ord => (
                      <div key={ord.orderId || ord.docId} className="bg-[#111827] p-4 rounded-xl border border-slate-800 flex flex-col justify-between gap-3 shadow-md">
                        <div className="flex justify-between">
                          <div>
                            <span className="text-[10px] text-amber-400 font-bold uppercase block">Table {ord.tableNo}</span>
                            <span className="font-mono text-xs text-slate-400">#{ord.orderId}</span>
                          </div>
                          <span className="text-xs font-black text-white">Rs. {ord.total}</span>
                        </div>
                        <div className="pt-2 border-t border-slate-800 flex justify-between items-center">
                          <span className="text-[9px] bg-[#090d16] border border-slate-800 px-2 py-0.5 rounded text-slate-400 uppercase font-black">{ord.status}</span>
                          <button onClick={() => setCheckoutTarget(ord)} className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[10px] px-3.5 py-2 rounded-xl uppercase transition shadow-md">Settle Checkout</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Settle view right sidebar */}
              <div className="space-y-5">
                {checkoutTarget && (
                  <div className="bg-[#090d16] p-5 rounded-xl border border-amber-500/40 space-y-4 shadow-lg">
                    <h4 className="font-black text-white text-xs uppercase tracking-wider flex items-center gap-1 border-b border-slate-850 pb-3">
                      <DollarSign className="w-4 h-4 text-amber-500" /> Settle Calculator
                    </h4>
                    <div className="text-xs text-slate-300 space-y-1.5 pb-2 border-b border-slate-850">
                      <div className="flex justify-between"><span>Table Target</span><strong>Table {checkoutTarget.tableNo}</strong></div>
                      <div className="flex justify-between"><span>Subtotal Base</span><span>Rs. {checkoutTarget.subtotal}</span></div>
                      <div className="flex justify-between"><span>Govt VAT (13%)</span><span>Rs. {checkoutTarget.tax}</span></div>
                    </div>

                    <div className="space-y-1 text-xs">
                      <label className="text-[10px] text-slate-400 font-bold block">Manual Staff Discount (Rs.)</label>
                      <input 
                        type="number" 
                        placeholder="0" 
                        value={posDiscount} 
                        onChange={(e) => setPosDiscount(parseInt(e.target.value) || 0)} 
                        className="w-full bg-[#111827] border border-slate-800 rounded-xl p-2.5 text-white text-xs focus:outline-none focus:ring-1 focus:ring-amber-500" 
                      />
                    </div>

                    <div className="flex justify-between text-xs font-black text-white border-t border-slate-850 pt-2">
                      <span>Due Collectable</span>
                      <span className="text-amber-400 text-sm">Rs. {Math.max(0, checkoutTarget.total - posDiscount)}</span>
                    </div>

                    <div className="flex gap-2 text-[10px] font-black uppercase pt-2">
                      <button type="button" onClick={() => setCheckoutTarget(null)} className="w-full bg-slate-800 hover:bg-slate-700 py-3 rounded-xl text-slate-300">Cancel</button>
                      <button type="button" onClick={() => finalizeBillCheckout(checkoutTarget)} className="w-full bg-amber-500 hover:bg-amber-400 py-3 rounded-xl text-slate-950">Approve Cash</button>
                    </div>
                  </div>
                )}

                {/* Print Invoice previewer block */}
                {receiptPrintData ? (
                  <div className="space-y-3">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Xprinter 80mm output</span>
                      <button 
                        onClick={() => window.print()} 
                        className="bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg text-slate-300 border border-slate-800 text-[10px] font-bold flex items-center gap-1"
                      >
                        <Printer className="w-3.5 h-3.5" /> Print Invoice
                      </button>
                    </div>

                    <div className="bg-white text-slate-950 p-6 rounded-lg font-mono text-[10px] space-y-4 shadow-2xl border border-slate-200 max-w-sm mx-auto">
                      <div className="text-center space-y-1">
                        <h5 className="font-black text-xs uppercase tracking-tighter">Dhulikhel Beans & Brew</h5>
                        <p className="text-[9px] leading-tight">Hospital Chowk, Dhulikhel-05, Kavre</p>
                        <p className="text-[9px]">PAN: 17799203338 | VAT: 910087000</p>
                      </div>
                      <div className="border-t border-dashed border-slate-400 my-1"></div>
                      <div className="space-y-0.5">
                        <div>Invoice No: {receiptPrintData.invoiceNo}</div>
                        <div>Table No: {receiptPrintData.tableNo}</div>
                        <div>Method: {receiptPrintData.paymentMethod}</div>
                      </div>
                      <div className="border-t border-dashed border-slate-400 my-1"></div>
                      <div className="grid grid-cols-12 font-bold text-[9px] pb-1 border-b border-dashed border-slate-300 mb-1">
                        <div className="col-span-7">Item</div>
                        <div className="col-span-2 text-center">Qty</div>
                        <div className="col-span-3 text-right">Sum</div>
                      </div>
                      {receiptPrintData.items.map((it, idx) => (
                        <div key={idx} className="grid grid-cols-12 text-[9px]">
                          <div className="col-span-7 truncate">{it.name}</div>
                          <div className="col-span-2 text-center">{it.qty}</div>
                          <div className="col-span-3 text-right">रू.{it.total}</div>
                        </div>
                      ))}
                      <div className="border-t border-dashed border-slate-400 my-1 pt-1 space-y-0.5 font-bold">
                        <div className="flex justify-between"><span>Subtotal:</span><span>रू.{receiptPrintData.subtotal}</span></div>
                        {receiptPrintData.loyaltyDiscount > 0 && <div className="flex justify-between"><span>Points Discount:</span><span>-रू.{receiptPrintData.loyaltyDiscount}</span></div>}
                        <div className="flex justify-between text-xs pt-1.5 border-t border-slate-300"><span>GRAND TOTAL:</span><span>रू.{receiptPrintData.total}</span></div>
                      </div>
                      <div className="border-t border-dashed border-slate-400 pt-1 text-center font-bold text-[9px]">Thank you ☕ Visit Again</div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-[#090d16] p-5 rounded-xl border border-slate-850 text-center py-6 text-slate-500 text-xs shadow-md">
                    No receipt pending printing stream. Settle a checkout to view.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SUBTAB: KITCHEN display */}
          {staffTab === 'orders' && (
            <div className="bg-[#090d16] p-5 rounded-xl border border-slate-800/60 space-y-4 shadow-lg">
              <div className="flex justify-between items-center mb-2">
                <div>
                  <h3 className="font-extrabold text-white text-sm uppercase tracking-wider">Live Kitchen Display (KOT) Monitor</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Real-time dynamic display for cook timer tracking.</p>
                </div>
                <span className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 font-bold">
                  <span className="w-2 h-2 bg-indigo-500 rounded-full animate-ping"></span>
                  Listening for Tickets
                </span>
              </div>

              {orders.filter(o => o.status !== 'Completed').length === 0 ? (
                <div className="py-16 text-center text-slate-500">
                  <CheckCircle2 className="w-12 h-12 text-slate-700 mx-auto mb-3" />
                  <p className="font-bold">Kitchen is cleared! No active tickets.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {orders.filter(o => o.status !== 'Completed').map(ord => (
                    <div key={ord.orderId || ord.docId} className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between shadow-lg">
                      <div className="bg-[#090d16] p-4 border-b border-slate-800/80 flex justify-between items-center">
                        <span className="font-black text-white text-base">Table {ord.tableNo}</span>
                        <span className="text-[10px] bg-indigo-500/10 text-indigo-400 font-bold px-2.5 py-1 rounded-md uppercase tracking-wider">{ord.status}</span>
                      </div>
                      <div className="p-4 flex-1 space-y-2 text-xs">
                        {ord.items.map((it, idx) => (
                          <div key={idx} className="text-slate-300">
                            <span className="text-amber-400 font-black mr-2">{it.qty}x</span> 
                            <span className="font-bold text-white">{it.name}</span> 
                            <span className="text-[10px] text-slate-500 italic block ml-6">Preparation: {it.option}</span>
                          </div>
                        ))}
                      </div>
                      <div className="p-4 bg-[#090d16] border-t border-slate-800/80 flex justify-between items-center text-[10px] font-bold uppercase tracking-wider">
                        <span className="text-slate-400">Total: रू.{ord.total}</span>
                        <div className="flex gap-1.5">
                          {ord.status === 'Pending' && (
                            <button 
                              onClick={() => modifyOrderStatus(ord.docId || ord.orderId, 'Preparing')} 
                              className="bg-indigo-600 hover:bg-indigo-500 text-white px-3.5 py-2 rounded-xl transition shadow-md"
                            >
                              Accept Cook
                            </button>
                          )}
                          {ord.status === 'Preparing' && (
                            <button 
                              onClick={() => modifyOrderStatus(ord.docId || ord.orderId, 'Served')} 
                              className="bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 rounded-xl transition shadow-md"
                            >
                              Mark Ready
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SUBTAB: MENU EDITOR */}
          {staffTab === 'menu' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              <div className="bg-[#090d16] p-5 rounded-xl border border-slate-800/60 space-y-4 shadow-lg h-fit">
                <h4 className="font-black text-white text-xs uppercase tracking-wider flex items-center gap-1 border-b border-slate-850 pb-3">
                  <PlusCircle className="text-amber-400 w-4 h-4" /> Add Item Record
                </h4>
                <form onSubmit={addNewMenuRecord} className="space-y-3 text-xs">
                  <div className="space-y-1">
                    <label className="text-slate-400 block font-bold">Item Name</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Filter Coffee" 
                      value={newItem.name} 
                      onChange={(e) => setNewItem({ ...newItem, name: e.target.value })} 
                      className="w-full bg-[#111827] border border-slate-800 rounded-xl p-3 text-white focus:outline-none focus:ring-1 focus:ring-amber-500" 
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-slate-400 block font-bold">Base Price</label>
                      <input 
                        type="number" 
                        placeholder="150" 
                        value={newItem.price} 
                        onChange={(e) => setNewItem({ ...newItem, price: e.target.value })} 
                        className="w-full bg-[#111827] border border-slate-800 rounded-xl p-3 text-white focus:outline-none focus:ring-1 focus:ring-amber-500" 
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-slate-400 block font-bold">Category</label>
                      <select 
                        value={newItem.category} 
                        onChange={(e) => setNewItem({ ...newItem, category: e.target.value })} 
                        className="w-full bg-[#111827] border border-slate-800 rounded-xl p-3 text-white focus:outline-none cursor-pointer"
                      >
                        <option value="☕ HOT COFFEE">☕ HOT COFFEE</option>
                        <option value="🍵 TEA">🍵 TEA</option>
                        <option value="🥟 MOMO">🥟 MOMO</option>
                        <option value="🍜 FAST FOOD">🍜 FAST FOOD</option>
                      </select>
                    </div>
                  </div>
                  <button type="submit" className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 py-3 rounded-xl font-black uppercase tracking-wider transition shadow-md">Publish Item</button>
                </form>
              </div>

              <div className="lg:col-span-2 bg-[#090d16] p-5 rounded-xl border border-slate-800/60 space-y-3 shadow-lg">
                <h4 className="font-black text-white text-xs uppercase tracking-wider border-b border-slate-850 pb-3">Menu Database Catalog Control</h4>
                <div className="overflow-x-auto text-xs">
                  <table className="w-full text-left text-slate-300">
                    <thead className="bg-[#111827] text-slate-500 font-bold uppercase text-[9px] tracking-wider">
                      <tr>
                        <th className="p-3">Name</th>
                        <th className="p-3">Category</th>
                        <th className="p-3">Price</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850">
                      {menuItems.map(i => (
                        <tr key={i.id} className="hover:bg-[#111827]/40 transition">
                          <td className="p-3 font-bold text-white">{i.name}</td>
                          <td className="p-3 text-slate-400">{i.category}</td>
                          <td className="p-3 text-amber-400 font-bold">Rs. {i.price}</td>
                          <td className="p-3 text-right">
                            <button onClick={() => deleteMenuRecord(i.id)} className="text-rose-400 hover:text-rose-300 p-1">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SUBTAB: ANALYTICS LEDGERS */}
          {staffTab === 'analytics' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-[#090d16] p-5 rounded-xl border border-slate-800/60 shadow-lg">
                  <span className="text-[10px] text-slate-500 font-bold uppercase block tracking-wider">Gross Shift Earnings</span>
                  <h4 className="text-xl font-black text-emerald-400 mt-1">रू. {salesLogs.reduce((sum,i) => sum + i.total, 0)}</h4>
                </div>
                <div className="bg-[#090d16] p-5 rounded-xl border border-slate-800/60 shadow-lg">
                  <span className="text-[10px] text-slate-500 font-bold uppercase block tracking-wider">Tickets Finalized</span>
                  <h4 className="text-xl font-black text-indigo-400 mt-1">{salesLogs.length} bills</h4>
                </div>
                <div className="bg-[#090d16] p-5 rounded-xl border border-slate-800/60 shadow-lg">
                  <span className="text-[10px] text-slate-500 font-bold uppercase block tracking-wider">Loyalty Database Size</span>
                  <h4 className="text-xl font-black text-amber-400 mt-1">{Object.keys(loyaltyLedger).length} Profiles</h4>
                </div>
              </div>

              <div className="bg-[#090d16] p-5 rounded-xl border border-slate-800/60 space-y-4 shadow-lg">
                <h4 className="font-black text-white text-xs uppercase tracking-wider border-b border-slate-850 pb-3">Historical Settlement Records Ledger</h4>
                <div className="overflow-x-auto text-xs">
                  <table className="w-full text-left text-slate-300">
                    <thead className="bg-[#111827] text-[9px] text-slate-500 font-bold uppercase tracking-wider">
                      <tr>
                        <th className="p-3">Invoice ID</th>
                        <th className="p-3">Table Target</th>
                        <th className="p-3">Method</th>
                        <th className="p-3 text-right">Total Settled</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850">
                      {salesLogs.map((s, idx) => (
                        <tr key={idx} className="hover:bg-[#111827]/40 transition">
                          <td className="p-3 font-mono text-white font-bold">{s.invoiceNo}</td>
                          <td className="p-3 text-slate-400">Table {s.tableNo}</td>
                          <td className="p-3">
                            <span className="bg-[#111827] border border-slate-800 text-slate-300 px-2 py-0.5 rounded font-bold">
                              {s.paymentMethod}
                            </span>
                          </td>
                          <td className="p-3 text-right font-bold text-amber-400">Rs. {s.total}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

        </main>
      )}

      {/* FOOTER BAR NAVIGATION IN STAFF MODE */}
      {viewMode === 'staff' && isStaffAuthenticated && (
        <div className="fixed bottom-0 left-0 right-0 bg-[#090d16] border-t border-slate-800/80 p-2 flex justify-around md:justify-center gap-2 z-30 shadow-lg">
          {[
            { id: 'pos', label: 'POS Terminal' },
            { id: 'orders', label: 'KOT Monitor' },
            { id: 'menu', label: 'Menu Editor' },
            { id: 'analytics', label: 'Ledger Logs' }
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setStaffTab(t.id)}
              className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition ${
                staffTab === t.id 
                  ? 'bg-amber-500 text-slate-950' 
                  : 'bg-[#111827] text-slate-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      <footer className="bg-[#090d16] border-t border-slate-900 py-3 text-center text-[10px] text-slate-600 mt-auto pb-16 md:pb-4 shadow-inner">
        © 2026 Dhulikhel Beans & Brew Smart POS Platform. Complete Rule Synced Web Solution.
      </footer>
    </div>
  );
}