import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  QrCode,
  CalendarCheck2,
  TrendingUp,
  MessageSquare,
  Mic,
  Gamepad2,
  Tag,
  Star,
  Eye,
  LogOut,
  Save,
  CheckCircle2,
  Sparkles,
  Download,
  Plus,
  RefreshCw,
  Utensils,
  KeyRound,
  ShieldAlert,
  ArrowRight,
  Trash2,
  Search,
  X,
  Pencil,
  Mail,
  Lock,
  ClipboardList,
  Clock
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import {
  adminLogin,
  getAdminProfile,
  getAdminAnalytics,
  getAdminDailyMenu,
  updateDailyMenuAvailability,
  getAdminTables,
  addAdminTable,
  getAdminChatSessions,
  getAdminCategories,
  createAdminMenuItem,
  updateAdminMenuItem,
  deleteAdminMenuItem,
  deleteAdminTable,
  getAdminOrders,
  updateAdminOrderStatus
} from '../services/api';

const COLORS = ['#ea580c', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899'];

function BawarchiLogo({ className = 'w-16 h-16' }) {
  return (
    <svg viewBox="0 0 80 80" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bawarchiGold" x1="0" y1="0" x2="80" y2="80" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#ea580c" />
        </linearGradient>
        <linearGradient id="bawarchiDark" x1="0" y1="0" x2="80" y2="80" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e1b18" />
          <stop offset="100%" stopColor="#090d16" />
        </linearGradient>
      </defs>
      {/* Outer Royal Medallion */}
      <rect x="4" y="4" width="72" height="72" rx="22" fill="url(#bawarchiDark)" stroke="url(#bawarchiGold)" strokeWidth="2.5" />
      <rect x="10" y="10" width="60" height="60" rx="17" stroke="url(#bawarchiGold)" strokeOpacity="0.28" strokeWidth="1" />
      {/* Royal Crown / Spice Top Accent */}
      <path d="M29 22L34 15L40 20L46 15L51 22" stroke="url(#bawarchiGold)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      {/* Dining Cloche Dome */}
      <path d="M20 48C20 35.5 29 27 40 27C51 27 60 35.5 60 48H20Z" fill="url(#bawarchiGold)" fillOpacity="0.16" stroke="url(#bawarchiGold)" strokeWidth="2.4" strokeLinejoin="round" />
      {/* Monogram B inside Cloche */}
      <text x="40" y="43.5" textAnchor="middle" fill="url(#bawarchiGold)" fontSize="15" fontWeight="900" fontFamily="Georgia, serif">B</text>
      {/* Serving Platter Base */}
      <path d="M15 53H65" stroke="url(#bawarchiGold)" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M26 59H54" stroke="url(#bawarchiGold)" strokeOpacity="0.65" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function OwnerDashboard({ restaurantId = 1, onOpenGallery }) {
  const [token, setToken] = useState(localStorage.getItem('admin_token') || '');
  const [email, setEmail] = useState(localStorage.getItem('admin_email') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  
  // Dashboard state
  const [activeTab, setActiveTab] = useState('daily_menu'); // 'daily_menu', 'overview', 'tables', 'chats'
  const [restaurantName, setRestaurantName] = useState('Bawarchi Indian Cuisine');
  const [analytics, setAnalytics] = useState(null);
  const [dailyMenu, setDailyMenu] = useState([]);
  const [categories, setCategories] = useState([]);
  const [tables, setTables] = useState([]);
  const [chatSessions, setChatSessions] = useState([]);
  const [orders, setOrders] = useState([]);
  const [orderStatusFilter, setOrderStatusFilter] = useState('ALL');
  const [newTableNum, setNewTableNum] = useState('');
  const [menuSearch, setMenuSearch] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL', 'AVAILABLE', 'SOLD_OUT', 'SPECIAL'
  const [showAddDishModal, setShowAddDishModal] = useState(false);
  const [editingDishId, setEditingDishId] = useState(null);
  const [newDish, setNewDish] = useState({
    name: '',
    category_id: '',
    category_name: '',
    price: '',
    description: '',
    ingredients: '',
    image_url: '',
    tags: ['Vegetarian']
  });
  const [saveSuccessMsg, setSaveSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // Perform login
  const handleLogin = async (e) => {
    e?.preventDefault();
    setLoginError('');
    setLoading(true);
    try {
      const data = await adminLogin(email, password);
      setToken(data.access_token);
      localStorage.setItem('admin_token', data.access_token);
      localStorage.setItem('admin_email', email);
    } catch (err) {
      setLoginError(err.message || 'Login failed. Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  // Instant 1-Click login with default credentials
  const handleQuickLogin = async () => {
    setEmail('admin@dininghub.com');
    setPassword('admin123');
    setLoginError('');
    setLoading(true);
    try {
      const data = await adminLogin('admin@dininghub.com', 'admin123');
      setToken(data.access_token);
      localStorage.setItem('admin_token', data.access_token);
    } catch (err) {
      setLoginError(err.message || 'Auto-login failed.');
    } finally {
      setLoading(false);
    }
  };

  // 1-Click reset/repair default admin in backend
  const handleResetAdmin = async () => {
    try {
      setLoading(true);
      setLoginError('');
      const res = await fetch('/api/admin/reset-default-admin', { method: 'POST' });
      const data = await res.json();
      setEmail('admin@dininghub.com');
      setPassword('admin123');
      alert('Default admin account verified & restored! Logging in now...');
      await handleQuickLogin();
    } catch (err) {
      alert('Reset error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setToken('');
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_email');
  };

  // Fetch dashboard data
  const loadDashboardData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [profileData, analyticsData, menuData, catsData, tablesData, chatsData, ordersData] = await Promise.all([
        getAdminProfile(token),
        getAdminAnalytics(restaurantId, token),
        getAdminDailyMenu(restaurantId, token),
        getAdminCategories(restaurantId, token),
        getAdminTables(restaurantId, token),
        getAdminChatSessions(restaurantId, token),
        getAdminOrders(restaurantId, token).catch(() => [])
      ]);
      if (profileData?.restaurant_name) {
        setRestaurantName(profileData.restaurant_name);
      }
      setAnalytics(analyticsData);
      setDailyMenu(menuData);
      setCategories(catsData);
      setTables(tablesData);
      setChatSessions(chatsData);
      setOrders(ordersData);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
      if (
        err.message.includes('401') ||
        err.message.includes('403') ||
        err.message.includes('credentials') ||
        err.message.includes('Forbidden')
      ) {
        handleLogout();
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      loadDashboardData();
    }
  }, [token]);

  // Update daily menu item
  const handleToggleAvailability = async (item, newStatus) => {
    const updated = {
      menu_item_id: item.menu_item_id,
      is_available: newStatus,
      is_today_special: item.is_today_special,
      special_price: item.special_price
    };

    setDailyMenu((prev) =>
      prev.map((i) => (i.menu_item_id === item.menu_item_id ? { ...i, is_available: newStatus } : i))
    );

    try {
      await updateDailyMenuAvailability(updated, token);
      setSaveSuccessMsg(`Updated ${item.name} availability!`);
      setTimeout(() => setSaveSuccessMsg(''), 2000);
    } catch (err) {
      alert('Error updating availability');
      loadDashboardData();
    }
  };

  const handleToggleSpecial = async (item, newSpecialStatus) => {
    const defaultSpecialPrice = newSpecialStatus ? +(item.base_price * 0.85).toFixed(2) : null;
    const updated = {
      menu_item_id: item.menu_item_id,
      is_available: item.is_available,
      is_today_special: newSpecialStatus,
      special_price: defaultSpecialPrice
    };

    setDailyMenu((prev) =>
      prev.map((i) =>
        i.menu_item_id === item.menu_item_id
          ? { ...i, is_today_special: newSpecialStatus, special_price: defaultSpecialPrice }
          : i
      )
    );

    try {
      await updateDailyMenuAvailability(updated, token);
      setSaveSuccessMsg(`Updated ${item.name} daily special!`);
      setTimeout(() => setSaveSuccessMsg(''), 2000);
    } catch (err) {
      alert('Error updating special');
      loadDashboardData();
    }
  };

  const handleUpdatePrice = async (item, specialPriceVal) => {
    const updated = {
      menu_item_id: item.menu_item_id,
      is_available: item.is_available,
      is_today_special: true,
      special_price: parseFloat(specialPriceVal) || item.base_price
    };

    setDailyMenu((prev) =>
      prev.map((i) =>
        i.menu_item_id === item.menu_item_id
          ? { ...i, is_today_special: true, special_price: updated.special_price }
          : i
      )
    );

    try {
      await updateDailyMenuAvailability(updated, token);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddTable = async (e) => {
    e.preventDefault();
    if (!newTableNum) return;
    try {
      await addAdminTable(restaurantId, newTableNum, token);
      setNewTableNum('');
      loadDashboardData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteTable = async (table) => {
    if (!window.confirm(`Delete Table #${table.table_number}?`)) return;
    try {
      await deleteAdminTable(table.id, token);
      setTables((prev) => prev.filter((t) => t.id !== table.id));
      setSaveSuccessMsg(`Deleted Table #${table.table_number}`);
      setTimeout(() => setSaveSuccessMsg(''), 2000);
    } catch (err) {
      alert(err.message);
    }
  };

  const toggleNewDishTag = (tag) => {
    setNewDish((prev) => ({
      ...prev,
      tags: prev.tags.includes(tag) ? prev.tags.filter((t) => t !== tag) : [...prev.tags, tag]
    }));
  };

  const openAddDishModal = () => {
    setEditingDishId(null);
    setNewDish({
      name: '',
      category_id: '',
      category_name: '',
      price: '',
      description: '',
      ingredients: '',
      image_url: '',
      tags: ['Vegetarian']
    });
    setShowAddDishModal(true);
  };

  const openEditDishModal = (item) => {
    setEditingDishId(item.menu_item_id);
    setNewDish({
      name: item.name || '',
      category_id: item.category_id ? String(item.category_id) : '',
      category_name: '',
      price: item.base_price != null ? String(item.base_price) : '',
      description: item.description || '',
      ingredients: '',
      image_url: item.image_url || '',
      tags: item.tags || []
    });
    setShowAddDishModal(true);
  };

  const handleCreateDish = async (e) => {
    e.preventDefault();
    if (!newDish.name.trim() || !newDish.price) return;
    const payload = {
      name: newDish.name.trim(),
      category_id: newDish.category_id ? parseInt(newDish.category_id, 10) : null,
      category_name: !newDish.category_id && newDish.category_name.trim() ? newDish.category_name.trim() : null,
      price: parseFloat(newDish.price),
      description: newDish.description.trim() || null,
      ingredients: newDish.ingredients.trim() || null,
      image_url: newDish.image_url.trim() || null,
      tags: newDish.tags
    };
    try {
      if (editingDishId) {
        await updateAdminMenuItem(editingDishId, payload, token);
        setSaveSuccessMsg(`Updated "${payload.name}"!`);
      } else {
        await createAdminMenuItem(restaurantId, payload, token);
        setSaveSuccessMsg('New dish added to menu!');
      }
      setShowAddDishModal(false);
      setEditingDishId(null);
      setNewDish({
        name: '',
        category_id: '',
        category_name: '',
        price: '',
        description: '',
        ingredients: '',
        image_url: '',
        tags: ['Vegetarian']
      });
      setTimeout(() => setSaveSuccessMsg(''), 2500);
      loadDashboardData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteDish = async (item) => {
    if (!window.confirm(`Delete "${item.name}" from the menu?`)) return;
    try {
      await deleteAdminMenuItem(item.menu_item_id, token);
      setDailyMenu((prev) => prev.filter((i) => i.menu_item_id !== item.menu_item_id));
      setSaveSuccessMsg(`Deleted "${item.name}"`);
      setTimeout(() => setSaveSuccessMsg(''), 2000);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      const updated = await updateAdminOrderStatus(orderId, newStatus, token);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      setSaveSuccessMsg(`Order #${orderId} marked as ${newStatus.toUpperCase()}`);
      setTimeout(() => setSaveSuccessMsg(''), 2500);
    } catch (err) {
      alert(err.message);
    }
  };

  const activeOrdersCount = orders.filter((o) => o.status === 'pending' || o.status === 'preparing').length;
  const filteredOrders = orders.filter((o) => orderStatusFilter === 'ALL' || o.status === orderStatusFilter);

  const availableCount = dailyMenu.filter((i) => i.is_available).length;
  const soldOutCount = dailyMenu.filter((i) => !i.is_available).length;
  const specialCount = dailyMenu.filter((i) => i.is_today_special).length;

  const filteredMenu = dailyMenu.filter((item) => {
    const matchesCat = selectedCategoryFilter === 'ALL' || item.category === selectedCategoryFilter;
    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'AVAILABLE' && item.is_available) ||
      (statusFilter === 'SOLD_OUT' && !item.is_available) ||
      (statusFilter === 'SPECIAL' && item.is_today_special);
    const q = menuSearch.trim().toLowerCase();
    const matchesSearch = !q || item.name.toLowerCase().includes(q) || (item.category || '').toLowerCase().includes(q);
    return matchesCat && matchesStatus && matchesSearch;
  });

  // If not authenticated, show attractive desktop/laptop admin login
  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-10 bg-slate-950 bg-[radial-gradient(ellipse_at_top,_rgba(234,88,12,0.18),_transparent_58%)]">
        <div className="bg-slate-900/85 backdrop-blur-2xl p-8 sm:p-10 rounded-3xl shadow-[0_25px_70px_rgba(0,0,0,0.65)] border border-white/10 max-w-md w-full relative overflow-hidden">

          <div className="text-center mb-7">
            <BawarchiLogo className="w-20 h-20 mx-auto mb-3 drop-shadow-[0_10px_25px_rgba(245,158,11,0.3)]" />
            <span className="inline-block text-[10px] font-black uppercase tracking-[0.2em] text-amber-400 mb-1">
              {restaurantName}
            </span>
            <h2 className="text-2xl font-black text-white tracking-tight">Owner & Admin Portal</h2>
            <p className="text-xs text-slate-400 mt-1.5">
              Sign in to manage your menu, daily stock & table QR standees
            </p>
          </div>

          {loginError && (
            <div className="mb-5 p-3.5 rounded-2xl bg-rose-950/80 text-rose-300 text-xs font-semibold border border-rose-800/80 flex items-center space-x-2">
              <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">Admin Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter admin email"
                  autoComplete="username"
                  className="w-full pl-10 pr-3.5 py-3 text-sm bg-slate-950/90 border border-slate-700/80 text-white placeholder-slate-500 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="w-full pl-10 pr-10 py-3 text-sm bg-slate-950/90 border border-slate-700/80 text-white placeholder-slate-500 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3.5 rounded-xl font-black bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 text-white shadow-xl shadow-orange-600/30 text-sm transition flex items-center justify-center space-x-2 active:scale-[0.99]"
            >
              <KeyRound className="w-4 h-4" />
              <span>{loading ? 'Signing In...' : 'Sign In to Dashboard'}</span>
            </button>
          </form>

        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-slate-950 text-slate-100 flex flex-col md:flex-row">

      {/* LEFT DESKTOP / LAPTOP SIDEBAR */}
      <aside className="w-full md:w-72 shrink-0 bg-slate-900 border-b md:border-b-0 md:border-r border-slate-800 flex flex-col justify-between p-5 md:sticky md:top-0 md:h-screen">
        <div className="space-y-6">
          {/* Restaurant Brand Header */}
          <div className="flex items-center space-x-3 pb-4 border-b border-slate-800">
            <BawarchiLogo className="w-11 h-11 shrink-0 drop-shadow-md" />
            <div className="min-w-0">
              <div className="flex items-center space-x-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span className="text-[10px] uppercase font-extrabold text-orange-400 tracking-wider">Admin Portal</span>
              </div>
              <h2 className="text-sm font-black text-white truncate">{restaurantName}</h2>
            </div>
          </div>

          {/* Vertical Sidebar Navigation */}
          <nav className="space-y-1.5">
            <button
              onClick={() => setActiveTab('daily_menu')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs border transition ${
                activeTab === 'daily_menu'
                  ? 'bg-gradient-to-r from-orange-600 to-amber-600 text-white border-amber-400/60 font-black shadow-lg shadow-orange-600/20'
                  : 'text-slate-300 border-slate-800 hover:border-orange-500/40 hover:bg-slate-800/60 font-bold'
              }`}
            >
              <span className="flex items-center space-x-2.5">
                <CalendarCheck2 className="w-4 h-4" />
                <span>Menu &amp; Daily Stock</span>
              </span>
              <span className={`text-[10px] px-2 py-0.5 rounded-md ${
                activeTab === 'daily_menu' ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-400'
              }`}>
                {dailyMenu.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('orders')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs border transition ${
                activeTab === 'orders'
                  ? 'bg-gradient-to-r from-orange-600 to-amber-600 text-white border-amber-400/60 font-black shadow-lg shadow-orange-600/20'
                  : 'text-slate-300 border-slate-800 hover:border-orange-500/40 hover:bg-slate-800/60 font-bold'
              }`}
            >
              <span className="flex items-center space-x-2.5">
                <ClipboardList className="w-4 h-4" />
                <span>Customer Orders</span>
              </span>
              <span className={`text-[10px] px-2 py-0.5 rounded-md font-black ${
                activeTab === 'orders'
                  ? 'bg-white/20 text-white'
                  : activeOrdersCount > 0
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                  : 'bg-slate-800 text-slate-400'
              }`}>
                {orders.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('tables')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs border transition ${
                activeTab === 'tables'
                  ? 'bg-gradient-to-r from-orange-600 to-amber-600 text-white border-amber-400/60 font-black shadow-lg shadow-orange-600/20'
                  : 'text-slate-300 border-slate-800 hover:border-orange-500/40 hover:bg-slate-800/60 font-bold'
              }`}
            >
              <span className="flex items-center space-x-2.5">
                <QrCode className="w-4 h-4" />
                <span>Table QR Codes</span>
              </span>
              <span className={`text-[10px] px-2 py-0.5 rounded-md ${
                activeTab === 'tables' ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-400'
              }`}>
                {tables.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('overview')}
              className={`w-full flex items-center space-x-2.5 px-3.5 py-2.5 rounded-lg text-xs border transition ${
                activeTab === 'overview'
                  ? 'bg-gradient-to-r from-orange-600 to-amber-600 text-white border-amber-400/60 font-black shadow-lg shadow-orange-600/20'
                  : 'text-slate-300 border-slate-800 hover:border-orange-500/40 hover:bg-slate-800/60 font-bold'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>Analytics &amp; Reports</span>
            </button>

            <button
              onClick={() => setActiveTab('chats')}
              className={`w-full flex items-center space-x-2.5 px-3.5 py-2.5 rounded-lg text-xs border transition ${
                activeTab === 'chats'
                  ? 'bg-gradient-to-r from-orange-600 to-amber-600 text-white border-amber-400/60 font-black shadow-lg shadow-orange-600/20'
                  : 'text-slate-300 border-slate-800 hover:border-orange-500/40 hover:bg-slate-800/60 font-bold'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>Customer AI Transcripts</span>
            </button>
          </nav>
        </div>

        {/* Sidebar Bottom Controls */}
        <div className="pt-4 mt-6 border-t border-slate-800 space-y-2">
          <div className="px-2 pb-1 text-[11px] text-slate-400 truncate">
            Signed in: <strong className="text-slate-200">{email || 'Owner'}</strong>
          </div>
          <button
            onClick={loadDashboardData}
            disabled={loading}
            className="w-full flex items-center justify-center space-x-2 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Data</span>
          </button>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center space-x-2 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-rose-950/80 text-rose-300 border border-rose-800/80 hover:bg-rose-900 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* RIGHT MAIN CONTENT AREA */}
      <div className="flex-1 min-w-0 p-5 md:p-8 space-y-6 overflow-y-auto">
        {saveSuccessMsg && (
          <div className="p-3 bg-emerald-950/90 border border-emerald-800 text-emerald-300 rounded-2xl text-xs font-bold flex items-center space-x-2 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{saveSuccessMsg}</span>
          </div>
        )}

      {/* TAB 1: DAILY MENU AVAILABILITY + ADD/DELETE */}
      {activeTab === 'daily_menu' && (
        <div className="space-y-5">
          {/* Top KPI Summary Cards (Click to filter) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className={`text-left p-4 rounded-lg border-2 transition-all ${
                statusFilter === 'ALL'
                  ? 'bg-orange-950/25 border-orange-400 shadow-lg shadow-orange-500/10'
                  : 'bg-slate-900/80 border-orange-500/40 hover:border-orange-400'
              }`}
            >
              <div className="text-[11px] font-bold uppercase tracking-wider text-orange-400">Total Dishes</div>
              <div className="mt-1.5 flex items-baseline justify-between">
                <span className="text-2xl font-black text-white tabular-nums">{dailyMenu.length}</span>
                <span className="text-[11px] font-semibold text-slate-300">{categories.length} categories</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter(statusFilter === 'AVAILABLE' ? 'ALL' : 'AVAILABLE')}
              className={`text-left p-4 rounded-lg border-2 transition-all ${
                statusFilter === 'AVAILABLE'
                  ? 'bg-emerald-950/35 border-emerald-400 shadow-lg shadow-emerald-500/10'
                  : 'bg-slate-900/80 border-emerald-500/40 hover:border-emerald-400'
              }`}
            >
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">In Stock</div>
              <div className="mt-1.5 flex items-baseline justify-between">
                <span className="text-2xl font-black text-white tabular-nums">{availableCount}</span>
                <span className="text-[11px] font-semibold text-emerald-400">Serving now</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter(statusFilter === 'SOLD_OUT' ? 'ALL' : 'SOLD_OUT')}
              className={`text-left p-4 rounded-lg border-2 transition-all ${
                statusFilter === 'SOLD_OUT'
                  ? 'bg-rose-950/35 border-rose-400 shadow-lg shadow-rose-500/10'
                  : 'bg-slate-900/80 border-rose-500/40 hover:border-rose-400'
              }`}
            >
              <div className="text-[11px] font-bold uppercase tracking-wider text-rose-400">Sold Out</div>
              <div className="mt-1.5 flex items-baseline justify-between">
                <span className="text-2xl font-black text-white tabular-nums">{soldOutCount}</span>
                <span className="text-[11px] font-semibold text-rose-400">Paused items</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter(statusFilter === 'SPECIAL' ? 'ALL' : 'SPECIAL')}
              className={`text-left p-4 rounded-lg border-2 transition-all ${
                statusFilter === 'SPECIAL'
                  ? 'bg-amber-950/35 border-amber-400 shadow-lg shadow-amber-500/10'
                  : 'bg-slate-900/80 border-amber-500/40 hover:border-amber-400'
              }`}
            >
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">Today&apos;s Specials</div>
              <div className="mt-1.5 flex items-baseline justify-between">
                <span className="text-2xl font-black text-white tabular-nums">{specialCount}</span>
                <span className="text-[11px] font-semibold text-amber-400">Featured</span>
              </div>
            </button>
          </div>

          {/* Header, Search & Filter Toolbar */}
          <div className="bg-slate-900/90 border border-orange-500/35 p-5 rounded-lg shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-black text-lg text-white tracking-tight">Menu Management &amp; Daily Kitchen Stock</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Manage dish pricing, availability, and specials. Updates sync instantly with Waiter Venky.
                </p>
              </div>
              <button
                type="button"
                onClick={openAddDishModal}
                className="px-4 py-2.5 rounded-md text-xs font-black bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 text-white border border-amber-400/50 shadow-lg shadow-orange-600/20 transition flex items-center space-x-2 shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Dish</span>
              </button>
            </div>

            {/* Search, Category & Status Filter Row */}
            <div className="flex flex-col lg:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search dishes by name or category..."
                  value={menuSearch}
                  onChange={(e) => setMenuSearch(e.target.value)}
                  className="w-full h-10 pl-10 pr-9 text-xs bg-slate-950 border border-slate-700 text-white placeholder:text-slate-500 rounded-md focus:ring-2 focus:ring-orange-500/60 focus:border-orange-500 outline-none transition"
                />
                {menuSearch && (
                  <button
                    type="button"
                    onClick={() => setMenuSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-white"
                    title="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <select
                value={selectedCategoryFilter}
                onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                className="h-10 px-3.5 text-xs bg-slate-950 border border-slate-700 text-slate-200 rounded-md focus:ring-2 focus:ring-orange-500/60 focus:border-orange-500 outline-none font-bold min-w-[200px]"
              >
                <option value="ALL">All Categories ({categories.length})</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name} ({c.item_count})
                  </option>
                ))}
              </select>

              <div className="flex items-center bg-slate-950 p-1 rounded-md border border-slate-700 shrink-0">
                {[
                  { id: 'ALL', label: 'All' },
                  { id: 'AVAILABLE', label: 'In Stock' },
                  { id: 'SOLD_OUT', label: 'Sold Out' },
                  { id: 'SPECIAL', label: 'Specials' }
                ].map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setStatusFilter(pill.id)}
                    className={`px-3 py-1.5 rounded text-[11px] font-bold transition ${
                      statusFilter === pill.id
                        ? 'bg-orange-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
              <span>
                Showing <strong className="text-white">{filteredMenu.length}</strong> of <strong className="text-slate-200">{dailyMenu.length}</strong> dishes
              </span>
              {(menuSearch || selectedCategoryFilter !== 'ALL' || statusFilter !== 'ALL') && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuSearch('');
                    setSelectedCategoryFilter('ALL');
                    setStatusFilter('ALL');
                  }}
                  className="text-orange-400 hover:text-orange-300 font-bold"
                >
                  Reset Filters
                </button>
              )}
            </div>
          </div>

          {/* Clean Structured Dish List */}
          <div className="bg-slate-900/90 border border-slate-700/80 rounded-lg shadow-xl overflow-hidden">
            {/* Desktop Table Header */}
            <div className="hidden lg:grid lg:grid-cols-12 gap-4 px-6 py-3.5 bg-slate-950/70 border-b border-slate-800 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
              <div className="col-span-5">Dish &amp; Category</div>
              <div className="col-span-2">Price</div>
              <div className="col-span-2">Kitchen Stock</div>
              <div className="col-span-2">Featured</div>
              <div className="col-span-1 text-right">Actions</div>
            </div>

            {filteredMenu.length === 0 ? (
              <div className="py-14 px-6 text-center space-y-3">
                <p className="text-sm font-bold text-slate-300">No dishes match your current search or filters.</p>
                <button
                  type="button"
                  onClick={() => {
                    setMenuSearch('');
                    setSelectedCategoryFilter('ALL');
                    setStatusFilter('ALL');
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 transition"
                >
                  Show All Dishes
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-800/80">
                {filteredMenu.map((item) => {
                  const isVeg = (item.tags || []).some((t) => t.toLowerCase() === 'vegetarian');
                  const isNonVeg = (item.tags || []).some((t) => t.toLowerCase() === 'non-vegetarian');
                  return (
                    <div
                      key={item.menu_item_id}
                      className={`px-5 py-4 lg:px-6 grid grid-cols-1 lg:grid-cols-12 lg:items-center gap-3.5 transition ${
                        item.is_available ? 'hover:bg-slate-800/40' : 'bg-rose-950/10 hover:bg-rose-950/20'
                      }`}
                    >
                      {/* Dish & Category */}
                      <div className="lg:col-span-5 flex items-center space-x-3.5 min-w-0">
                        {item.image_url ? (
                          <img
                            src={item.image_url}
                            alt={item.name}
                            className="w-12 h-12 rounded-xl object-cover shrink-0 border border-slate-700"
                          />
                        ) : (
                          <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${item.is_available ? 'bg-emerald-400' : 'bg-rose-500'}`} />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center flex-wrap gap-2">
                            {(isVeg || isNonVeg) && (
                              <span
                                className={`w-3.5 h-3.5 rounded-sm border flex items-center justify-center shrink-0 ${
                                  isNonVeg ? 'border-rose-500' : 'border-emerald-500'
                                }`}
                                title={isNonVeg ? 'Non-Vegetarian' : 'Vegetarian'}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${isNonVeg ? 'bg-rose-500' : 'bg-emerald-500'}`} />
                              </span>
                            )}
                            <h4 className={`font-bold text-sm sm:text-[15px] truncate ${item.is_available ? 'text-white' : 'text-slate-400 line-through'}`}>
                              {item.name}
                            </h4>
                          </div>
                          <div className="flex items-center flex-wrap gap-1.5 mt-1">
                            <span className="text-[11px] bg-slate-800/90 text-slate-300 border border-slate-700/80 px-2.5 py-0.5 rounded-md font-semibold">
                              {item.category}
                            </span>
                            {(item.tags || [])
                              .filter((t) => !['vegetarian', 'non-vegetarian'].includes(t.toLowerCase()))
                              .slice(0, 2)
                              .map((t) => (
                                <span
                                  key={t}
                                  className="text-[10px] bg-slate-950 text-slate-400 border border-slate-800 px-2 py-0.5 rounded-md font-medium"
                                >
                                  {t}
                                </span>
                              ))}
                          </div>
                        </div>
                      </div>

                      {/* Price */}
                      <div className="lg:col-span-2 flex items-center lg:block gap-2">
                        <span className="lg:hidden text-[11px] font-bold text-slate-500 uppercase">Price:</span>
                        <div className="flex items-baseline gap-2">
                          <span className="text-base font-extrabold text-white tabular-nums">
                            ${item.base_price.toFixed(2)}
                          </span>
                          {item.is_today_special && item.special_price && (
                            <span className="text-xs font-black text-amber-400 tabular-nums">
                              → ${item.special_price.toFixed(2)}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Kitchen Stock */}
                      <div className="lg:col-span-2 flex items-center">
                        <div className="inline-flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
                          <button
                            type="button"
                            onClick={() => handleToggleAvailability(item, true)}
                            className={`text-[11px] font-extrabold px-2.5 py-1.5 rounded-lg transition ${
                              item.is_available
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            In Stock
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleAvailability(item, false)}
                            className={`text-[11px] font-extrabold px-2.5 py-1.5 rounded-lg transition ${
                              !item.is_available
                                ? 'bg-rose-600 text-white shadow-sm'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            Sold Out
                          </button>
                        </div>
                      </div>

                      {/* Featured / Today's Special */}
                      <div className="lg:col-span-2 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleSpecial(item, !item.is_today_special)}
                          className={`text-[11px] font-extrabold px-3 py-1.5 rounded-xl border transition flex items-center space-x-1.5 ${
                            item.is_today_special
                              ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white border-amber-400 shadow-sm'
                              : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-amber-400/50 hover:text-white'
                          }`}
                        >
                          <Star className={`w-3.5 h-3.5 ${item.is_today_special ? 'fill-white text-white' : 'text-amber-400'}`} />
                          <span>Special</span>
                        </button>

                        {item.is_today_special && (
                          <div className="flex items-center bg-slate-950 px-2 py-1 rounded-lg border border-amber-500/40">
                            <span className="text-[11px] text-amber-400 font-bold">$</span>
                            <input
                              type="number"
                              step="0.5"
                              defaultValue={item.special_price || +(item.base_price * 0.85).toFixed(2)}
                              onBlur={(e) => handleUpdatePrice(item, e.target.value)}
                              className="w-14 px-1 py-0.5 text-xs bg-transparent text-amber-300 font-black tabular-nums focus:outline-none"
                              title="Special price (blur to save)"
                            />
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="lg:col-span-1 flex items-center lg:justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditDishModal(item)}
                          className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-amber-400 border border-slate-800 hover:border-amber-500/40 transition"
                          title={`Edit ${item.name}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDish(item)}
                          className="p-2 rounded-xl bg-slate-950 hover:bg-rose-950 text-slate-400 hover:text-rose-400 border border-slate-800 hover:border-rose-700/60 transition"
                          title={`Delete ${item.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Add New Dish Modal */}
          {showAddDishModal && (
            <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-black text-white flex items-center gap-2">
                    {editingDishId ? (
                      <Pencil className="w-4 h-4 text-amber-400" />
                    ) : (
                      <Plus className="w-4 h-4 text-orange-400" />
                    )}
                    <span>{editingDishId ? 'Edit Menu Dish' : 'Add New Menu Dish'}</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowAddDishModal(false)}
                    className="p-1.5 rounded-full bg-slate-800 text-slate-300 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleCreateDish} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">Dish Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Paneer Tikka"
                        value={newDish.name}
                        onChange={(e) => setNewDish({ ...newDish, name: e.target.value })}
                        className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-700 text-white rounded-xl outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">Price ($) *</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        placeholder="13.51"
                        value={newDish.price}
                        onChange={(e) => setNewDish({ ...newDish, price: e.target.value })}
                        className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-700 text-white rounded-xl outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">Existing Category</label>
                      <select
                        value={newDish.category_id}
                        onChange={(e) => setNewDish({ ...newDish, category_id: e.target.value, category_name: '' })}
                        className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-700 text-white rounded-xl outline-none focus:ring-2 focus:ring-orange-500"
                      >
                        <option value="">-- Or type new category --</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">New Category Name</label>
                      <input
                        type="text"
                        disabled={!!newDish.category_id}
                        placeholder="e.g. Chef Specials"
                        value={newDish.category_name}
                        onChange={(e) => setNewDish({ ...newDish, category_name: e.target.value })}
                        className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-700 text-white rounded-xl outline-none focus:ring-2 focus:ring-orange-500 disabled:opacity-40"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">Description</label>
                    <textarea
                      rows={2}
                      placeholder="Short appetizing description for diners & Waiter Venky..."
                      value={newDish.description}
                      onChange={(e) => setNewDish({ ...newDish, description: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-700 text-white rounded-xl outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1.5">Dietary & Spice Tags</label>
                    <div className="flex flex-wrap gap-1.5">
                      {['Vegetarian', 'Non-Vegetarian', 'Spicy', 'Mild', 'Seafood', 'Gluten-Free', 'Jain'].map((tag) => {
                        const active = newDish.tags.includes(tag);
                        return (
                          <button
                            type="button"
                            key={tag}
                            onClick={() => toggleNewDishTag(tag)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${
                              active
                                ? 'bg-orange-600 text-white border-orange-400'
                                : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                            }`}
                          >
                            {tag}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowAddDishModal(false)}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 text-slate-300 hover:text-white"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-orange-600 to-amber-600 text-white shadow-lg shadow-orange-600/30"
                    >
                      {editingDishId ? 'Update Dish' : 'Save Dish to DB'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: CUSTOMER ORDERS */}
      {activeTab === 'orders' && (
        <div className="space-y-5">
          {/* Top Order KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <button
              type="button"
              onClick={() => setOrderStatusFilter('ALL')}
              className={`text-left p-4 rounded-lg border-2 transition-all ${
                orderStatusFilter === 'ALL'
                  ? 'bg-orange-950/25 border-orange-400 shadow-lg'
                  : 'bg-slate-900/80 border-orange-500/40 hover:border-orange-400'
              }`}
            >
              <div className="text-[11px] font-bold uppercase tracking-wider text-orange-400">Total Orders</div>
              <div className="mt-1.5 flex items-baseline justify-between">
                <span className="text-2xl font-black text-white tabular-nums">{orders.length}</span>
                <span className="text-[11px] font-semibold text-slate-300">All tables</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setOrderStatusFilter(orderStatusFilter === 'pending' ? 'ALL' : 'pending')}
              className={`text-left p-4 rounded-lg border-2 transition-all ${
                orderStatusFilter === 'pending'
                  ? 'bg-rose-950/35 border-rose-400 shadow-lg'
                  : 'bg-slate-900/80 border-rose-500/40 hover:border-rose-400'
              }`}
            >
              <div className="text-[11px] font-bold uppercase tracking-wider text-rose-400">Pending</div>
              <div className="mt-1.5 flex items-baseline justify-between">
                <span className="text-2xl font-black text-white tabular-nums">
                  {orders.filter((o) => o.status === 'pending').length}
                </span>
                <span className="text-[11px] font-semibold text-rose-400">New orders</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setOrderStatusFilter(orderStatusFilter === 'preparing' ? 'ALL' : 'preparing')}
              className={`text-left p-4 rounded-lg border-2 transition-all ${
                orderStatusFilter === 'preparing'
                  ? 'bg-amber-950/35 border-amber-400 shadow-lg'
                  : 'bg-slate-900/80 border-amber-500/40 hover:border-amber-400'
              }`}
            >
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">Preparing</div>
              <div className="mt-1.5 flex items-baseline justify-between">
                <span className="text-2xl font-black text-white tabular-nums">
                  {orders.filter((o) => o.status === 'preparing').length}
                </span>
                <span className="text-[11px] font-semibold text-amber-400">In kitchen</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setOrderStatusFilter(orderStatusFilter === 'served' ? 'ALL' : 'served')}
              className={`text-left p-4 rounded-lg border-2 transition-all ${
                orderStatusFilter === 'served'
                  ? 'bg-emerald-950/35 border-emerald-400 shadow-lg'
                  : 'bg-slate-900/80 border-emerald-500/40 hover:border-emerald-400'
              }`}
            >
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">Ready / Served</div>
              <div className="mt-1.5 flex items-baseline justify-between">
                <span className="text-2xl font-black text-white tabular-nums">
                  {orders.filter((o) => o.status === 'ready' || o.status === 'served').length}
                </span>
                <span className="text-[11px] font-semibold text-emerald-400">Completed</span>
              </div>
            </button>
          </div>

          {/* Orders Header & Filter Bar */}
          <div className="bg-slate-900/90 border border-orange-500/35 p-5 rounded-lg shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="font-black text-lg text-white tracking-tight">Customer Table Orders</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Live orders placed by diners from their table QR menu. Update kitchen status in 1 click.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center bg-slate-950 p-1 rounded-md border border-slate-700">
                {[
                  { id: 'ALL', label: 'All' },
                  { id: 'pending', label: 'Pending' },
                  { id: 'preparing', label: 'Preparing' },
                  { id: 'ready', label: 'Ready' },
                  { id: 'served', label: 'Served' }
                ].map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setOrderStatusFilter(pill.id)}
                    className={`px-3 py-1.5 rounded text-[11px] font-bold transition ${
                      orderStatusFilter === pill.id
                        ? 'bg-orange-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={loadDashboardData}
                className="px-3.5 py-2 rounded-md text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 transition flex items-center space-x-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {/* Orders Cards Grid */}
          {filteredOrders.length === 0 ? (
            <div className="bg-slate-900/90 border border-slate-700 rounded-lg p-12 text-center space-y-2">
              <ClipboardList className="w-8 h-8 text-slate-500 mx-auto" />
              <p className="text-sm font-bold text-slate-300">No customer orders yet</p>
              <p className="text-xs text-slate-500">
                When diners add dishes from the menu and click &ldquo;Place Order&rdquo;, they will appear right here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredOrders.map((order) => {
                const statusColor =
                  order.status === 'pending'
                    ? 'border-rose-500/55'
                    : order.status === 'preparing'
                    ? 'border-amber-500/55'
                    : order.status === 'ready'
                    ? 'border-blue-500/55'
                    : order.status === 'served'
                    ? 'border-emerald-500/55'
                    : 'border-slate-700';

                const badgeColor =
                  order.status === 'pending'
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    : order.status === 'preparing'
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    : order.status === 'ready'
                    ? 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                    : order.status === 'served'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-slate-800 text-slate-400 border-slate-700';

                return (
                  <div
                    key={order.id}
                    className={`bg-slate-900 rounded-lg border-2 ${statusColor} p-5 shadow-xl flex flex-col justify-between space-y-4`}
                  >
                    {/* Card Header */}
                    <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-base font-black text-white">Order #{order.id}</span>
                          <span className="text-xs font-extrabold px-2.5 py-0.5 rounded bg-orange-600/20 text-orange-300 border border-orange-500/40">
                            Table #{order.table_number}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-1">
                          <Clock className="w-3 h-3" />
                          <span>{new Date(order.created_at).toLocaleString()}</span>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className={`inline-block text-[11px] font-black uppercase px-2.5 py-1 rounded border ${badgeColor}`}>
                          {order.status}
                        </span>
                        <div className="text-lg font-black text-white tabular-nums mt-1">
                          ${order.total_amount.toFixed(2)}
                        </div>
                      </div>
                    </div>

                    {/* Order Items */}
                    <div className="space-y-2">
                      {(order.items || []).map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between text-xs bg-slate-950/80 border border-slate-800 px-3 py-2 rounded-md"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="px-2 py-0.5 rounded bg-slate-800 text-orange-400 font-black tabular-nums">
                              {item.quantity}×
                            </span>
                            <span className="font-bold text-slate-200 truncate">{item.item_name}</span>
                          </div>
                          <span className="font-extrabold text-white tabular-nums shrink-0">
                            ${(item.unit_price * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Kitchen Status Action Buttons */}
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800">
                      {order.status !== 'preparing' && order.status !== 'served' && order.status !== 'cancelled' && (
                        <button
                          type="button"
                          onClick={() => handleUpdateOrderStatus(order.id, 'preparing')}
                          className="px-3 py-1.5 rounded-md text-[11px] font-black bg-amber-600 hover:bg-amber-500 text-white border border-amber-400/50 transition"
                        >
                          Start Preparing
                        </button>
                      )}
                      {order.status !== 'ready' && order.status !== 'served' && order.status !== 'cancelled' && (
                        <button
                          type="button"
                          onClick={() => handleUpdateOrderStatus(order.id, 'ready')}
                          className="px-3 py-1.5 rounded-md text-[11px] font-black bg-blue-600 hover:bg-blue-500 text-white border border-blue-400/50 transition"
                        >
                          Mark Ready
                        </button>
                      )}
                      {order.status !== 'served' && order.status !== 'cancelled' && (
                        <button
                          type="button"
                          onClick={() => handleUpdateOrderStatus(order.id, 'served')}
                          className="px-3 py-1.5 rounded-md text-[11px] font-black bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-400/50 transition"
                        >
                          Mark Served
                        </button>
                      )}
                      {order.status !== 'cancelled' && order.status !== 'served' && (
                        <button
                          type="button"
                          onClick={() => handleUpdateOrderStatus(order.id, 'cancelled')}
                          className="ml-auto px-3 py-1.5 rounded-md text-[11px] font-bold bg-rose-950/80 hover:bg-rose-900 text-rose-300 border border-rose-700/60 transition"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: TABLE QR CODES (Admin Only Standee Generator) */}
      {activeTab === 'tables' && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-orange-500/40 p-5 rounded-lg shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="font-black text-base text-white">Table QR Code Manager</h3>
              <p className="text-xs text-slate-400">
                Every table standee has its own unique QR code for diners to scan.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {onOpenGallery && (
                <button
                  type="button"
                  onClick={onOpenGallery}
                  className="px-4 py-2 rounded-md text-xs font-black bg-orange-600 hover:bg-orange-500 text-white border border-amber-400/50 transition flex items-center space-x-1.5 shadow-lg shadow-orange-600/20"
                >
                  <QrCode className="w-4 h-4" />
                  <span>Print All Table Standees</span>
                </button>
              )}

              <form onSubmit={handleAddTable} className="flex items-center space-x-2">
                <input
                  type="number"
                  placeholder="Table #"
                  value={newTableNum}
                  onChange={(e) => setNewTableNum(e.target.value)}
                  className="w-24 px-3 py-2 text-xs bg-slate-950 border border-slate-700 text-white rounded-md focus:ring-2 focus:ring-orange-500 outline-none font-bold"
                  required
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-md text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 transition flex items-center space-x-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Table</span>
                </button>
              </form>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {tables.map((t) => (
              <div
                key={t.id}
                className="bg-slate-900 rounded-lg border-2 border-amber-500/35 hover:border-orange-400 p-4 shadow-xl flex flex-col items-center text-center transition group"
              >
                <div className="w-full flex items-center justify-between text-xs mb-2.5">
                  <span className="font-black text-white text-sm">Table #{t.table_number}</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-bold px-2 py-0.5 rounded">
                      Active
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteTable(t)}
                      className="p-1 rounded-md bg-slate-950 hover:bg-rose-950 text-slate-400 hover:text-rose-400 border border-slate-700 hover:border-rose-500/60 transition"
                      title={`Delete Table #${t.table_number}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Scannable High-Res QR Image */}
                {t.qr_code_image && (
                  <div className="p-3 bg-white rounded-md border border-slate-300 shadow-inner mb-3 transition group-hover:scale-105">
                    <img
                      src={t.qr_code_image}
                      alt={`Table ${t.table_number} QR Code`}
                      className="w-36 h-36 object-contain"
                    />
                  </div>
                )}

                <div className="text-[11px] text-slate-400 mb-3 truncate w-full font-mono">
                  ID: {t.qr_identifier}
                </div>

                <div className="w-full flex space-x-2">
                  <a
                    href={`/?restaurant=${restaurantId}&table=${t.table_number}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 py-2 px-3 rounded-md text-xs font-black bg-orange-600 hover:bg-orange-500 text-white border border-amber-400/40 transition flex items-center justify-center space-x-1 shadow-md shadow-orange-600/20"
                  >
                    <span>Open Table</span>
                  </a>
                  <a
                    href={t.qr_code_image}
                    download={`Table_${t.table_number}_QR.png`}
                    className="p-2 rounded-md text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 transition"
                    title="Download Standee PNG"
                  >
                    <Download className="w-4 h-4" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: OVERVIEW & ANALYTICS */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
            <div className="bg-slate-900 p-5 rounded-lg border-2 border-orange-500/45 shadow-xl">
              <div className="flex items-center justify-between text-orange-400 text-xs font-bold mb-1">
                <span>Total QR Scans</span>
                <QrCode className="w-4 h-4 text-orange-400" />
              </div>
              <div className="text-2xl font-black text-white tabular-nums">{analytics?.total_qr_scans || 0}</div>
              <span className="text-[10px] text-emerald-400 font-bold">Diners seated via QR</span>
            </div>

            <div className="bg-slate-900 p-5 rounded-lg border-2 border-blue-500/45 shadow-xl">
              <div className="flex items-center justify-between text-blue-400 text-xs font-bold mb-1">
                <span>Menu Views</span>
                <Eye className="w-4 h-4 text-blue-400" />
              </div>
              <div className="text-2xl font-black text-white tabular-nums">{analytics?.total_menu_views || 0}</div>
              <span className="text-[10px] text-blue-300 font-semibold">Digital menu browsing</span>
            </div>

            <div className="bg-slate-900 p-5 rounded-lg border-2 border-amber-500/45 shadow-xl">
              <div className="flex items-center justify-between text-amber-400 text-xs font-bold mb-1">
                <span>AI Interactions</span>
                <Sparkles className="w-4 h-4 text-amber-400" />
              </div>
              <div className="text-2xl font-black text-white tabular-nums">{analytics?.total_ai_conversations || 0}</div>
              <span className="text-[10px] text-amber-400 font-bold">Voice &amp; query sessions</span>
            </div>

            <div className="bg-slate-900 p-5 rounded-lg border-2 border-purple-500/45 shadow-xl">
              <div className="flex items-center justify-between text-purple-400 text-xs font-bold mb-1">
                <span>Kids Fun Zone</span>
                <Gamepad2 className="w-4 h-4 text-purple-400" />
              </div>
              <div className="text-2xl font-black text-white tabular-nums">{analytics?.total_game_activity || 0}</div>
              <span className="text-[10px] text-purple-400 font-bold">Mini-game plays</span>
            </div>
          </div>

          {/* Popular Categories */}
          <div className="bg-slate-900 p-6 rounded-lg border border-indigo-500/40 shadow-xl space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-black text-base text-white">Popular Menu Categories &amp; Distribution</h3>
                <p className="text-xs text-slate-400">Dish count &amp; engagement share across all menu categories</p>
              </div>
              <span className="text-xs font-bold px-3 py-1 rounded-md bg-indigo-500/15 text-indigo-300 border border-indigo-500/40 self-start sm:self-auto">
                {(analytics?.popular_categories || []).length} Categories
              </span>
            </div>

            {(() => {
              const sortedCats = [...(analytics?.popular_categories || [])].sort(
                (a, b) => (b.item_count || b.interest_score || 0) - (a.item_count || a.interest_score || 0)
              );
              const maxScore = Math.max(...sortedCats.map((c) => c.item_count || c.interest_score || 1), 1);

              return (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  {/* Left: Clean Donut Chart without overlapping outer labels */}
                  <div className="lg:col-span-5 h-72 relative flex items-center justify-center bg-slate-950/60 border border-slate-800 rounded-lg p-3">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={sortedCats}
                          dataKey="item_count"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={62}
                          outerRadius={98}
                          paddingAngle={2}
                          stroke="#0f172a"
                          strokeWidth={2}
                        >
                          {sortedCats.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#020617',
                            border: '1px solid rgba(99, 102, 241, 0.5)',
                            borderRadius: '8px',
                            color: '#f8fafc',
                            fontSize: '12px',
                            fontWeight: 700
                          }}
                          itemStyle={{ color: '#fbbf24' }}
                          formatter={(value, name) => [`${value} dishes`, name]}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-2xl font-black text-white tabular-nums">{dailyMenu.length}</span>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Dishes</span>
                    </div>
                  </div>

                  {/* Right: Clean Ranked Category Breakdown */}
                  <div className="lg:col-span-7 max-h-72 overflow-y-auto pr-1 space-y-2.5">
                    {sortedCats.map((cat, idx) => {
                      const val = cat.item_count || 0;
                      const pct = Math.max(6, Math.round((val / maxScore) * 100));
                      const color = COLORS[idx % COLORS.length];
                      return (
                        <div
                          key={cat.name}
                          className="bg-slate-950/70 border border-slate-800 hover:border-indigo-500/40 rounded-md px-3.5 py-2.5 transition"
                        >
                          <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-2.5 h-2.5 rounded-sm shrink-0"
                                style={{ backgroundColor: color }}
                              />
                              <span className="font-bold text-slate-200 truncate">{cat.name}</span>
                            </div>
                            <span className="font-black text-white tabular-nums shrink-0">
                              {val} <span className="text-[10px] font-semibold text-slate-400">dishes</span>
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-800 rounded-sm overflow-hidden">
                            <div
                              className="h-full rounded-sm transition-all"
                              style={{ width: `${pct}%`, backgroundColor: color }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* TAB 4: CUSTOMER AI INTERACTIONS */}
      {activeTab === 'chats' && (
        <div className="bg-slate-900 rounded-lg border border-amber-500/40 p-5 shadow-xl space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="font-black text-base text-white">Recent Customer AI Sessions</h3>
            <p className="text-xs text-slate-400">Live conversation transcripts between diners and the AI waiter</p>
          </div>

          {chatSessions.length === 0 ? (
            <p className="text-center py-8 text-xs text-slate-500">No active chat sessions recorded yet.</p>
          ) : (
            <div className="space-y-4">
              {chatSessions.map((session, idx) => (
                <div key={idx} className="p-4 rounded-lg bg-slate-950 border border-orange-500/35 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-orange-400">
                      📍 Table #{session.table_number} • {session.started_at}
                    </span>
                    <span className="text-slate-400">{session.message_count} messages</span>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    {session.messages.map((m, mIdx) => (
                      <div
                        key={mIdx}
                        className={`text-xs p-2.5 rounded-md max-w-[85%] leading-relaxed ${
                          m.sender === 'customer'
                            ? 'bg-orange-600/20 text-orange-200 border border-orange-500/40 ml-auto'
                            : 'bg-slate-800/80 text-slate-200 border border-slate-600 mr-auto'
                        }`}
                      >
                        <span className="font-black capitalize text-amber-400">{m.sender}: </span>
                        {m.message}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      </div>
    </div>
  );
}

export default OwnerDashboard;
