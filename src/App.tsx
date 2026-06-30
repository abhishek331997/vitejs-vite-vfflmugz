import React, { useState, useEffect, useRef } from 'react';
import {
  Coffee,
  Utensils,
  Clipboard,
  BarChart3,
  Settings,
  ShieldAlert,
  Printer,
  Trash2,
  Plus,
  Minus,
  Bell,
  Clock,
  CheckCircle2,
  AlertTriangle,
  DollarSign,
  Smartphone,
  Monitor,
  Search,
  Lock,
  LogOut,
  Edit3,
  PlusCircle,
  CheckSquare,
  X,
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  doc,
  setDoc,
  deleteDoc,
  updateDoc,
  collection,
  onSnapshot,
} from 'firebase/firestore';
import {
  getAuth,
  signInWithCustomToken,
  signInAnonymously,
  onAuthStateChanged,
  User,
} from 'firebase/auth';

// --- DATABASE CONFIGURATION LAYER ---
let db: any = null;
let auth: any = null;
let appId = 'dhulikhel-beans-brew';
let isFirebaseConfigured = false;

// Safe dynamic global detection
const globalConfig = (window as any).__firebase_config;
const globalAppId = (window as any).__app_id;
const globalAuthToken = (window as any).__initial_auth_token;

if (globalConfig) {
  try {
    const firebaseConfig = JSON.parse(globalConfig);
    const app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    appId = globalAppId || 'dhulikhel-beans-brew';
    isFirebaseConfigured = true;
  } catch (error) {
    console.error('Firebase config parsing error:', error);
  }
}

// --- INTERFACES FOR STRICT TYPESCRIPT ---
interface MenuItem {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  options?: string[] | null;
  optionPrices?: Record<string, number> | null;
}

interface CartItem extends MenuItem {
  quantity: number;
}

interface OrderItem {
  id: string;
  name: string;
  category: string;
  qty: number;
  option: string;
  basePrice: number;
  finalPrice: number;
  total: number;
}

interface Order {
  docId?: string;
  orderId: string;
  invoiceNo?: string;
  tableNo: number;
  customerPhone: string;
  items: OrderItem[];
  subtotal: number;
  loyaltyDiscount: number;
  tax: number;
  total: number;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  timestamp: number;
  timer?: number;
  completedAt?: number;
}

interface SalesLog {
  invoiceNo: string;
  tableNo: number;
  total: number;
  paymentMethod: string;
  timestamp: number;
}

// --- INITIAL SEED MENU ---
const INITIAL_MENU: MenuItem[] = [
  {
    id: 'hc-espresso',
    name: 'Espresso',
    category: '☕ HOT COFFEE',
    price: 120,
    stock: 150,
  },
  {
    id: 'hc-americano',
    name: 'Americano',
    category: '☕ HOT COFFEE',
    price: 140,
    stock: 150,
  },
  {
    id: 'hc-cappuccino',
    name: 'Cappuccino',
    category: '☕ HOT COFFEE',
    price: 180,
    stock: 150,
  },
  {
    id: 'hc-latte',
    name: 'Cafe Latte',
    category: '☕ HOT COFFEE',
    price: 180,
    stock: 150,
  },
  {
    id: 'hc-mocha',
    name: 'Mocha',
    category: '☕ HOT COFFEE',
    price: 210,
    stock: 100,
  },
  {
    id: 'hc-hotchoc',
    name: 'Hot Chocolate',
    category: '☕ HOT COFFEE',
    price: 220,
    stock: 80,
  },
  {
    id: 'hc-black',
    name: 'Black Coffee',
    category: '☕ HOT COFFEE',
    price: 100,
    stock: 200,
  },
  {
    id: 'hc-iced',
    name: 'Iced Coffee',
    category: '☕ HOT COFFEE',
    price: 190,
    stock: 120,
  },
  {
    id: 'hc-icedamer',
    name: 'Iced Americano',
    category: '☕ HOT COFFEE',
    price: 160,
    stock: 120,
  },

  {
    id: 'tea-normal',
    name: 'Normal Tea',
    category: '🍵 TEA',
    price: 40,
    stock: 300,
  },
  {
    id: 'tea-milk',
    name: 'Milk Tea',
    category: '🍵 TEA',
    price: 60,
    stock: 250,
  },
  {
    id: 'tea-masala',
    name: 'Masala Tea',
    category: '🍵 TEA',
    price: 90,
    stock: 200,
  },
  {
    id: 'tea-matka',
    name: 'Matka Tea',
    category: '🍵 TEA',
    price: 110,
    stock: 100,
  },
  {
    id: 'tea-special',
    name: 'Special Dhulikhel Tea',
    category: '🍵 TEA',
    price: 130,
    stock: 150,
  },

  {
    id: 'sr-lemonmint',
    name: 'Lemon Mint Cooler',
    category: '🧊 SUMMER REFRESHERS',
    price: 180,
    stock: 90,
  },
  {
    id: 'sr-limesoda',
    name: 'Fresh Lime Soda',
    category: '🧊 SUMMER REFRESHERS',
    price: 130,
    stock: 100,
  },
  {
    id: 'sr-mojito',
    name: 'Virgin Mojito',
    category: '🧊 SUMMER REFRESHERS',
    price: 220,
    stock: 80,
  },
  {
    id: 'sr-lemontea',
    name: 'Iced Lemon Tea',
    category: '🧊 SUMMER REFRESHERS',
    price: 160,
    stock: 100,
  },
  {
    id: 'sr-fruit',
    name: 'Fruit Cooler',
    category: '🧊 SUMMER REFRESHERS',
    price: 240,
    stock: 60,
  },
  {
    id: 'sr-berry',
    name: 'Berry Cooler',
    category: '🧊 SUMMER REFRESHERS',
    price: 250,
    stock: 60,
  },
  {
    id: 'sr-coldcoffee',
    name: 'Cold Coffee',
    category: '🧊 SUMMER REFRESHERS',
    price: 190,
    stock: 120,
  },
  {
    id: 'sr-milkshake',
    name: 'Milkshake (Vanilla/Choc)',
    category: '🧊 SUMMER REFRESHERS',
    price: 240,
    stock: 70,
  },

  {
    id: 'cd-coke',
    name: 'Coke',
    category: '🥤 COLD DRINKS',
    price: 80,
    stock: 200,
  },
  {
    id: 'cd-sprite',
    name: 'Sprite',
    category: '🥤 COLD DRINKS',
    price: 80,
    stock: 150,
  },
  {
    id: 'cd-fanta',
    name: 'Fanta',
    category: '🥤 COLD DRINKS',
    price: 80,
    stock: 150,
  },
  {
    id: 'cd-water',
    name: 'Mineral Water',
    category: '🥤 COLD DRINKS',
    price: 40,
    stock: 400,
  },
  {
    id: 'cd-juice',
    name: 'Real Juice',
    category: '🥤 COLD DRINKS',
    price: 90,
    stock: 120,
  },

  {
    id: 'momo-chic',
    name: 'Chicken Momo',
    category: '🥟 MOMO',
    price: 180,
    stock: 80,
    options: ['Steam', 'Fried', 'Chilli'],
    optionPrices: { Steam: 0, Fried: 30, Chilli: 50 },
  },
  {
    id: 'momo-veg',
    name: 'Veg Momo',
    category: '🥟 MOMO',
    price: 140,
    stock: 60,
    options: ['Steam', 'Fried', 'Chilli'],
    optionPrices: { Steam: 0, Fried: 20, Chilli: 40 },
  },

  {
    id: 'ff-vegchow',
    name: 'Veg Chowmein',
    category: '🍜 FAST FOOD',
    price: 130,
    stock: 100,
  },
  {
    id: 'ff-chicchow',
    name: 'Chicken Chowmein',
    category: '🍜 FAST FOOD',
    price: 180,
    stock: 80,
  },
  {
    id: 'ff-buffchow',
    name: 'Buff Chowmein',
    category: '🍜 FAST FOOD',
    price: 170,
    stock: 80,
  },
  {
    id: 'ff-vegfr',
    name: 'Veg Fried Rice',
    category: '🍜 FAST FOOD',
    price: 140,
    stock: 100,
  },
  {
    id: 'ff-chicfr',
    name: 'Chicken Fried Rice',
    category: '🍜 FAST FOOD',
    price: 190,
    stock: 80,
  },
  {
    id: 'ff-bufffr',
    name: 'Buff Fried Rice',
    category: '🍜 FAST FOOD',
    price: 180,
    stock: 80,
  },
  {
    id: 'ff-fries',
    name: 'French Fries',
    category: '🍜 FAST FOOD',
    price: 120,
    stock: 150,
  },
  {
    id: 'ff-aalu',
    name: 'Aalu Jeera',
    category: '🍜 FAST FOOD',
    price: 100,
    stock: 120,
  },
  {
    id: 'ff-sausage',
    name: 'Sausage (2 pcs)',
    category: '🍜 FAST FOOD',
    price: 90,
    stock: 100,
  },
  {
    id: 'ff-wings',
    name: 'Chicken Wings (6 pcs)',
    category: '🍜 FAST FOOD',
    price: 240,
    stock: 50,
  },

  {
    id: 'ch-curry',
    name: 'Chicken Curry',
    category: '🍗 CHICKEN ITEMS',
    price: 250,
    stock: 50,
  },
  {
    id: 'ch-khana',
    name: 'Chicken Khana Set',
    category: '🍗 CHICKEN ITEMS',
    price: 320,
    stock: 60,
  },
  {
    id: 'ch-grilled',
    name: 'Grilled Chicken',
    category: '🍗 CHICKEN ITEMS',
    price: 380,
    stock: 40,
  },
  {
    id: 'ch-basket',
    name: 'Chicken Basket',
    category: '🍗 CHICKEN ITEMS',
    price: 420,
    stock: 35,
  },

  {
    id: 'seq-chic',
    name: 'Chicken Sekuwa',
    category: '🥩 SEKUWA & BBQ',
    price: 320,
    stock: 50,
    options: ['250g', '500g', '1kg'],
    optionPrices: { '250g': 0, '500g': 280, '1kg': 850 },
  },
  {
    id: 'seq-buff',
    name: 'Buff Sekuwa',
    category: '🥩 SEKUWA & BBQ',
    price: 300,
    stock: 55,
    options: ['250g', '500g', '1kg'],
    optionPrices: { '250g': 0, '500g': 260, '1kg': 800 },
  },
  {
    id: 'seq-mutton',
    name: 'Mutton Sekuwa',
    category: '🥩 SEKUWA & BBQ',
    price: 450,
    stock: 30,
    options: ['250g', '500g', '1kg'],
    optionPrices: { '250g': 0, '500g': 400, '1kg': 1250 },
  },
  {
    id: 'bbq-chic',
    name: 'BBQ Chicken (Half)',
    category: '🥩 SEKUWA & BBQ',
    price: 380,
    stock: 40,
  },
  {
    id: 'bbq-wings',
    name: 'BBQ Wings',
    category: '🥩 SEKUWA & BBQ',
    price: 260,
    stock: 45,
  },
  {
    id: 'bbq-platter',
    name: 'BBQ Platter',
    category: '🥩 SEKUWA & BBQ',
    price: 950,
    stock: 15,
  },

  {
    id: 'pz-cheese',
    name: 'Cheese Pizza',
    category: '🍕 PIZZA',
    price: 280,
    stock: 40,
  },
  {
    id: 'pz-chic',
    name: 'Chicken Pizza',
    category: '🍕 PIZZA',
    price: 360,
    stock: 35,
  },
  {
    id: 'pz-mixed',
    name: 'Mixed Pizza',
    category: '🍕 PIZZA',
    price: 390,
    stock: 30,
  },

  {
    id: 'ks-chic',
    name: 'Chicken Khaja Set',
    category: '🍽 KHANA SET',
    price: 260,
    stock: 50,
  },
  {
    id: 'ks-veg',
    name: 'Veg Khaja Set',
    category: '🍽 KHANA SET',
    price: 180,
    stock: 60,
  },
  {
    id: 'ks-buff',
    name: 'Buff Khaja Set',
    category: '🍽 KHANA SET',
    price: 240,
    stock: 50,
  },

  {
    id: 'ds-cake',
    name: 'Cake Slice',
    category: '🍰 DESSERT',
    price: 150,
    stock: 30,
  },
  {
    id: 'ds-brownie',
    name: 'Brownie',
    category: '🍰 DESSERT',
    price: 160,
    stock: 25,
  },
  {
    id: 'ds-icecream',
    name: 'Ice Cream Cup',
    category: '🍰 DESSERT',
    price: 100,
    stock: 80,
  },

  {
    id: 'br-pilsner',
    name: 'Pilsner',
    category: '🍺 BEER',
    price: 350,
    stock: 100,
  },
  {
    id: 'br-craft',
    name: 'Craft Beer',
    category: '🍺 BEER',
    price: 450,
    stock: 80,
  },
  {
    id: 'br-other',
    name: 'Other Domestic Beer',
    category: '🍺 BEER',
    price: 380,
    stock: 120,
  },

  {
    id: 'ba-whisky',
    name: 'Premium Whisky (30ml)',
    category: '🥃 BAR / DRINKS',
    price: 350,
    stock: 50,
  },
  {
    id: 'ba-vodka',
    name: 'Vodka (30ml)',
    category: '🥃 BAR / DRINKS',
    price: 280,
    stock: 50,
  },
  {
    id: 'ba-rum',
    name: 'Nepalese Rum (30ml)',
    category: '🥃 BAR / DRINKS',
    price: 250,
    stock: 60,
  },
  {
    id: 'ba-shots',
    name: 'Tequila Shots',
    category: '🥃 BAR / DRINKS',
    price: 200,
    stock: 100,
  },

  {
    id: 'ot-cig',
    name: 'Cigarette (Per Piece)',
    category: '🚬 OTHER',
    price: 25,
    stock: 500,
  },
  {
    id: 'ot-hukka',
    name: 'Hukka (Various Flavours)',
    category: '🚬 OTHER',
    price: 500,
    stock: 20,
  },
];

// --- SOUND FEEDBACK ENGINE ---
const triggerSoundEffect = (variety = 'click') => {
  try {
    const context = new (window.AudioContext ||
      (window as any).webkitAudioContext)();
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.connect(gain);
    gain.connect(context.destination);

    if (variety === 'alert') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(330, context.currentTime);
      osc.frequency.setValueAtTime(440, context.currentTime + 0.15);
      gain.gain.setValueAtTime(0.15, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, context.currentTime + 0.4);
      osc.start();
      osc.stop(context.currentTime + 0.45);
    } else if (variety === 'success') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, context.currentTime);
      osc.frequency.setValueAtTime(659.25, context.currentTime + 0.1);
      osc.frequency.setValueAtTime(783.99, context.currentTime + 0.2);
      gain.gain.setValueAtTime(0.1, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, context.currentTime + 0.5);
      osc.start();
      osc.stop(context.currentTime + 0.5);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, context.currentTime);
      gain.gain.setValueAtTime(0.05, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, context.currentTime + 0.1);
      osc.start();
      osc.stop(context.currentTime + 0.12);
    }
  } catch (error) {
    // Avoid console warnings for un-interacted browsers
  }
};

export default function App() {
  // --- TAILWIND INJECTOR FOR STACKBLITZ PREVIEW SECURITY ---
  useEffect(() => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href =
      'https://cdn.jsdelivr.net/npm/tailwindcss@2.2.19/dist/tailwind.min.css';
    document.head.appendChild(link);
    return () => {
      document.head.removeChild(link);
    };
  }, []);

  // --- STATE HANDLERS ---
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(
    () => {
      return sessionStorage.getItem('admin_session') === 'true';
    }
  );
  const [currentViewMode, setCurrentViewMode] = useState<string>('customer');
  const [activeStaffSection, setActiveStaffSection] = useState<string>('pos');

  const [securityModalOpen, setSecurityModalOpen] = useState<boolean>(false);
  const [enteredPasscode, setEnteredPasscode] = useState<string>('');
  const [storedPasscode, setStoredPasscode] = useState<string>('1234');
  const [securityError, setSecurityError] = useState<string>('');

  const [toastMessage, setToastMessage] = useState<{
    msg: string;
    status: string;
  } | null>(null);
  const [confirmModal, setConfirmModal] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const [menuItems, setMenuItems] = useState<MenuItem[]>(INITIAL_MENU);
  const [orders, setOrders] = useState<Order[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [salesLogs, setSalesLogs] = useState<SalesLog[]>([]);
  const [loyaltyDatabase, setLoyaltyDatabase] = useState<
    Record<string, number>
  >({});
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState<string>('offline');

  const [activeCustomerTab, setActiveCustomerTab] = useState<string>('menu');
  const [tableNumber, setTableNumber] = useState<number>(() => {
    const params = new URLSearchParams(window.location.search);
    return parseInt(params.get('table') || '1') || 1;
  });
  const [customerSearchQuery, setCustomerSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] =
    useState<string>('☕ HOT COFFEE');
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  const [momoVariations, setMomoVariations] = useState<Record<string, string>>(
    {}
  );
  const [sekuwaVariations, setSekuwaVariations] = useState<
    Record<string, string>
  >({});

  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [checkedPoints, setCheckedPoints] = useState<number>(0);
  const [redeemPoints, setRedeemPoints] = useState<boolean>(false);
  const [checkoutPayment, setCheckoutPayment] = useState<string>('Cash');

  const [editingMenuItem, setEditingMenuItem] = useState<MenuItem | null>(null);
  const [newMenuItem, setNewMenuItem] = useState({
    name: '',
    category: '☕ HOT COFFEE',
    price: '',
    stock: '',
    options: '',
    optionPrices: '',
  });
  const [searchMenuEditorQuery, setSearchMenuEditorQuery] =
    useState<string>('');

  const [activePosTable, setActivePosTable] = useState<number>(1);
  const [quickPosSearch, setQuickPosSearch] = useState<string>('');
  const [quickPosCart, setQuickPosCart] = useState<any[]>([]);
  const [settlementOrder, setSettlementOrder] = useState<Order | null>(null);
  const [additionalDiscount, setAdditionalDiscount] = useState<number>(0);
  const [lastPrintedBill, setLastPrintedBill] = useState<any | null>(null);

  const orderCountHistoryRef = useRef<number>(0);

  const triggerToast = (msg: string, status = 'info') => {
    setToastMessage({ msg, status });
    setTimeout(() => setToastMessage(null), 3000);
  };

  // --- FIREBASE SYNC ENGINE EFFECT ---
  useEffect(() => {
    if (!isFirebaseConfigured) {
      const localMenu = localStorage.getItem(`${appId}_menu_v2`);
      const localOrders = localStorage.getItem(`${appId}_orders_v2`);
      const localNotif = localStorage.getItem(`${appId}_notifications_v2`);
      const localSales = localStorage.getItem(`${appId}_sales_v2`);
      const localLoyalty = localStorage.getItem(`${appId}_loyalty_v2`);
      const localConfig = localStorage.getItem(`${appId}_config_v2`);

      if (localMenu) setMenuItems(JSON.parse(localMenu));
      if (localOrders) setOrders(JSON.parse(localOrders));
      if (localNotif) setNotifications(JSON.parse(localNotif));
      if (localSales) setSalesLogs(JSON.parse(localSales));
      if (localLoyalty) setLoyaltyDatabase(JSON.parse(localLoyalty));
      if (localConfig)
        setStoredPasscode(JSON.parse(localConfig).passcode || '1234');
      setSyncStatus('local');
      return;
    }

    const initFirebaseConnection = async () => {
      try {
        if (globalAuthToken) {
          await signInWithCustomToken(auth, globalAuthToken);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error('Firebase auth process failed:', err);
      }
    };

    initFirebaseConnection();

    const unsubAuth = onAuthStateChanged(auth, (fUser) => {
      setCurrentUser(fUser);
      if (fUser) {
        setSyncStatus('connected');

        const ordersRef = collection(
          db,
          'artifacts',
          appId,
          'public',
          'data',
          'orders'
        );
        const unsubOrders = onSnapshot(ordersRef, (snapshot) => {
          const list: Order[] = [];
          snapshot.forEach((docSnap) => {
            list.push({ docId: docSnap.id, ...(docSnap.data() as Order) });
          });
          list.sort((a, b) => b.timestamp - a.timestamp);
          setOrders(list);

          if (list.length > orderCountHistoryRef.current) {
            const hasNewUnapproved = list.some(
              (o) =>
                o.status === 'Pending' &&
                !orders.find((prev) => prev.docId === o.docId)
            );
            if (hasNewUnapproved) {
              triggerSoundEffect('alert');
              triggerToast('New Customer Order Received!', 'alert');
            }
          }
          orderCountHistoryRef.current = list.length;
        });

        const settingsRef = doc(
          db,
          'artifacts',
          appId,
          'public',
          'data',
          'settings',
          'config'
        );
        const unsubSettings = onSnapshot(settingsRef, (docSnap) => {
          if (docSnap.exists()) {
            setStoredPasscode(docSnap.data().passcode || '1234');
          } else {
            setDoc(settingsRef, { passcode: '1234' });
          }
        });

        const menuCollRef = collection(
          db,
          'artifacts',
          appId,
          'public',
          'data',
          'inventory'
        );
        const unsubMenu = onSnapshot(menuCollRef, (snapshot) => {
          const items: MenuItem[] = [];
          snapshot.forEach((docSnap) => {
            items.push({ id: docSnap.id, ...(docSnap.data() as MenuItem) });
          });
          if (items.length > 0) {
            setMenuItems(items);
          } else {
            INITIAL_MENU.forEach(async (baseItem) => {
              await setDoc(
                doc(
                  db,
                  'artifacts',
                  appId,
                  'public',
                  'data',
                  'inventory',
                  baseItem.id
                ),
                baseItem
              );
            });
          }
        });

        const salesCollRef = collection(
          db,
          'artifacts',
          appId,
          'public',
          'data',
          'sales'
        );
        const unsubSales = onSnapshot(salesCollRef, (snapshot) => {
          const logs: SalesLog[] = [];
          snapshot.forEach((docSnap) => {
            logs.push({
              docId: docSnap.id,
              ...(docSnap.data() as SalesLog),
            } as any);
          });
          logs.sort((a, b) => b.timestamp - a.timestamp);
          setSalesLogs(logs);
        });

        const loyaltyCollRef = collection(
          db,
          'artifacts',
          appId,
          'public',
          'data',
          'loyalty'
        );
        const unsubLoyalty = onSnapshot(loyaltyCollRef, (snapshot) => {
          const dict: Record<string, number> = {};
          snapshot.forEach((docSnap) => {
            dict[docSnap.id] = docSnap.data().points;
          });
          setLoyaltyDatabase(dict);
        });

        return () => {
          unsubOrders();
          unsubSettings();
          unsubMenu();
          unsubSales();
          unsubLoyalty();
        };
      } else {
        setSyncStatus('offline');
      }
    });

    return () => unsubAuth();
  }, [currentUser]);

  // --- LOCAL PERSISTENCE LAYER ---
  const persistLocalData = (key: string, data: any) => {
    if (!isFirebaseConfigured) {
      localStorage.setItem(`${appId}_${key}_v2`, JSON.stringify(data));
    }
  };

  // --- PASSCODE LOGIN ---
  const handleVerifyPasscode = (e: React.FormEvent) => {
    e.preventDefault();
    if (enteredPasscode === storedPasscode) {
      setIsAdminAuthenticated(true);
      sessionStorage.setItem('admin_session', 'true');
      setSecurityModalOpen(false);
      setEnteredPasscode('');
      setSecurityError('');
      setCurrentViewMode('staff');
      triggerSoundEffect('success');
      triggerToast('Security authenticated. Access granted!', 'success');
    } else {
      setSecurityError('Incorrect access passcode. Please try again.');
      triggerSoundEffect('alert');
    }
  };

  const handleAdminLogout = () => {
    setConfirmModal({
      title: 'Log Out of Admin?',
      message:
        'This will lock the staff views. You must enter your passcode again to return.',
      onConfirm: () => {
        setIsAdminAuthenticated(false);
        sessionStorage.removeItem('admin_session');
        setCurrentViewMode('customer');
        setConfirmModal(null);
        triggerToast('Staff session logged out.', 'info');
      },
    });
  };

  const handleUpdatePasscode = async (newCode: string) => {
    if (!newCode || newCode.length < 4) {
      triggerToast('Passcode must be at least 4 characters!', 'error');
      return;
    }
    setStoredPasscode(newCode);
    persistLocalData('config', { passcode: newCode });
    if (isFirebaseConfigured && db) {
      try {
        await setDoc(
          doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'config'),
          { passcode: newCode }
        );
        triggerToast(
          'Passcode updated successfully inside Firebase!',
          'success'
        );
      } catch (err) {
        console.error(err);
      }
    } else {
      triggerToast('Local passcode changed!', 'success');
    }
  };

  // --- ORDER SUBMISSION ---
  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cartItems.length === 0) return;

    const structuredItems: OrderItem[] = cartItems.map((item) => {
      let optionSelected = 'Standard';
      let addCost = 0;
      if (item.category === '🥟 MOMO' && momoVariations[item.id]) {
        optionSelected = momoVariations[item.id];
        addCost = item.optionPrices?.[optionSelected] || 0;
      } else if (
        item.category === '🥩 SEKUWA & BBQ' &&
        sekuwaVariations[item.id]
      ) {
        optionSelected = sekuwaVariations[item.id];
        addCost = item.optionPrices?.[optionSelected] || 0;
      }

      const finalCost = item.price + addCost;
      return {
        id: item.id,
        name: item.name,
        category: item.category,
        qty: item.quantity,
        option: optionSelected,
        basePrice: item.price,
        finalPrice: finalCost,
        total: finalCost * item.quantity,
      };
    });

    const subtotal = structuredItems.reduce((acc, curr) => acc + curr.total, 0);
    const loyaltyPointsEarned = Math.floor(subtotal / 100);

    let loyaltyDiscount = 0;
    if (redeemPoints && customerPhone) {
      const storedPoints = loyaltyDatabase[customerPhone] || 0;
      loyaltyDiscount = Math.min(storedPoints, subtotal);
    }

    const orderId = crypto.randomUUID();
    const preparedOrder: Order = {
      orderId,
      tableNo: tableNumber,
      customerPhone: customerPhone || 'Walk-in',
      items: structuredItems,
      subtotal,
      loyaltyDiscount,
      tax: Math.round((subtotal - loyaltyDiscount) * 0.13),
      total: Math.round((subtotal - loyaltyDiscount) * 1.13),
      status: 'Pending',
      paymentStatus:
        checkoutPayment === 'Cash' ? 'Unpaid' : 'Pending Verification',
      paymentMethod: checkoutPayment,
      timestamp: Date.now(),
      timer: 0,
    };

    const updatedInventory = menuItems.map((menuItem) => {
      const ordered = structuredItems.find((oi) => oi.id === menuItem.id);
      if (ordered) {
        return {
          ...menuItem,
          stock: Math.max(0, menuItem.stock - ordered.qty),
        };
      }
      return menuItem;
    });

    if (isFirebaseConfigured && db) {
      try {
        await setDoc(
          doc(db, 'artifacts', appId, 'public', 'data', 'orders', orderId),
          preparedOrder
        );
        for (const item of updatedInventory) {
          await setDoc(
            doc(db, 'artifacts', appId, 'public', 'data', 'inventory', item.id),
            item
          );
        }
        if (customerPhone) {
          const currentPoints = loyaltyDatabase[customerPhone] || 0;
          const nextPoints = Math.max(
            0,
            currentPoints - loyaltyDiscount + loyaltyPointsEarned
          );
          await setDoc(
            doc(
              db,
              'artifacts',
              appId,
              'public',
              'data',
              'loyalty',
              customerPhone
            ),
            { points: nextPoints }
          );
        }
      } catch (err) {
        console.error('Order submission DB error:', err);
      }
    } else {
      const localUpdatedOrders = [preparedOrder, ...orders];
      setOrders(localUpdatedOrders);
      setMenuItems(updatedInventory);
      persistLocalData('orders', localUpdatedOrders);
      persistLocalData('inventory', updatedInventory);

      if (customerPhone) {
        const currentPoints = loyaltyDatabase[customerPhone] || 0;
        const nextPoints = Math.max(
          0,
          currentPoints - loyaltyDiscount + loyaltyPointsEarned
        );
        const updatedLoyalObj = {
          ...loyaltyDatabase,
          [customerPhone]: nextPoints,
        };
        setLoyaltyDatabase(updatedLoyalObj);
        persistLocalData('loyalty', updatedLoyalObj);
      }
    }

    const newNotif = {
      id: crypto.randomUUID(),
      message: `Table ${tableNumber} placed an order of रू. ${preparedOrder.total}`,
      time: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    const updatedNotifs = [newNotif, ...notifications].slice(0, 30);
    setNotifications(updatedNotifs);
    persistLocalData('notifications', updatedNotifs);

    setCartItems([]);
    setCustomerPhone('');
    setCheckedPoints(0);
    setRedeemPoints(false);
    triggerSoundEffect('success');
    triggerToast('Order Submitted Successfully!', 'success');
    setActiveCustomerTab('status');
  };

  // --- KITCHEN TICKETS PROGRESSION ---
  const handleUpdateStatus = async (orderId: string, nextStatus: string) => {
    const targetOrder = orders.find(
      (o) => o.orderId === orderId || o.docId === orderId
    );
    const identifier = targetOrder?.docId || orderId;

    if (isFirebaseConfigured && db) {
      try {
        await updateDoc(
          doc(db, 'artifacts', appId, 'public', 'data', 'orders', identifier),
          {
            status: nextStatus,
          }
        );
      } catch (err) {
        console.error('Failed to update status on DB:', err);
      }
    } else {
      const updated = orders.map((o) =>
        o.orderId === orderId ? { ...o, status: nextStatus } : o
      );
      setOrders(updated);
      persistLocalData('orders', updated);
    }

    triggerToast(`Order status marked as ${nextStatus}`, 'success');
    triggerSoundEffect();
  };

  // --- POS SETTLEMENT AND BILLING ---
  const handleSettleOrder = async (order: Order) => {
    const finalInvoiceId = `DBB-INV-${Date.now().toString().slice(-6)}`;
    const finalOrderState = {
      ...order,
      invoiceNo: finalInvoiceId,
      status: 'Completed',
      paymentStatus: 'Paid',
      completedAt: Date.now(),
    };

    const targetId = order.docId || order.orderId;

    if (isFirebaseConfigured && db) {
      try {
        await setDoc(
          doc(db, 'artifacts', appId, 'public', 'data', 'orders', targetId),
          finalOrderState
        );
        await setDoc(
          doc(
            db,
            'artifacts',
            appId,
            'public',
            'data',
            'sales',
            finalInvoiceId
          ),
          {
            invoiceNo: finalInvoiceId,
            tableNo: order.tableNo,
            total: Math.max(0, order.total - additionalDiscount),
            paymentMethod: order.paymentMethod,
            timestamp: Date.now(),
          }
        );
      } catch (err) {
        console.error('POS transaction logging error:', err);
      }
    } else {
      const updatedOrders = orders.map((o) =>
        o.orderId === order.orderId ? finalOrderState : o
      );
      setOrders(updatedOrders);
      persistLocalData('orders', updatedOrders);

      const localNewSale: SalesLog = {
        invoiceNo: finalInvoiceId,
        tableNo: order.tableNo,
        total: Math.max(0, order.total - additionalDiscount),
        paymentMethod: order.paymentMethod,
        timestamp: Date.now(),
      };
      const updatedSales = [localNewSale, ...salesLogs];
      setSalesLogs(updatedSales);
      persistLocalData('sales', updatedSales);
    }

    setLastPrintedBill({
      ...finalOrderState,
      discount: finalOrderState.loyaltyDiscount + additionalDiscount,
      total: Math.max(0, finalOrderState.total - additionalDiscount),
    });
    setSettlementOrder(null);
    setAdditionalDiscount(0);
    triggerSoundEffect('success');
    triggerToast(
      `Settle receipt generated for Invoice: ${finalInvoiceId}`,
      'success'
    );
  };

  // --- MENU CATALOG CONTROLLERS ---
  const handleAddMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMenuItem.name || !newMenuItem.price) {
      triggerToast('Please complete name and price inputs!', 'error');
      return;
    }

    const nextId = `custom-item-${Date.now()}`;
    const formattedItem: MenuItem = {
      id: nextId,
      name: newMenuItem.name,
      category: newMenuItem.category,
      price: parseFloat(newMenuItem.price),
      stock: parseInt(newMenuItem.stock) || 100,
      options: newMenuItem.options
        ? newMenuItem.options.split(',').map((s) => s.trim())
        : null,
      optionPrices: newMenuItem.optionPrices
        ? JSON.parse(newMenuItem.optionPrices)
        : null,
    };

    if (isFirebaseConfigured && db) {
      try {
        await setDoc(
          doc(db, 'artifacts', appId, 'public', 'data', 'inventory', nextId),
          formattedItem
        );
        triggerToast('New item published to menu database!', 'success');
      } catch (err) {
        console.error(err);
      }
    } else {
      const updated = [...menuItems, formattedItem];
      setMenuItems(updated);
      persistLocalData('inventory', updated);
      triggerToast('Menu item added locally!', 'success');
    }

    setNewMenuItem({
      name: '',
      category: '☕ HOT COFFEE',
      price: '',
      stock: '',
      options: '',
      optionPrices: '',
    });
  };

  const handleUpdateMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMenuItem || !editingMenuItem.name || !editingMenuItem.price) {
      triggerToast('Required fields missing!', 'error');
      return;
    }

    const updatedItem: MenuItem = {
      ...editingMenuItem,
      price: parseFloat(editingMenuItem.price as any),
      stock: parseInt(editingMenuItem.stock as any) || 0,
      options:
        typeof editingMenuItem.options === 'string' && editingMenuItem.options
          ? (editingMenuItem.options as string).split(',').map((s) => s.trim())
          : editingMenuItem.options,
      optionPrices:
        typeof editingMenuItem.optionPrices === 'string' &&
        editingMenuItem.optionPrices
          ? JSON.parse(editingMenuItem.optionPrices as string)
          : editingMenuItem.optionPrices,
    };

    if (isFirebaseConfigured && db) {
      try {
        await setDoc(
          doc(
            db,
            'artifacts',
            appId,
            'public',
            'data',
            'inventory',
            editingMenuItem.id
          ),
          updatedItem
        );
        triggerToast('Menu item changes synchronized!', 'success');
      } catch (err) {
        console.error(err);
      }
    } else {
      const updated = menuItems.map((item) =>
        item.id === editingMenuItem.id ? updatedItem : item
      );
      setMenuItems(updated);
      persistLocalData('inventory', updated);
      triggerToast('Updated locally!', 'success');
    }

    setEditingMenuItem(null);
  };

  const handleDeleteMenuItem = (itemId: string) => {
    setConfirmModal({
      title: 'Remove item permanently?',
      message:
        'This menu item will be deleted and can no longer be ordered by customers.',
      onConfirm: async () => {
        if (isFirebaseConfigured && db) {
          try {
            await deleteDoc(
              doc(db, 'artifacts', appId, 'public', 'data', 'inventory', itemId)
            );
          } catch (err) {
            console.error(err);
          }
        } else {
          const updated = menuItems.filter((i) => i.id !== itemId);
          setMenuItems(updated);
          persistLocalData('inventory', updated);
        }
        setConfirmModal(null);
        triggerToast('Item removed from menu.', 'info');
      },
    });
  };

  const handleWipeAndRestoreSeed = () => {
    setConfirmModal({
      title: 'Factory System Reset?',
      message:
        'This will wipe all transactions, custom menu edits, and restore default initial menu. Proceed with caution!',
      onConfirm: async () => {
        if (isFirebaseConfigured && db) {
          try {
            orders.forEach(async (ord) => {
              await deleteDoc(
                doc(
                  db,
                  'artifacts',
                  appId,
                  'public',
                  'data',
                  'orders',
                  ord.docId || ord.orderId
                )
              );
            });
            INITIAL_MENU.forEach(async (bItem) => {
              await setDoc(
                doc(
                  db,
                  'artifacts',
                  appId,
                  'public',
                  'data',
                  'inventory',
                  bItem.id
                ),
                bItem
              );
            });
            salesLogs.forEach(async (log: any) => {
              await deleteDoc(
                doc(
                  db,
                  'artifacts',
                  appId,
                  'public',
                  'data',
                  'sales',
                  log.docId || log.invoiceNo
                )
              );
            });
          } catch (err) {
            console.error(err);
          }
        } else {
          setMenuItems(INITIAL_MENU);
          setOrders([]);
          setSalesLogs([]);
          setNotifications([]);
          localStorage.removeItem(`${appId}_menu_v2`);
          localStorage.removeItem(`${appId}_orders_v2`);
          localStorage.removeItem(`${appId}_sales_v2`);
          localStorage.removeItem(`${appId}_notifications_v2`);
        }
        setConfirmModal(null);
        triggerToast('System factory values restored successfully.', 'success');
      },
    });
  };

  const addToCart = (item: MenuItem) => {
    const existing = cartItems.find((c) => c.id === item.id);
    if (existing) {
      setCartItems(
        cartItems.map((c) =>
          c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c
        )
      );
    } else {
      setCartItems([...cartItems, { ...item, quantity: 1 }]);
    }
    triggerSoundEffect();
    triggerToast(`${item.name} added to cart`, 'info');
  };

  const updateCartQuantity = (id: string, delta: number) => {
    const item = cartItems.find((c) => c.id === id);
    if (!item) return;
    const nextQty = item.quantity + delta;
    if (nextQty <= 0) {
      setCartItems(cartItems.filter((c) => c.id !== id));
    } else {
      setCartItems(
        cartItems.map((c) => (c.id === id ? { ...c, quantity: nextQty } : c))
      );
    }
    triggerSoundEffect();
  };

  const lookupLoyaltyPoints = () => {
    if (!customerPhone) return;
    const pts = loyaltyDatabase[customerPhone] || 0;
    setCheckedPoints(pts);
    triggerSoundEffect('success');
    triggerToast(`Customer loaded! Balance: ${pts} points`, 'success');
  };

  const activeCategories = Array.from(
    new Set(menuItems.map((item) => item.category))
  );
  const customerFilteredMenu = menuItems.filter((item) => {
    const matchCat = item.category === selectedCategory;
    const matchSearch = item.name
      .toLowerCase()
      .includes(customerSearchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  const activeOrdersCount = orders.filter(
    (o) => o.status !== 'Completed'
  ).length;
  const tableOrders = orders.filter(
    (o) => o.tableNo === tableNumber && o.status !== 'Completed'
  );

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans antialiased selection:bg-amber-500 selection:text-slate-950">
      {/* --- TOASTS --- */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50">
          <div
            className={`px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 border ${
              toastMessage.status === 'success'
                ? 'bg-emerald-950 border-emerald-500/30 text-emerald-300'
                : toastMessage.status === 'alert'
                ? 'bg-rose-950 border-rose-500/30 text-rose-300'
                : 'bg-slate-950 border-slate-800 text-slate-300'
            }`}
          >
            <Bell className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-semibold">{toastMessage.msg}</span>
          </div>
        </div>
      )}

      {/* --- CONFIRM DIALOG --- */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-880 rounded-2xl max-w-sm w-full p-6 space-y-4">
            <div className="flex gap-3 items-start">
              <div className="p-2 bg-amber-500/10 text-amber-400 rounded-xl">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-white text-base">
                  {confirmModal.title}
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  {confirmModal.message}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-lg transition"
              >
                No, Cancel
              </button>
              <button
                onClick={confirmModal.onConfirm}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-lg transition"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- SECURITY LOGIN MODAL --- */}
      {securityModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-sm w-full p-6 space-y-6">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 bg-amber-500/10 text-amber-500 rounded-full flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6 animate-pulse" />
              </div>
              <h3 className="font-bold text-lg text-white">
                Staff/Admin Entrance
              </h3>
              <p className="text-xs text-slate-400">
                Please provide your authorized system passcode.
              </p>
            </div>

            <form onSubmit={handleVerifyPasscode} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">
                  Passcode
                </label>
                <input
                  type="password"
                  placeholder="••••"
                  value={enteredPasscode}
                  onChange={(e) => setEnteredPasscode(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-center tracking-widest text-lg font-bold text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  autoFocus
                />
              </div>

              {securityError && (
                <p className="text-xs text-rose-400 font-bold text-center">
                  {securityError}
                </p>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSecurityModalOpen(false);
                    setEnteredPasscode('');
                    setSecurityError('');
                  }}
                  className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl transition"
                >
                  Authenticate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MAIN HEADER STRIP --- */}
      <header className="bg-slate-950 border-b border-slate-800/80 sticky top-0 z-35">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500 text-slate-950 rounded-2xl shadow-lg shadow-amber-500/10">
              <Coffee className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h1 className="text-lg font-black text-white flex items-center gap-2">
                Dhulikhel Beans & Brew
                <span className="text-[10px] bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                  Smart POS
                </span>
              </h1>
              <p className="text-[10px] text-slate-400">
                Hospital Chowk, Dhulikhel-05, Kavre, Nepal | Phone: 9709133455
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`text-[10px] inline-flex items-center gap-1.5 px-3 py-1 rounded-full border ${
                syncStatus === 'connected'
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  : syncStatus === 'local'
                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                  : 'bg-slate-880 text-slate-400 border-slate-700'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  syncStatus === 'connected'
                    ? 'bg-emerald-400 animate-ping'
                    : 'bg-amber-400'
                }`}
              ></span>
              {syncStatus === 'connected'
                ? 'Cloud Sync Active'
                : 'Local Storage Sandbox'}
            </span>

            {isAdminAuthenticated ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setCurrentViewMode(
                      currentViewMode === 'customer' ? 'staff' : 'customer'
                    );
                    triggerSoundEffect();
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition ${
                    currentViewMode === 'staff'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {currentViewMode === 'staff' ? (
                    <Smartphone className="w-3.5 h-3.5" />
                  ) : (
                    <Monitor className="w-3.5 h-3.5" />
                  )}
                  {currentViewMode === 'staff'
                    ? 'Go Customer Mode'
                    : 'Go Staff Terminal'}
                </button>
                <button
                  onClick={handleAdminLogout}
                  className="p-1.5 bg-rose-950/60 border border-rose-500/20 text-rose-400 rounded-xl hover:bg-rose-900 transition"
                  title="Lock Session"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setSecurityModalOpen(true)}
                className="bg-slate-850 hover:bg-slate-800 border border-slate-800 text-slate-300 px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
              >
                <Lock className="w-3.5 h-3.5 text-amber-500" />
                Staff Gateway
              </button>
            )}
          </div>
        </div>
      </header>

      {/* --- VIEW MODE: CUSTOMER PORTAL --- */}
      {currentViewMode === 'customer' && (
        <div className="flex-1 max-w-7xl w-full mx-auto p-4 flex flex-col md:flex-row gap-6">
          <div className="flex-1 space-y-6">
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-850 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-base font-extrabold text-white">
                  Table QR Order Panel
                </h2>
                <p className="text-xs text-slate-400">
                  Ready to accept orders instantly on Table {tableNumber}
                </p>
              </div>
              <div className="flex items-center gap-2 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-black px-2">
                  Select Table:
                </span>
                <select
                  value={tableNumber}
                  onChange={(e) => {
                    setTableNumber(parseInt(e.target.value));
                    triggerSoundEffect();
                  }}
                  className="bg-slate-950 border border-slate-700 rounded-lg text-amber-400 font-bold px-3 py-1 focus:outline-none"
                >
                  {[...Array(10)].map((_, i) => (
                    <option key={i + 1} value={i + 1}>
                      Table {i + 1}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex border-b border-slate-800 gap-6">
              <button
                onClick={() => setActiveCustomerTab('menu')}
                className={`pb-3 text-xs font-black uppercase tracking-wider border-b-2 transition ${
                  activeCustomerTab === 'menu'
                    ? 'border-amber-500 text-amber-400'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                Menu Options
              </button>
              <button
                onClick={() => setActiveCustomerTab('status')}
                className={`pb-3 text-xs font-black uppercase tracking-wider border-b-2 transition flex items-center gap-2 ${
                  activeCustomerTab === 'status'
                    ? 'border-amber-500 text-amber-400'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                Track Your Orders
                {tableOrders.length > 0 && (
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
                )}
              </button>
            </div>

            {activeCustomerTab === 'menu' && (
              <div className="space-y-6">
                <div className="space-y-4">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                    <input
                      type="text"
                      placeholder="Search items by name..."
                      value={customerSearchQuery}
                      onChange={(e) => setCustomerSearchQuery(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>

                  <div className="flex gap-2 overflow-x-auto pb-2">
                    {activeCategories.map((cat) => (
                      <button
                        key={cat}
                        onClick={() => {
                          setSelectedCategory(cat);
                          triggerSoundEffect();
                        }}
                        className={`px-4 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider shrink-0 border transition-all ${
                          selectedCategory === cat
                            ? 'bg-amber-500 border-amber-500 text-slate-950 shadow-lg'
                            : 'bg-slate-950 border-slate-850 text-slate-400 hover:text-white hover:bg-slate-900'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {customerFilteredMenu.map((item) => (
                    <div
                      key={item.id}
                      className="bg-slate-950 p-4 rounded-xl border border-slate-850 flex flex-col justify-between gap-4 hover:border-slate-800 transition"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <h3 className="font-bold text-white text-sm">
                            {item.name}
                          </h3>
                          <span className="inline-block bg-slate-900 border border-slate-850 px-2 py-0.5 rounded text-[9px] font-semibold text-slate-500 mt-1">
                            {item.category}
                          </span>
                        </div>
                        <span className="text-amber-400 font-extrabold text-sm">
                          रू. {item.price}
                        </span>
                      </div>

                      {item.options && (
                        <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-850">
                          <span className="text-[9px] text-slate-500 font-bold block mb-1">
                            Select Customization:
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {item.options.map((opt) => {
                              const isMomo = item.category === '🥟 MOMO';
                              const currentSelected = isMomo
                                ? momoVariations[item.id] || 'Steam'
                                : sekuwaVariations[item.id] || '250g';
                              const active = currentSelected === opt;

                              return (
                                <button
                                  key={opt}
                                  onClick={() => {
                                    if (isMomo) {
                                      setMomoVariations({
                                        ...momoVariations,
                                        [item.id]: opt,
                                      });
                                    } else {
                                      setSekuwaVariations({
                                        ...sekuwaVariations,
                                        [item.id]: opt,
                                      });
                                    }
                                    triggerSoundEffect();
                                  }}
                                  className={`px-2 py-1 rounded text-[10px] font-bold border transition ${
                                    active
                                      ? 'bg-amber-500/10 border-amber-500 text-amber-400'
                                      : 'bg-slate-950 border-slate-850 text-slate-500 hover:text-slate-300'
                                  }`}
                                >
                                  {opt} (+रू. {item.optionPrices?.[opt] || 0})
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div className="flex justify-between items-center border-t border-slate-900 pt-3">
                        <span className="text-indent text-xs text-emerald-500 font-medium">
                          In-Stock
                        </span>
                        <button
                          onClick={() => addToCart(item)}
                          className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-3.5 py-1.5 rounded-lg text-xs font-black flex items-center gap-1 shadow-md"
                        >
                          <Plus className="w-3 h-3" /> Add to Order
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeCustomerTab === 'status' && (
              <div className="space-y-4">
                <h3 className="font-extrabold text-white text-base">
                  Your Active Table Bills
                </h3>

                {tableOrders.length === 0 ? (
                  <div className="bg-slate-950 p-8 rounded-2xl border border-slate-850 text-center text-slate-500 space-y-2">
                    <CheckSquare className="w-8 h-8 text-slate-700 mx-auto" />
                    <p className="text-xs">
                      No active orders placed for Table {tableNumber}.
                    </p>
                  </div>
                ) : (
                  tableOrders.map((ord, idx) => (
                    <div
                      key={idx}
                      className="bg-slate-950 p-5 rounded-2xl border border-slate-850 space-y-4"
                    >
                      <div className="flex justify-between items-center border-b border-slate-900 pb-3">
                        <div>
                          <span className="text-[9px] text-slate-400 font-bold uppercase block tracking-wider">
                            Order ID Code
                          </span>
                          <span className="font-mono text-xs font-bold text-amber-400">
                            #{(ord.orderId || ord.docId || '').slice(0, 8)}
                          </span>
                        </div>
                        <div className="text-right">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-bold uppercase tracking-wider ${
                              ord.status === 'Pending'
                                ? 'bg-amber-500/10 text-amber-400'
                                : ord.status === 'Preparing'
                                ? 'bg-indigo-500/10 text-indigo-400 animate-pulse'
                                : 'bg-emerald-500/10 text-emerald-400'
                            }`}
                          >
                            {ord.status}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        {ord.items.map((i, k) => (
                          <div
                            key={k}
                            className="flex justify-between text-xs text-slate-300"
                          >
                            <span>
                              <strong className="text-white">{i.qty}x</strong>{' '}
                              {i.name} ({i.option})
                            </span>
                            <span>रू. {i.total}</span>
                          </div>
                        ))}
                      </div>

                      <div className="border-t border-slate-900 pt-3 flex justify-between items-center text-xs">
                        <span className="text-slate-500">
                          Method: {ord.paymentMethod} ({ord.paymentStatus})
                        </span>
                        <span className="font-extrabold text-white">
                          Total: रू. {ord.total}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="w-full md:w-80 space-y-6 shrink-0">
            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-850 space-y-4 sticky top-24">
              <h3 className="font-black text-white text-base flex items-center gap-2 border-b border-slate-900 pb-3">
                <Utensils className="w-5 h-5 text-amber-500" />
                Current Basket
              </h3>

              {cartItems.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">
                  Your order basket is empty. Select options to start!
                </p>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {cartItems.map((item) => {
                      const isMomo = item.category === '🥟 MOMO';
                      const varName = isMomo
                        ? momoVariations[item.id] || 'Steam'
                        : sekuwaVariations[item.id] || '250g';
                      const extra = item.optionPrices?.[varName] || 0;
                      const singleTotal = (item.price + extra) * item.quantity;

                      return (
                        <div
                          key={item.id}
                          className="bg-slate-900 p-2.5 rounded-xl border border-slate-850 flex items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <h4 className="font-bold text-white">
                              {item.name}
                            </h4>
                            <span className="text-[10px] text-slate-400 font-medium block">
                              ({varName})
                            </span>
                            <span className="text-amber-400 font-extrabold block mt-1">
                              रू. {singleTotal}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => updateCartQuantity(item.id, -1)}
                              className="p-1 bg-slate-950 rounded text-slate-400 hover:text-white"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="font-bold text-white text-xs">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => updateCartQuantity(item.id, 1)}
                              className="p-1 bg-slate-950 rounded text-slate-400 hover:text-white"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="space-y-2 pt-3 border-t border-slate-900">
                    <label className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">
                      Loyalty Profile Setup
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        placeholder="Customer Phone"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 focus:outline-none text-xs flex-1 text-white"
                      />
                      <button
                        type="button"
                        onClick={lookupLoyaltyPoints}
                        className="bg-slate-800 text-slate-300 text-xs px-2 py-1.5 rounded-lg font-bold"
                      >
                        Load
                      </button>
                    </div>
                    {checkedPoints > 0 && (
                      <div className="flex justify-between items-center bg-amber-500/10 border border-amber-500/20 p-2 rounded-lg text-[10px]">
                        <span className="text-amber-400">
                          Available: <strong>{checkedPoints} points</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => setRedeemPoints(!redeemPoints)}
                          className={`px-2 py-0.5 rounded font-black uppercase ${
                            redeemPoints
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-slate-800 text-amber-500'
                          }`}
                        >
                          {redeemPoints ? 'Redeemed' : 'Redeem'}
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1 pt-3 border-t border-slate-900 text-xs">
                    <div className="flex justify-between text-slate-400">
                      <span>Subtotal</span>
                      <span>
                        रू.{' '}
                        {cartItems.reduce((acc, item) => {
                          const isMomo = item.category === '🥟 MOMO';
                          const varName = isMomo
                            ? momoVariations[item.id] || 'Steam'
                            : sekuwaVariations[item.id] || '250g';
                          const extra = item.optionPrices?.[varName] || 0;
                          return acc + (item.price + extra) * item.quantity;
                        }, 0)}
                      </span>
                    </div>
                    {redeemPoints && (
                      <div className="flex justify-between text-emerald-400">
                        <span>Loyalty Point Discount</span>
                        <span>
                          - रू.{' '}
                          {Math.min(
                            checkedPoints,
                            cartItems.reduce((acc, item) => {
                              const isMomo = item.category === '🥟 MOMO';
                              const varName = isMomo
                                ? momoVariations[item.id] || 'Steam'
                                : sekuwaVariations[item.id] || '250g';
                              const extra = item.optionPrices?.[varName] || 0;
                              return acc + (item.price + extra) * item.quantity;
                            }, 0)
                          )}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-slate-400">
                      <span>VAT 13%</span>
                      <span>Calculated on checkout</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-900 space-y-2">
                    <label className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">
                      Select Settlement
                    </label>
                    <div className="grid grid-cols-3 gap-1">
                      {['Cash', 'eSewa QR', 'Fonepay QR'].map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setCheckoutPayment(opt);
                            triggerSoundEffect();
                          }}
                          className={`py-1.5 rounded-lg text-[9px] font-bold border transition ${
                            checkoutPayment === opt
                              ? 'bg-amber-500 border-amber-500 text-slate-950'
                              : 'bg-slate-900 border-slate-850 text-slate-500 hover:text-white'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>

                    {checkoutPayment !== 'Cash' && (
                      <div className="bg-slate-900 p-3 rounded-xl border border-slate-850 text-center space-y-1.5">
                        <div className="w-24 h-24 bg-white p-1 rounded-lg mx-auto flex items-center justify-center">
                          <svg className="w-full h-full" viewBox="0 0 100 100">
                            <path
                              d="M5 5h30v30H5zm40 0h10v10H45zm15 0h35v35H60zM15 15h10v10H15zm55 0h10v10H70zM5 45h10v10H5zm20 0h10v10H25zm15 0h10v10H40zm15 0h15v15H55zm20 0h20v10H75zM5 60h35v35H5zm10 10h10v10H15zm35 5h10v15H50zm15 0h10v10H65zm15 5h15v15H80z"
                              fill={
                                checkoutPayment === 'eSewa QR'
                                  ? '#60bb46'
                                  : '#d2232a'
                              }
                            />
                          </svg>
                        </div>
                        <span className="text-[9px] text-slate-500 font-bold block uppercase">
                          Scan to settle using {checkoutPayment}
                        </span>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={handlePlaceOrder}
                    className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black uppercase tracking-wider rounded-xl transition shadow-lg"
                  >
                    Send to Kitchen
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- VIEW MODE: STAFF TERMINAL --- */}
      {currentViewMode === 'staff' && (
        <div className="flex-1 max-w-7xl w-full mx-auto p-4 space-y-6">
          <div className="flex bg-slate-950 p-1.5 rounded-2xl border border-slate-850 gap-1 overflow-x-auto">
            {[
              { id: 'pos', label: 'Cashier POS & Settle', icon: Monitor },
              { id: 'orders', label: 'KOT Screen & Tracker', icon: Clock },
              { id: 'menu', label: 'Menu Option Editor', icon: Edit3 },
              {
                id: 'analytics',
                label: 'Sales Reports & Dashboard',
                icon: BarChart3,
              },
              { id: 'config', label: 'System Configuration', icon: Settings },
            ].map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeStaffSection === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveStaffSection(tab.id);
                    triggerSoundEffect();
                  }}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition shrink-0 ${
                    isSelected
                      ? 'bg-amber-500 text-slate-950 shadow-md'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* POS SECTION */}
          {activeStaffSection === 'pos' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                <div className="bg-slate-950 p-5 rounded-2xl border border-slate-850 space-y-4">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                      <h3 className="font-bold text-white text-base">
                        Quick Walk-In Orders
                      </h3>
                      <p className="text-xs text-slate-400">
                        Add custom orders directly from Cashier screen.
                      </p>
                    </div>

                    <div className="flex gap-2 w-full sm:w-auto">
                      <select
                        value={activePosTable}
                        onChange={(e) =>
                          setActivePosTable(parseInt(e.target.value))
                        }
                        className="bg-slate-900 border border-slate-800 text-xs rounded-xl px-2.5 py-2 text-white focus:outline-none"
                      >
                        {[...Array(10)].map((_, i) => (
                          <option key={i + 1} value={i + 1}>
                            Table {i + 1}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        placeholder="Quick item search..."
                        value={quickPosSearch}
                        onChange={(e) => setQuickPosSearch(e.target.value)}
                        className="bg-slate-900 border border-slate-800 text-xs rounded-xl px-3.5 py-2 text-white focus:outline-none flex-1"
                      />
                    </div>
                  </div>

                  {quickPosSearch && (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-40 overflow-y-auto pr-1">
                      {menuItems
                        .filter((i) =>
                          i.name
                            .toLowerCase()
                            .includes(quickPosSearch.toLowerCase())
                        )
                        .slice(0, 6)
                        .map((item) => (
                          <button
                            key={item.id}
                            onClick={() => {
                              const existing = quickPosCart.find(
                                (q) => q.id === item.id
                              );
                              if (existing) {
                                setQuickPosCart(
                                  quickPosCart.map((q) =>
                                    q.id === item.id
                                      ? { ...q, qty: q.qty + 1 }
                                      : q
                                  )
                                );
                              } else {
                                setQuickPosCart([
                                  ...quickPosCart,
                                  { ...item, qty: 1 },
                                ]);
                              }
                              triggerSoundEffect();
                            }}
                            className="bg-slate-900 p-2.5 rounded-xl border border-slate-800 hover:border-slate-700 transition text-left"
                          >
                            <span className="font-bold text-white text-xs block truncate">
                              {item.name}
                            </span>
                            <span className="text-amber-400 font-extrabold text-xs block mt-1">
                              रू. {item.price}
                            </span>
                          </button>
                        ))}
                    </div>
                  )}

                  {quickPosCart.length > 0 && (
                    <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 space-y-3">
                      <div className="flex justify-between items-center text-xs text-slate-400">
                        <span>Staff Basket (Table {activePosTable})</span>
                        <button
                          onClick={() => setQuickPosCart([])}
                          className="text-rose-400 hover:underline"
                        >
                          Clear POS Cart
                        </button>
                      </div>

                      <div className="space-y-1">
                        {quickPosCart.map((it, idx) => (
                          <div
                            key={idx}
                            className="flex justify-between text-xs text-slate-300"
                          >
                            <span>
                              {it.qty}x {it.name}
                            </span>
                            <span>रू. {it.price * it.qty}</span>
                          </div>
                        ))}
                      </div>

                      <div className="flex justify-end pt-2 border-t border-slate-800">
                        <button
                          onClick={async () => {
                            const subtotal = quickPosCart.reduce(
                              (sum, item) => sum + item.price * item.qty,
                              0
                            );
                            const orderId = crypto.randomUUID();
                            const newOrderObj: Order = {
                              orderId,
                              tableNo: activePosTable,
                              customerPhone: 'Walk-in',
                              items: quickPosCart.map((c) => ({
                                id: c.id,
                                name: c.name,
                                category: c.category,
                                qty: c.qty,
                                option: 'Standard',
                                basePrice: c.price,
                                finalPrice: c.price,
                                total: c.price * c.qty,
                              })),
                              subtotal,
                              loyaltyDiscount: 0,
                              tax: Math.round(subtotal * 0.13),
                              total: Math.round(subtotal * 1.13),
                              status: 'Pending',
                              paymentStatus: 'Unpaid',
                              paymentMethod: 'Cash',
                              timestamp: Date.now(),
                            };

                            if (isFirebaseConfigured && db) {
                              try {
                                await setDoc(
                                  doc(
                                    db,
                                    'artifacts',
                                    appId,
                                    'public',
                                    'data',
                                    'orders',
                                    orderId
                                  ),
                                  newOrderObj
                                );
                              } catch (e) {
                                console.error(e);
                              }
                            } else {
                              const updated = [newOrderObj, ...orders];
                              setOrders(updated);
                              persistLocalData('orders', updated);
                            }

                            setQuickPosCart([]);
                            triggerToast('Walk-in order processed!', 'success');
                            triggerSoundEffect('success');
                          }}
                          className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px] uppercase px-4 py-2 rounded-lg transition"
                        >
                          Submit Direct Bill
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="bg-slate-950 p-5 rounded-2xl border border-slate-850 space-y-4">
                  <h3 className="font-bold text-white text-base">
                    Unsettled Active Tables
                  </h3>

                  {orders.filter((o) => o.status !== 'Completed').length ===
                  0 ? (
                    <p className="text-slate-500 text-xs py-4 text-center">
                      No active tickets awaiting checkout.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {orders
                        .filter((o) => o.status !== 'Completed')
                        .map((order) => (
                          <div
                            key={order.orderId || order.docId}
                            className="bg-slate-900 p-4 rounded-xl border border-slate-800 flex flex-col justify-between gap-4"
                          >
                            <div className="flex justify-between items-start">
                              <div>
                                <span className="text-[10px] text-amber-400 font-bold uppercase">
                                  Table {order.tableNo}
                                </span>
                                <h4 className="font-mono text-xs text-slate-400 mt-0.5">
                                  #
                                  {(order.orderId || order.docId || '').slice(
                                    0,
                                    8
                                  )}
                                </h4>
                              </div>
                              <span className="text-sm font-black text-white">
                                रू. {order.total}
                              </span>
                            </div>

                            <div className="text-xs text-slate-400 space-y-1">
                              {order.items.map((it, idx) => (
                                <div key={idx} className="truncate">
                                  {it.qty}x {it.name} ({it.option})
                                </div>
                              ))}
                            </div>

                            <div className="pt-3 border-t border-slate-850 flex items-center justify-between gap-2">
                              <span className="bg-slate-950 px-2.5 py-0.5 rounded text-[9px] font-bold text-slate-500 uppercase">
                                {order.status}
                              </span>
                              <button
                                onClick={() => {
                                  setSettlementOrder(order);
                                  triggerSoundEffect();
                                }}
                                className="bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black uppercase px-3 py-1.5 rounded-lg transition"
                              >
                                Settle Bill
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-6">
                {settlementOrder && (
                  <div className="bg-slate-950 p-5 rounded-2xl border border-amber-500 space-y-4">
                    <h3 className="font-bold text-white text-base flex items-center gap-2">
                      <DollarSign className="text-amber-500" />
                      Invoice Calculator
                    </h3>

                    <div className="text-xs text-slate-300 space-y-2 pb-3 border-b border-slate-900">
                      <div className="flex justify-between">
                        <span>Table Settle</span>
                        <strong className="text-white">
                          Table {settlementOrder.tableNo}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Items Subtotal</span>
                        <span>रू. {settlementOrder.subtotal}</span>
                      </div>
                      {settlementOrder.loyaltyDiscount > 0 && (
                        <div className="flex justify-between text-emerald-400 font-medium">
                          <span>Loyalty points</span>
                          <span>-रू. {settlementOrder.loyaltyDiscount}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span>Govt VAT (13%)</span>
                        <span>रू. {settlementOrder.tax}</span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">
                        Manual Cashier Discount (रू.)
                      </label>
                      <input
                        type="number"
                        placeholder="0"
                        value={additionalDiscount || ''}
                        onChange={(e) =>
                          setAdditionalDiscount(parseInt(e.target.value) || 0)
                        }
                        className="w-full bg-slate-900 border border-slate-800 text-xs rounded-xl px-3 py-2 text-white focus:outline-none"
                      />
                    </div>

                    <div className="flex justify-between text-base font-black text-white pt-2 border-t border-slate-900">
                      <span>Grand Total</span>
                      <span className="text-amber-400">
                        रू.{' '}
                        {Math.max(
                          0,
                          settlementOrder.total - additionalDiscount
                        )}
                      </span>
                    </div>

                    <div className="flex gap-2 pt-2">
                      <button
                        onClick={() => setSettlementOrder(null)}
                        className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleSettleOrder(settlementOrder)}
                        className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl transition"
                      >
                        Confirm Cash
                      </button>
                    </div>
                  </div>
                )}

                {lastPrintedBill ? (
                  <div className="space-y-3">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-extrabold uppercase tracking-wider text-slate-500">
                        XPrinter 80mm Stream
                      </span>
                      <button
                        onClick={() => window.print()}
                        className="bg-slate-850 hover:bg-slate-800 text-slate-300 font-extrabold px-3 py-1.5 rounded-lg border border-slate-850 transition"
                      >
                        Print Paper
                      </button>
                    </div>

                    <div className="bg-white text-slate-950 p-6 rounded-lg font-mono text-xs shadow-2xl space-y-4 max-w-sm mx-auto border border-slate-200">
                      <div className="text-center space-y-1">
                        <h4 className="font-black text-sm tracking-tighter uppercase">
                          Dhulikhel Beans & Brew
                        </h4>
                        <p className="text-[10px] leading-tight">
                          Hospital Chowk, Dhulikhel-05, Kavre
                        </p>
                        <p className="text-[10px]">
                          PAN: 17799203338 | VAT: 910087000
                        </p>
                        <p className="text-[10px]">Phone: 9709133455</p>
                      </div>

                      <div className="border-t border-dashed border-slate-400 my-2"></div>

                      <div className="text-[10px] space-y-0.5">
                        <div>Invoice: {lastPrintedBill.invoiceNo}</div>
                        <div>
                          Date:{' '}
                          {new Date(
                            lastPrintedBill.timestamp
                          ).toLocaleDateString()}
                        </div>
                        <div>
                          Time:{' '}
                          {new Date(
                            lastPrintedBill.timestamp
                          ).toLocaleTimeString()}
                        </div>
                        <div>Table: {lastPrintedBill.tableNo}</div>
                      </div>

                      <div className="border-t border-dashed border-slate-400 my-2"></div>

                      <div className="grid grid-cols-12 font-bold text-[10px] border-b border-dashed border-slate-400 pb-1 mb-1">
                        <div className="col-span-6">Item</div>
                        <div className="col-span-2 text-center">Qty</div>
                        <div className="col-span-4 text-right">Amount</div>
                      </div>

                      <div className="space-y-1 text-[10px]">
                        {lastPrintedBill.items.map((item: any, i: number) => (
                          <div key={i} className="grid grid-cols-12">
                            <div className="col-span-6 truncate">
                              {item.name} ({item.option})
                            </div>
                            <div className="col-span-2 text-center">
                              {item.qty}
                            </div>
                            <div className="col-span-4 text-right">
                              रू. {item.total}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="border-t border-dashed border-slate-400 my-2 pt-2 space-y-0.5 text-[10px] font-bold">
                        <div className="flex justify-between">
                          <span>Subtotal:</span>
                          <span>रू. {lastPrintedBill.subtotal}</span>
                        </div>
                        {lastPrintedBill.discount > 0 && (
                          <div className="flex justify-between">
                            <span>Discount:</span>
                            <span>-रू. {lastPrintedBill.discount}</span>
                          </div>
                        )}
                        <div className="flex justify-between">
                          <span>VAT (13%):</span>
                          <span>रू. {lastPrintedBill.tax}</span>
                        </div>
                        <div className="flex justify-between text-xs pt-1.5 border-t border-slate-400">
                          <span>GRAND TOTAL:</span>
                          <span>रू. {lastPrintedBill.total}</span>
                        </div>
                      </div>

                      <div className="border-t border-dashed border-slate-400 my-2"></div>

                      <div className="text-center text-[10px] leading-relaxed">
                        <p>Method: {lastPrintedBill.paymentMethod}</p>
                        <p className="font-extrabold tracking-tight mt-1">
                          Thank you ☕ Visit Again
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-slate-500 text-xs text-center py-6">
                    No receipt generated. Settle an active table order above to
                    load receipt.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* KOT TRACKER SECTION */}
          {activeStaffSection === 'orders' && (
            <div className="space-y-6">
              <div className="bg-slate-950 p-6 rounded-2xl border border-slate-850">
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h3 className="font-extrabold text-white text-lg">
                      Kitchen Display Tickets (KOT)
                    </h3>
                    <p className="text-xs text-slate-400">
                      Instant kitchen queue status for kitchen team preparation.
                    </p>
                  </div>
                  <span className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5">
                    <span className="w-2 h-2 bg-indigo-500 rounded-full animate-ping"></span>
                    Queue Active ({activeOrdersCount} Tables)
                  </span>
                </div>

                {orders.filter((o) => o.status !== 'Completed').length === 0 ? (
                  <div className="py-16 text-center text-slate-500">
                    <CheckSquare className="w-12 h-12 text-slate-700 mx-auto mb-3" />
                    <p className="font-bold text-slate-400">
                      All kitchen tickets cleared!
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {orders
                      .filter((o) => o.status !== 'Completed')
                      .map((order) => {
                        const criticalTime = (order.timer || 0) >= 15;
                        return (
                          <div
                            key={order.orderId || order.docId}
                            className={`bg-slate-900 rounded-2xl border overflow-hidden flex flex-col justify-between ${
                              criticalTime
                                ? 'border-rose-500 shadow-xl'
                                : 'border-slate-800'
                            }`}
                          >
                            <div className="bg-slate-950 p-4 border-b border-slate-800 flex justify-between items-center">
                              <div>
                                <span className="text-[10px] text-slate-500 font-bold block uppercase">
                                  Table ID
                                </span>
                                <span className="text-lg font-black text-white">
                                  Table {order.tableNo}
                                </span>
                              </div>
                              <span
                                className={`text-xs px-2.5 py-1 rounded-full font-bold uppercase ${
                                  order.status === 'Pending'
                                    ? 'bg-amber-500/10 text-amber-400'
                                    : 'bg-indigo-500/10 text-indigo-400'
                                }`}
                              >
                                {order.status}
                              </span>
                            </div>

                            <div className="p-4 flex-1 space-y-3">
                              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">
                                Kitchen Items
                              </span>
                              <div className="space-y-1.5">
                                {order.items.map((it, idx) => (
                                  <div
                                    key={idx}
                                    className="text-xs text-slate-300"
                                  >
                                    <span className="text-amber-400 font-black mr-2">
                                      {it.qty}x
                                    </span>
                                    <span className="font-bold text-white">
                                      {it.name}
                                    </span>
                                    <span className="text-[10px] text-slate-500 italic block ml-6">
                                      Option: {it.option}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div className="p-4 bg-slate-950 border-t border-slate-850 flex items-center justify-between">
                              <span className="text-[11px] text-slate-400 font-semibold">
                                Time: {order.timer || 0} mins elapsed
                              </span>
                              <div className="flex gap-1.5">
                                {order.status === 'Pending' ? (
                                  <button
                                    onClick={() =>
                                      handleUpdateStatus(
                                        order.docId || order.orderId,
                                        'Preparing'
                                      )
                                    }
                                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-[10px] uppercase px-3 py-1.5 rounded-lg transition"
                                  >
                                    Start Cooking
                                  </button>
                                ) : order.status === 'Preparing' ? (
                                  <button
                                    onClick={() =>
                                      handleUpdateStatus(
                                        order.docId || order.orderId,
                                        'Served'
                                      )
                                    }
                                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[10px] uppercase px-3 py-1.5 rounded-lg transition"
                                  >
                                    Ready to Serve
                                  </button>
                                ) : (
                                  <span className="text-[10px] text-emerald-400 font-bold">
                                    Served - Bill Awaiting
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* MENU EDITOR SECTION */}
          {activeStaffSection === 'menu' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="bg-slate-950 p-5 rounded-2xl border border-slate-850 space-y-4">
                  <h3 className="font-bold text-white text-base flex items-center gap-2">
                    <PlusCircle className="text-amber-400" />
                    Publish New Item
                  </h3>

                  <form
                    onSubmit={handleAddMenuItem}
                    className="space-y-4 text-xs"
                  >
                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">
                        Item Title
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Garlic Naan"
                        value={newMenuItem.name}
                        onChange={(e) =>
                          setNewMenuItem({
                            ...newMenuItem,
                            name: e.target.value,
                          })
                        }
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2.5 focus:outline-none text-white"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">
                          Menu Category
                        </label>
                        <select
                          value={newMenuItem.category}
                          onChange={(e) =>
                            setNewMenuItem({
                              ...newMenuItem,
                              category: e.target.value,
                            })
                          }
                          className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2.5 focus:outline-none text-white"
                        >
                          {activeCategories.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">
                          Price (रू.)
                        </label>
                        <input
                          type="number"
                          placeholder="0"
                          value={newMenuItem.price}
                          onChange={(e) =>
                            setNewMenuItem({
                              ...newMenuItem,
                              price: e.target.value,
                            })
                          }
                          className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2.5 focus:outline-none text-white"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">
                        In-Stock Count
                      </label>
                      <input
                        type="number"
                        placeholder="100"
                        value={newMenuItem.stock}
                        onChange={(e) =>
                          setNewMenuItem({
                            ...newMenuItem,
                            stock: e.target.value,
                          })
                        }
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2.5 focus:outline-none text-white"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">
                        Variations (comma separated options)
                      </label>
                      <input
                        type="text"
                        placeholder="Steam, Fried, Chilli"
                        value={newMenuItem.options}
                        onChange={(e) =>
                          setNewMenuItem({
                            ...newMenuItem,
                            options: e.target.value,
                          })
                        }
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2.5 focus:outline-none text-white"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">
                        Variation Extra Prices (JSON Mapping)
                      </label>
                      <input
                        type="text"
                        placeholder='{"Steam":0, "Fried":30, "Chilli":50}'
                        value={newMenuItem.optionPrices}
                        onChange={(e) =>
                          setNewMenuItem({
                            ...newMenuItem,
                            optionPrices: e.target.value,
                          })
                        }
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2.5 focus:outline-none font-mono text-[10px]"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black uppercase tracking-wider rounded-xl transition"
                    >
                      Publish Item
                    </button>
                  </form>
                </div>

                <div className="lg:col-span-2 space-y-4">
                  {editingMenuItem ? (
                    <div className="bg-slate-950 p-5 rounded-2xl border border-amber-500 space-y-4">
                      <div className="flex justify-between items-center border-b border-slate-900 pb-3">
                        <h3 className="font-bold text-white text-base">
                          Modify Menu Item
                        </h3>
                        <button
                          onClick={() => setEditingMenuItem(null)}
                          className="text-slate-400 hover:text-white"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>

                      <form
                        onSubmit={handleUpdateMenuItem}
                        className="space-y-4 text-xs"
                      >
                        <div className="space-y-1">
                          <label className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">
                            Item Title
                          </label>
                          <input
                            type="text"
                            value={editingMenuItem.name}
                            onChange={(e) =>
                              setEditingMenuItem({
                                ...editingMenuItem,
                                name: e.target.value,
                              })
                            }
                            className="w-full bg-slate-900 border border-slate-850 rounded-xl px-3 py-2.5 text-white"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <label className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">
                              Price (रू.)
                            </label>
                            <input
                              type="number"
                              value={editingMenuItem.price}
                              onChange={(e) =>
                                setEditingMenuItem({
                                  ...editingMenuItem,
                                  price: parseFloat(e.target.value) || 0,
                                })
                              }
                              className="w-full bg-slate-900 border border-slate-850 rounded-xl px-3 py-2.5 text-white"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">
                              Stock
                            </label>
                            <input
                              type="number"
                              value={editingMenuItem.stock}
                              onChange={(e) =>
                                setEditingMenuItem({
                                  ...editingMenuItem,
                                  stock: parseInt(e.target.value) || 0,
                                })
                              }
                              className="w-full bg-slate-900 border border-slate-850 rounded-xl px-3 py-2.5 text-white"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl transition"
                        >
                          Save Item Changes
                        </button>
                      </form>
                    </div>
                  ) : null}

                  <div className="bg-slate-950 p-5 rounded-2xl border border-slate-850 space-y-4">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                      <h3 className="font-bold text-white text-base">
                        Menu Catalog Control
                      </h3>
                      <input
                        type="text"
                        placeholder="Search items by keyword..."
                        value={searchMenuEditorQuery}
                        onChange={(e) =>
                          setSearchMenuEditorQuery(e.target.value)
                        }
                        className="bg-slate-900 border border-slate-850 rounded-xl px-3.5 py-1.5 text-xs text-white focus:outline-none"
                      />
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs text-slate-300">
                        <thead className="bg-slate-900 text-[10px] text-slate-500 uppercase tracking-widest font-black">
                          <tr>
                            <th className="p-3">Title</th>
                            <th className="p-3">Category</th>
                            <th className="p-3">Price</th>
                            <th className="p-3">Stock</th>
                            <th className="p-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-900">
                          {menuItems
                            .filter((i) =>
                              i.name
                                .toLowerCase()
                                .includes(searchMenuEditorQuery.toLowerCase())
                            )
                            .map((item) => (
                              <tr
                                key={item.id}
                                className="hover:bg-slate-900/60 transition"
                              >
                                <td className="p-3 font-bold text-white">
                                  {item.name}
                                </td>
                                <td className="p-3 text-slate-400">
                                  {item.category}
                                </td>
                                <td className="p-3 text-amber-400 font-bold">
                                  रू. {item.price}
                                </td>
                                <td className="p-3 font-semibold">
                                  {item.stock}
                                </td>
                                <td className="p-3 text-right">
                                  <div className="flex justify-end gap-1.5">
                                    <button
                                      onClick={() => {
                                        setEditingMenuItem(item);
                                        triggerSoundEffect();
                                      }}
                                      className="p-1 bg-slate-900 border border-slate-800 text-slate-400 hover:text-white rounded"
                                      title="Edit"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() =>
                                        handleDeleteMenuItem(item.id)
                                      }
                                      className="p-1 bg-slate-900 border border-slate-800 text-rose-400 hover:text-rose-300 rounded"
                                      title="Delete"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* REPORTS & ANALYTICS SECTION */}
          {activeStaffSection === 'analytics' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    title: 'Gross Day Earnings',
                    value: `रू. ${salesLogs.reduce(
                      (acc, curr) => acc + curr.total,
                      0
                    )}`,
                    desc: 'Completed invoice collections',
                    color: 'text-emerald-400',
                  },
                  {
                    title: 'Invoices Settled',
                    value: salesLogs.length,
                    desc: 'Individual sales completed',
                    color: 'text-indigo-400',
                  },
                  {
                    title: 'Daily Loyalty Members',
                    value: Object.keys(loyaltyDatabase).length,
                    desc: 'Registered customer profiles',
                    color: 'text-amber-400',
                  },
                  {
                    title: 'Average Ticket Value',
                    value:
                      salesLogs.length > 0
                        ? `रू. ${Math.round(
                            salesLogs.reduce(
                              (acc, curr) => acc + curr.total,
                              0
                            ) / salesLogs.length
                          )}`
                        : 'रू. 0',
                    desc: 'Average ticket spend size',
                    color: 'text-sky-400',
                  },
                ].map((item, index) => (
                  <div
                    key={index}
                    className="bg-slate-950 p-5 rounded-2xl border border-slate-850 space-y-1.5"
                  >
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">
                      {item.title}
                    </span>
                    <h4 className={`text-xl font-black ${item.color}`}>
                      {item.value}
                    </h4>
                    <p className="text-[10px] text-slate-400">{item.desc}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-slate-950 p-5 rounded-2xl border border-slate-850 space-y-4">
                  <h3 className="font-bold text-white text-sm">
                    Hourly Sales Performance Curve
                  </h3>

                  <div className="h-56 flex items-end justify-between gap-4 pt-6 relative border-b border-slate-900">
                    <div className="absolute inset-0 flex flex-col justify-between text-[10px] text-slate-600 pointer-events-none">
                      <div className="border-b border-slate-850/40 w-full pb-0.5">
                        रू. 10,000
                      </div>
                      <div className="border-b border-slate-850/40 w-full pb-0.5">
                        रू. 5,000
                      </div>
                      <div className="border-b border-slate-850/40 w-full pb-0.5">
                        रू. 0
                      </div>
                    </div>

                    {[
                      { time: '09:00 AM', value: 2400 },
                      { time: '11:00 AM', value: 4500 },
                      { time: '01:00 PM', value: 9500 },
                      { time: '03:00 PM', value: 6200 },
                      { time: '05:00 PM', value: 8500 },
                      { time: '07:00 PM', value: 12000 },
                      { time: '09:00 PM', value: 4100 },
                    ].map((bar, idx) => {
                      const hPct = Math.min(100, (bar.value / 12000) * 100);
                      return (
                        <div
                          key={idx}
                          className="flex-1 flex flex-col items-center justify-end h-full z-10 group"
                        >
                          <span className="text-[9px] text-amber-400 font-extrabold mb-1 opacity-0 group-hover:opacity-100 transition">
                            रू. {bar.value}
                          </span>
                          <div
                            className="w-full bg-amber-500 rounded-t"
                            style={{ height: `${hPct}%` }}
                          ></div>
                          <span className="text-[8px] text-slate-500 font-bold mt-2">
                            {bar.time}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-slate-950 p-5 rounded-2xl border border-slate-850 space-y-4">
                  <h3 className="font-bold text-white text-sm">
                    Payment Gateway splits
                  </h3>
                  <div className="space-y-4">
                    {[
                      {
                        method: 'Fonepay QR settlements',
                        pct: 55,
                        color: 'bg-rose-500',
                      },
                      {
                        method: 'eSewa QR settlements',
                        pct: 30,
                        color: 'bg-emerald-500',
                      },
                      {
                        method: 'Cash physical register',
                        pct: 15,
                        color: 'bg-amber-500',
                      },
                    ].map((it, idx) => (
                      <div key={idx} className="space-y-1">
                        <div className="flex justify-between text-xs font-bold text-slate-400">
                          <span>{it.method}</span>
                          <span>{it.pct}%</span>
                        </div>
                        <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                          <div
                            className={`${it.color} h-full`}
                            style={{ width: `${it.pct}%` }}
                          ></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-slate-950 p-5 rounded-2xl border border-slate-850 space-y-4">
                <h3 className="font-bold text-white text-base">
                  Completed Sales Record Ledger
                </h3>

                {salesLogs.length === 0 ? (
                  <p className="text-slate-500 text-xs py-4 text-center">
                    No sales completed on this shift.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="bg-slate-900 text-[10px] text-slate-500 uppercase tracking-widest font-black">
                        <tr>
                          <th className="p-3">Invoice No</th>
                          <th className="p-3">Table</th>
                          <th className="p-3">Settled Timestamp</th>
                          <th className="p-3">Method</th>
                          <th className="p-3 text-right">Invoice Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-900">
                        {salesLogs.map((log, index) => (
                          <tr
                            key={index}
                            className="hover:bg-slate-900/40 transition"
                          >
                            <td className="p-3 font-mono font-bold text-white">
                              {log.invoiceNo}
                            </td>
                            <td className="p-3">Table {log.tableNo}</td>
                            <td className="p-3 text-slate-400">
                              {new Date(log.timestamp).toLocaleTimeString()}
                            </td>
                            <td className="p-3">
                              <span className="bg-slate-900 border border-slate-800 px-2 py-0.5 rounded text-[10px] font-bold text-slate-300">
                                {log.paymentMethod}
                              </span>
                            </td>
                            <td className="p-3 text-right font-black text-amber-400">
                              रू. {log.total}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SYSTEM CONFIGURATION SECTION */}
          {activeStaffSection === 'config' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-slate-950 p-6 rounded-2xl border border-slate-850 space-y-4">
                <div className="space-y-1">
                  <h3 className="font-bold text-white text-base">
                    Change Staff Entrance Passcode
                  </h3>
                  <p className="text-xs text-slate-400">
                    Update security code required to access staff/manager pages.
                  </p>
                </div>

                <div className="space-y-4 pt-2">
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">
                      New Passcode
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 5678"
                      id="newPasscodeInput"
                      className="w-full bg-slate-900 border border-slate-800 text-sm rounded-xl px-3.5 py-2.5 text-white focus:outline-none"
                    />
                  </div>

                  <button
                    onClick={() => {
                      const inputEl = document.getElementById(
                        'newPasscodeInput'
                      ) as HTMLInputElement;
                      if (inputEl) {
                        handleUpdatePasscode(inputEl.value);
                        inputEl.value = '';
                      }
                    }}
                    className="py-2.5 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl transition"
                  >
                    Change Code
                  </button>
                </div>
              </div>

              <div className="bg-slate-950 p-6 rounded-2xl border border-slate-850 space-y-4">
                <div className="space-y-1">
                  <h3 className="font-bold text-white text-base text-rose-400">
                    Database & State Control
                  </h3>
                  <p className="text-xs text-slate-400">
                    System maintenance settings. Useful for shift clearing or
                    demo reset.
                  </p>
                </div>

                <div className="pt-2">
                  <button
                    onClick={handleWipeAndRestoreSeed}
                    className="py-2.5 px-4 bg-rose-600/10 border border-rose-500/20 hover:bg-rose-500 text-rose-400 font-extrabold text-xs uppercase tracking-wider rounded-xl transition"
                  >
                    Factory Reset Database
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* --- SITE FOOTER --- */}
      <footer className="bg-slate-950 border-t border-slate-900 py-4 text-center text-[10px] text-slate-500 space-y-1">
        <p>© 2026 Dhulikhel Beans & Brew. Secure Smart POS Systems.</p>
        <p className="font-semibold text-slate-600">
          Hospital Chowk, Dhulikhel-05, Kavre, Nepal | Phone: 9709133455
        </p>
      </footer>
    </div>
  );
}