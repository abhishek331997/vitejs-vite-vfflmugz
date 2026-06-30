import React, { useState, useEffect } from 'react';
import { 
  Coffee, Utensils, Trash2, Plus, Minus, Bell, Clock,
  Printer, DollarSign, Smartphone, Monitor, Search, Lock, LogOut
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { 
  getFirestore, doc, setDoc, deleteDoc, collection, onSnapshot, updateDoc 
} from 'firebase/firestore';
import { getAuth, signInAnonymously } from 'firebase/auth';

// --- DATABASE CONFIGURATION ---
let db: any = null;
let auth: any = null;
const appId = 'dhulikhel-beans-brew';

// OPTIONAL: PASTE YOUR FIREBASE CONFIGURATION HERE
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

// --- DATA MODEL TYPES ---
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

const INITIAL_MENU: MenuItem[] = [
  { id: 'hc-espresso', name: 'Espresso', category: '☕ HOT COFFEE', price: 120, stock: 150 },
  { id: 'hc-americano', name: 'Americano', category: '☕ HOT COFFEE', price: 140, stock: 150 },
  { id: 'hc-cappuccino', name: 'Cappuccino', category: '☕ HOT COFFEE', price: 180, stock: 150 },
  { id: 'hc-latte', name: 'Cafe Latte', category: '☕ HOT COFFEE', price: 180, stock: 150 },
  { id: 'tea-milk', name: 'Milk Tea', category: '🍵 TEA', price: 60, stock: 250 },
  { id: 'tea-masala', name: 'Masala Tea', category: '🍵 TEA', price: 90, stock: 200 },
  { id: 'tea-special', name: 'Special Dhulikhel Tea', category: '🍵 TEA', price: 130, stock: 150 },
  { id: 'sr-mojito', name: 'Virgin Mojito', category: '🧊 SUMMER REFRESHERS', price: 220, stock: 80 },
  { id: 'sr-coldcoffee', name: 'Cold Coffee', category: '🧊 SUMMER REFRESHERS', price: 190, stock: 120 },
  { id: 'cd-coke', name: 'Coke', category: '🥤 COLD DRINKS', price: 80, stock: 200 },
  { id: 'cd-water', name: 'Mineral Water', category: '🥤 COLD DRINKS', price: 40, stock: 400 },
  { 
    id: 'momo-chic', 
    name: 'Chicken Momo', 
    category: '🥟 MOMO', 
    price: 180, 
    stock: 80,
    options: ['Steam', 'Fried', 'Chilli'],
    optionPrices: { 'Steam': 0, 'Fried': 30, 'Chilli': 50 }
  },
  { id: 'ff-chicchow', name: 'Chicken Chowmein', category: '🍜 FAST FOOD', price: 180, stock: 80 },
  { id: 'ff-fries', name: 'French Fries', category: '🍜 FAST FOOD', price: 120, stock: 150 },
  { 
    id: 'seq-chic', 
    name: 'Chicken Sekuwa', 
    category: '🥩 SEKUWA & BBQ', 
    price: 320, 
    stock: 50,
    options: ['250g', '500g', '1kg'],
    optionPrices: { '250g': 0, '500g': 280, '1kg': 850 }
  },
  { id: 'pz-chic', name: 'Chicken Pizza', category: '🍕 PIZZA', price: 360, stock: 35 },
  { id: 'ds-brownie', name: 'Brownie', category: '🍰 DESSERT', price: 160, stock: 25 },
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
      showToast('Welcome Manager!', 'success');
    } else {
      setAuthError('Invalid Access Key.');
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
    showToast(`Order is now ${nextState}`);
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
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-950 border border-amber-500/40 text-amber-400 px-4 py-2.5 rounded-xl text-xs font-bold shadow-2xl">
          {toast.msg}
        </div>
      )}

      <header className="bg-slate-950 border-b border-slate-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Coffee className="w-5 h-5 text-amber-500" />
          <div>
            <h1 className="text-sm font-black text-white">Dhulikhel Beans & Brew</h1>
            <p className="text-[10px] text-slate-500">PAN: 17799203338 | VAT: 910087000</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isStaffAuthenticated ? (
            <button onClick={() => setViewMode(viewMode === 'customer' ? 'staff' : 'customer')} className="bg-amber-500 text-slate-950 px-3 py-1 rounded-lg text-xs font-bold">
              {viewMode === 'staff' ? 'Customer App' : 'Manager POS'}
            </button>
          ) : (
            <button onClick={() => setSecurityOpen(true)} className="text-xs text-slate-400 font-bold flex items-center gap-1"><Lock className="w-3 h-3 text-amber-500" /> Admin Lock</button>
          )}
        </div>
      </header>

      {securityOpen && (
        <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4">
          <form onSubmit={verifyPasscode} className="bg-slate-900 border border-slate-800 p-5 rounded-xl text-center space-y-3">
            <h3 className="text-xs font-bold text-white uppercase">Enter Security PIN</h3>
            <input type="password" placeholder="••••" value={passcodeAttempt} onChange={(e) => setPasscodeAttempt(e.target.value)} className="bg-slate-950 border border-slate-800 text-center py-2 text-white font-bold tracking-widest rounded-lg focus:outline-none w-32" />
            {authError && <p className="text-[10px] text-rose-400 font-bold">{authError}</p>}
            <div className="flex gap-2 text-[11px] font-bold">
              <button type="button" onClick={() => setSecurityOpen(false)} className="bg-slate-800 text-slate-400 px-3 py-1 rounded">Close</button>
              <button type="submit" className="bg-amber-500 text-slate-950 px-3 py-1 rounded">Verify</button>
            </div>
          </form>
        </div>
      )}

      {viewMode === 'customer' ? (
        <main className="flex-1 max-w-7xl w-full mx-auto p-4 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-slate-950 p-3.5 rounded-xl flex justify-between items-center text-xs">
              <span className="text-slate-400 font-bold">Self-Ordering Station</span>
              <select value={tableNo} onChange={(e) => setTableNo(parseInt(e.target.value))} className="bg-slate-900 border border-slate-800 text-amber-400 font-bold rounded px-2 py-0.5">
                {[...Array(10)].map((_, i) => <option key={i+1} value={i+1}>Table {i+1}</option>)}
              </select>
            </div>

            <div className="flex gap-4 text-xs font-bold border-b border-slate-800">
              <button onClick={() => setCustomerTab('menu')} className={`pb-2 ${customerTab === 'menu' ? 'border-b-2 border-amber-500 text-amber-400' : 'text-slate-400'}`}>Menu Board</button>
              <button onClick={() => setCustomerTab('status')} className={`pb-2 ${customerTab === 'status' ? 'border-b-2 border-amber-500 text-amber-400' : 'text-slate-400'}`}>Order Tracking</button>
            </div>

            {customerTab === 'menu' && (
              <div className="space-y-4">
                <div className="flex gap-1 overflow-x-auto pb-1">
                  {Array.from(new Set(menuItems.map(i => i.category))).map(cat => (
                    <button key={cat} onClick={() => setActiveCategory(cat)} className={`px-3 py-1 rounded-full text-[10px] uppercase font-bold shrink-0 ${activeCategory === cat ? 'bg-amber-500 text-slate-950' : 'bg-slate-950 border border-slate-850'}`}>{cat}</button>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {menuItems.filter(i => i.category === activeCategory).map(item => (
                    <div key={item.id} className="bg-slate-950 p-4 rounded-xl border border-slate-850 flex flex-col justify-between h-36">
                      <div className="flex justify-between items-start"><h4 className="font-bold text-white text-xs">{item.name}</h4><span className="text-amber-400 font-black text-xs">रू.{item.price}</span></div>
                      <button 
                        onClick={() => { 
                          const match = cart.find(c => c.id === item.id); 
                          if (match) {
                            setCart(cart.map(c => {
                              if (c.id === item.id) {
                                return { ...c, quantity: c.quantity + 1 };
                              }
                              return c;
                            }));
                          } else {
                            setCart([...cart, { ...item, quantity: 1 }]);
                          }
                          showToast('Added to bag'); 
                        }} 
                        className="w-full bg-amber-500 text-slate-950 text-[10px] font-black uppercase py-1.5 rounded-md mt-auto"
                      >
                        Add Item
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {customerTab === 'status' && (
              <div className="space-y-3">
                {orders.filter(o => o.tableNo === tableNo && o.status !== 'Completed').map((ord, idx) => (
                  <div key={idx} className="bg-slate-950 p-4 rounded-xl border border-slate-850 text-xs space-y-2">
                    <div className="flex justify-between border-b border-slate-900 pb-1.5"><span className="font-bold text-amber-400">ID: #{ord.orderId}</span><span className="font-extrabold uppercase text-[9px] bg-slate-900 px-2 rounded text-indigo-400">{ord.status}</span></div>
                    {ord.items.map((it, k) => <div key={k} className="flex justify-between text-slate-400"><span>{it.qty}x {it.name}</span><span>रू.{it.total}</span></div>)}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-slate-950 p-4 rounded-xl border border-slate-850 space-y-4 h-fit">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">Your Basket</h3>
            {cart.length === 0 ? <p className="text-[11px] text-slate-600 text-center py-4">Basket is completely empty.</p> : (
              <form onSubmit={submitCustomerOrder} className="space-y-3">
                {cart.map(c => (
                  <div key={c.id} className="flex justify-between items-center text-xs bg-slate-900 p-2 rounded border border-slate-850">
                    <div><span className="font-bold text-white block">{c.name}</span><span className="text-[10px] text-amber-400">रू.{c.price * c.quantity}</span></div>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => setCart(cart.map(i => {
                        if (i.id === c.id) {
                          return { ...i, quantity: Math.max(1, i.quantity - 1) };
                        }
                        return i;
                      }))} className="p-0.5 text-slate-500"><Minus className="w-3" /></button>
                      <span className="text-white font-bold">{c.quantity}</span>
                      <button type="button" onClick={() => setCart(cart.map(i => {
                        if (i.id === c.id) {
                          return { ...i, quantity: i.quantity + 1 };
                        }
                        return i;
                      }))} className="p-0.5 text-slate-500"><Plus className="w-3" /></button>
                    </div>
                  </div>
                ))}
                <button type="submit" className="w-full py-2 bg-emerald-500 text-slate-950 text-xs font-black uppercase rounded-lg">Send Order to Cooks</button>
              </form>
            )}
          </div>
        </main>
      ) : (
        <main className="flex-1 max-w-7xl w-full mx-auto p-4 space-y-4">
          <div className="flex gap-1.5 overflow-x-auto bg-slate-950 p-1 rounded-xl">
            {['pos', 'orders', 'menu', 'analytics'].map(t => (
              <button key={t} onClick={() => setStaffTab(t)} className={`px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase ${staffTab === t ? 'bg-amber-500 text-slate-950' : 'text-slate-400'}`}>{t}</button>
            ))}
          </div>

          {staffTab === 'pos' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {orders.filter(o => o.status !== 'Completed').map(ord => (
                    <div key={ord.orderId} className="bg-slate-950 border border-slate-850 p-4 rounded-xl flex flex-col justify-between h-36">
                      <div className="flex justify-between"><span className="font-bold text-white text-xs">Table {ord.tableNo}</span><span className="text-amber-400 font-bold text-xs">रू.{ord.total}</span></div>
                      <div className="text-[11px] text-slate-500 truncate">{ord.items.map(i => i.name).join(', ')}</div>
                      <button onClick={() => setCheckoutTarget(ord)} className="w-full bg-amber-500 text-slate-950 text-[10px] font-black uppercase py-1.5 rounded-md mt-2">Settle Ticket</button>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                {checkoutTarget && (
                  <div className="bg-slate-950 p-4 rounded-xl border border-amber-500 space-y-3 text-xs">
                    <h4 className="font-bold text-white uppercase">Invoice Checkout</h4>
                    <div className="flex justify-between"><span>Subtotal Base</span><span>Rs. {checkoutTarget.subtotal}</span></div>
                    <div className="flex justify-between border-b border-slate-900 pb-2"><span>Govt VAT (13%)</span><span>Rs. {checkoutTarget.tax}</span></div>
                    <div className="flex justify-between font-bold text-white text-sm pt-1"><span>Total Payable</span><span className="text-amber-400">Rs. {checkoutTarget.total}</span></div>
                    <button onClick={() => finalizeBillCheckout(checkoutTarget)} className="w-full bg-emerald-500 text-slate-950 font-black py-2 rounded-lg uppercase mt-2">Approve Cash Payment</button>
                  </div>
                )}
              </div>
            </div>
          )}

          {staffTab === 'orders' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {orders.filter(o => o.status !== 'Completed').map(ord => (
                <div key={ord.orderId} className="bg-slate-950 border border-slate-850 rounded-xl overflow-hidden text-xs">
                  <div className="bg-slate-900 p-3 font-bold text-white flex justify-between"><span>Table {ord.tableNo}</span><span className="text-amber-400">{ord.status}</span></div>
                  <div className="p-3 space-y-1">{ord.items.map((it, idx) => <div key={idx} className="text-slate-300">{it.qty}x {it.name}</div>)}</div>
                  <div className="p-3 bg-slate-900 border-t border-slate-850 flex justify-end gap-1.5">
                    {ord.status === 'Pending' && <button onClick={() => modifyOrderStatus(ord.orderId, 'Preparing')} className="bg-indigo-600 px-3 py-1 rounded font-bold uppercase text-[10px]">Cook</button>}
                    {ord.status === 'Preparing' && <button onClick={() => modifyOrderStatus(ord.orderId, 'Served')} className="bg-emerald-600 px-3 py-1 rounded font-bold uppercase text-[10px]">Serve</button>}
                  </div>
                </div>
              ))}
            </div>
          )}

          {staffTab === 'menu' && (
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-850 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider">Live Catalog Listing</h3>
              <div className="space-y-2">
                {menuItems.map(i => (
                  <div key={i.id} className="flex justify-between items-center text-xs bg-slate-900 p-3 rounded border border-slate-850">
                    <span className="font-bold text-white">{i.name} <span className="text-[10px] text-slate-500">({i.category})</span></span>
                    <div className="flex items-center gap-3"><span className="text-amber-400 font-bold">Rs. {i.price}</span><button onClick={() => setMenuItems(menuItems.filter(item => item.id !== i.id))} className="text-rose-400"><Trash2 className="w-3.5 h-3.5" /></button></div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {staffTab === 'analytics' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-850"><span className="text-[10px] text-slate-500 font-bold uppercase block">Gross Shift Collections</span><h4 className="text-xl font-black text-emerald-400">रू. {salesLogs.reduce((sum,i) => sum + i.total, 0)}</h4></div>
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-850"><span className="text-[10px] text-slate-500 font-bold uppercase block">Invoices Cleared</span><h4 className="text-xl font-black text-indigo-400">{salesLogs.length} receipts</h4></div>
            </div>
          )}
        </main>
      )}

      {/* --- SIDEBAR STAFF BOTTOM CONTROL NAVIGATION --- */}
      {viewMode === 'staff' && isStaffAuthenticated && (
        <div className="fixed bottom-0 left-0 right-0 bg-slate-950 border-t border-slate-850 p-2 flex justify-around md:justify-center gap-2 z-30">
          {[
            { id: 'pos', label: 'POS' },
            { id: 'orders', label: 'Tickets' },
            { id: 'menu', label: 'Menu Editor' },
            { id: 'analytics', label: 'Ledgers' }
          ].map(t => {
            return (
              <button
                key={t.id}
                onClick={() => setStaffTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition ${staffTab === t.id ? 'bg-amber-500 text-slate-950' : 'bg-slate-900 text-slate-400'}`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      )}

      <footer className="bg-slate-950 border-t border-slate-900 py-3 text-center text-[10px] text-slate-600 mt-auto pb-16 md:pb-4">
        © 2026 Dhulikhel Beans & Brew Smart POS Platform. Complete Rule Synced Web Solution.
      </footer>
    </div>
  );
}