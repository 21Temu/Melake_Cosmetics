import { FormEvent, ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Banknote,
  Boxes,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Download,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Package,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Store,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { confirmModal, toast } from '../components/MessageModal';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { t } from '../i18n';
import { apiClient } from '../api/client';
import { useAuthStore } from '../store/useAuthStore';

type AdminTab = 'overview' | 'orders' | 'products' | 'customers' | 'banks' | 'system';
type ApiPage<T> = { results: T[]; count: number };

interface DashboardSummary {
  total_orders: number;
  pending_orders: number;
  total_revenue: number;
  total_products: number;
  active_products: number;
  low_stock_products: number;
  total_users: number;
  active_users: number;
  total_banks: number;
  sales: { date: string; orders: number; revenue: number }[];
  order_statuses: { status: string; count: number }[];
  recent_orders: AdminOrder[];
}

interface AdminOrder {
  order_id: number;
  order_number: string;
  customer?: string;
  user?: number;
  product?: number;
  payment?: number | null;
  payment_method?: 'bank_transfer' | 'chapa' | '';
  bank_name?: string;
  payment_display_image?: string;
  name?: string;
  phone_number?: string;
  address?: string;
  quantity?: number;
  product_image?: string | null;
  product_name: string;
  amount: number | string;
  status: string;
  cancellation_reason?: string | null;
  payment_image?: string | null;
  created_at: string;
}

interface AdminProduct {
  product_id: number;
  product_name: string;
  description: string;
  price: string | number;
  stock: number;
  product_image: string | null;
  status: boolean;
  category: number;
  category_name?: string;
}

interface AdminUser {
  id: number;
  username: string;
  email: string;
  full_name: string;
  phone_number: string;
  address?: string;
  is_deleted: boolean;
  deleted_at?: string | null;
  restore_until?: string | null;
  is_active: boolean;
  is_superuser: boolean;
  date_joined: string;
}

interface AdminBank {
  id: number;
  bank_name: string;
  account_number: string;
}

interface AdminCategory {
  category_id: number;
  name: string;
}

interface ProductDraft {
  product_name: string;
  description: string;
  price: string;
  stock: string;
  category: string;
  status: boolean;
  product_image: File | null;
}

interface UserDraft {
  username: string;
  email: string;
  profile_full_name: string;
  profile_phone_number: string;
  password: string;
  is_active: boolean;
  is_superuser: boolean;
}

interface MaintenanceSettings {
  maintenance_mode: boolean;
  maintenance_message: string;
}

const PAGE_SIZE_OPTIONS = [10, 50, 100];
const ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
const DEFAULT_MAINTENANCE_MESSAGE = 'Our store is temporarily closed for maintenance. Please check back soon.';

const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'banks', label: 'Bank accounts', icon: Banknote },
  { id: 'system', label: 'System', icon: Settings },
];

const emptySummary: DashboardSummary = {
  total_orders: 0,
  pending_orders: 0,
  total_revenue: 0,
  total_products: 0,
  active_products: 0,
  low_stock_products: 0,
  total_users: 0,
  active_users: 0,
  total_banks: 0,
  sales: [],
  order_statuses: [],
  recent_orders: [],
};

function formatMoney(value: number | string) {
  return `${Number(value || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })} Birr`;
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function pageData<T>(data: any): ApiPage<T> {
  if (Array.isArray(data)) return { results: data, count: data.length };
  return { results: data?.results || [], count: data?.count || 0 };
}

function getMediaUrl(value: string | null) {
  if (!value) return '';
  if (/^https?:\/\//i.test(value)) return value;
  const apiOrigin = String(apiClient.defaults.baseURL || '').replace(/\/api\/?$/, '');
  return `${apiOrigin}${value.startsWith('/') ? value : `/${value}`}`;
}

export default function Admin() {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [summary, setSummary] = useState<DashboardSummary>(emptySummary);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(false);
  const [tableError, setTableError] = useState('');
  const [apiOnline, setApiOnline] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('');
  const [showDeletedUsers, setShowDeletedUsers] = useState(false);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [orderCustomer, setOrderCustomer] = useState<AdminUser | null>(null);
  const [orderDetailsLoading, setOrderDetailsLoading] = useState(false);
  const [orderDetailsError, setOrderDetailsError] = useState('');
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [customers, setCustomers] = useState<AdminUser[]>([]);
  const [banks, setBanks] = useState<AdminBank[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [rowCount, setRowCount] = useState(0);
  const [productModal, setProductModal] = useState<AdminProduct | null | undefined>();
  const [bankModal, setBankModal] = useState<AdminBank | null | undefined>();
  const [categoryModal, setCategoryModal] = useState(false);
  const [categoryName, setCategoryName] = useState('');
  const [userModal, setUserModal] = useState<AdminUser | null | undefined>();
  const [userDraft, setUserDraft] = useState<UserDraft>({
    username: '',
    email: '',
    profile_full_name: '',
    profile_phone_number: '',
    password: '',
    is_active: true,
    is_superuser: false,
  });
  const [cancelOrderModal, setCancelOrderModal] = useState<AdminOrder | null>(null);
  const [cancellationReason, setCancellationReason] = useState('');
  const [maintenance, setMaintenance] = useState<MaintenanceSettings>({
    maintenance_mode: false,
    maintenance_message: DEFAULT_MAINTENANCE_MESSAGE,
  });
  const [savingMaintenance, setSavingMaintenance] = useState(false);
  const [saving, setSaving] = useState(false);
  const [productDraft, setProductDraft] = useState<ProductDraft>({
    product_name: '',
    description: '',
    price: '',
    stock: '',
    category: '',
    status: true,
    product_image: null,
  });
  const [bankDraft, setBankDraft] = useState({ bank_name: '', account_number: '' });
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const loadSummary = useCallback(async () => {
    setSummaryLoading(true);
    try {
      const response = await apiClient.get('admin/dashboard/');
      setSummary({ ...emptySummary, ...response.data });
      setApiOnline(true);
    } catch (error) {
      console.error('Unable to load admin dashboard:', error);
      setApiOnline(false);
      toast.error(t('Could not load dashboard data. Check the API connection and try again.'));
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  const loadMaintenance = useCallback(async () => {
    try {
      const response = await apiClient.get('system/status/');
      setMaintenance(response.data);
    } catch (error) {
      console.error('Unable to load maintenance settings:', error);
      toast.error(t('Could not load maintenance settings.'));
    }
  }, []);

  const loadTable = useCallback(async () => {
    if (activeTab === 'overview' || activeTab === 'system') return;
    setTableLoading(true);
    setTableError('');
    try {
      const endpoint = {
        orders: 'orders/',
        products: 'products/',
        customers: showDeletedUsers ? 'users/?deleted=true' : 'users/',
        banks: 'banks/',
      }[activeTab];
      const params = new URLSearchParams({
        page: String(page),
        page_size: String(pageSize),
      });
      if (activeTab === 'orders' && orderStatusFilter) params.set('status', orderStatusFilter);
      const response = await apiClient.get(`${endpoint}${endpoint.includes('?') ? '&' : '?'}${params}`);
      const payload = pageData<any>(response.data);
      setRowCount(payload.count);
      if (activeTab === 'orders') setOrders(payload.results);
      if (activeTab === 'products') {
        setProducts(payload.results);
        const categoryResponse = await apiClient.get('categories/?page=1');
        setCategories(pageData<AdminCategory>(categoryResponse.data).results);
      }
      if (activeTab === 'customers') setCustomers(payload.results);
      if (activeTab === 'banks') setBanks(payload.results);
    } catch (error) {
      console.error(`Unable to load ${activeTab}:`, error);
      setTableError(`Unable to load ${activeTab}. Please try again.`);
      toast.error(t('Unable to load {section}.', { section: t(activeTab) }));
    } finally {
      setTableLoading(false);
    }
  }, [activeTab, page, pageSize, orderStatusFilter, showDeletedUsers]);

  useEffect(() => {
    void loadSummary();
    void loadMaintenance();
  }, [loadMaintenance, loadSummary]);

  useEffect(() => {
    void loadTable();
  }, [loadTable]);

  const selectTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setPage(1);
    setSearch('');
    if (tab !== 'orders') setOrderStatusFilter('');
    if (tab !== 'customers') setShowDeletedUsers(false);
  };

  const afterMutation = async () => {
    await Promise.all([loadSummary(), loadTable()]);
  };

  const filteredOrders = useMemo(
    () => orders.filter((order) =>
      `${order.order_number} ${order.customer} ${order.product_name} ${order.status}`
        .toLowerCase()
        .includes(search.toLowerCase()),
    ),
    [orders, search],
  );
  const filteredProducts = useMemo(
    () => products.filter((product) =>
      `${product.product_name} ${product.category_name || ''}`
        .toLowerCase()
        .includes(search.toLowerCase()),
    ),
    [products, search],
  );
  const filteredCustomers = useMemo(
    () => customers.filter((customer) =>
      `${customer.username} ${customer.email} ${customer.full_name}`
        .toLowerCase()
        .includes(search.toLowerCase()),
    ),
    [customers, search],
  );
  const filteredBanks = useMemo(
    () => banks.filter((bank) =>
      `${bank.bank_name} ${bank.account_number}`.toLowerCase().includes(search.toLowerCase()),
    ),
    [banks, search],
  );

  const updateOrderStatus = async (order: AdminOrder, status: string, reason?: string) => {
    try {
      const response = await apiClient.patch(`orders/${order.order_id}/`, {
        status,
        ...(status === 'cancelled' ? { cancellation_reason: reason } : {}),
      });
      setSelectedOrder((current) => current?.order_id === order.order_id
        ? {
          ...current,
          ...response.data,
          product_image: response.data.product_image || current.product_image,
          product_name: response.data.product_name || current.product_name,
        }
        : current);
      toast.success(t('Order #{number} updated.', { number: order.order_number }));
      setCancelOrderModal(null);
      setCancellationReason('');
      await afterMutation();
    } catch (error) {
      console.error('Unable to update order:', error);
      toast.error(t('Could not update this order.'));
    }
  };

  const openOrderDetails = async (order: AdminOrder) => {
    setSelectedOrder(order);
    setOrderCustomer(null);
    setOrderDetailsError('');
    setOrderDetailsLoading(true);
    try {
      const response = await apiClient.get(`orders/${order.order_id}/`);
      let details: AdminOrder = response.data;
      setSelectedOrder(details);
      const detailErrors: string[] = [];

      if (!details.product_image && details.product) {
        try {
          const productResponse = await apiClient.get(`products/${details.product}/`);
          details = {
            ...details,
            product_image: productResponse.data.product_image,
            product_name: details.product_name || productResponse.data.product_name,
          };
        } catch (productError) {
          console.error('Unable to load order product image:', productError);
          detailErrors.push('The product image could not be loaded.');
        }
      }
      setSelectedOrder(details);

      if (details.user) {
        try {
          const customerResponse = await apiClient.get(`users/${details.user}/`);
          setOrderCustomer(customerResponse.data);
        } catch (customerError) {
          console.error('Unable to load order customer details:', customerError);
          detailErrors.push('Some customer account details could not be loaded.');
        }
      }
      setOrderDetailsError(detailErrors.join(' '));
    } catch (error) {
      console.error('Unable to load order details:', error);
      setOrderDetailsError('Order details could not be fully loaded. The order information available is shown below.');
    } finally {
      setOrderDetailsLoading(false);
    }
  };

  const toggleCustomerFlag = async (customer: AdminUser) => {
    try {
      await apiClient.patch(`users/${customer.id}/`, { is_active: !customer.is_active });
      toast.success(t('Customer status updated.'));
      await afterMutation();
    } catch (error) {
      console.error('Unable to update customer:', error);
      toast.error(t('Could not update this account.'));
    }
  };

  const openNewCustomer = () => {
    setUserDraft({
      username: '',
      email: '',
      profile_full_name: '',
      profile_phone_number: '',
      password: '',
      is_active: true,
      is_superuser: false,
    });
    setUserModal(null);
  };

  const openEditCustomer = (customer: AdminUser) => {
    setUserDraft({
      username: customer.username,
      email: customer.email || '',
      profile_full_name: customer.full_name || '',
      profile_phone_number: customer.phone_number || '',
      password: '',
      is_active: customer.is_active,
      is_superuser: customer.is_superuser,
    });
    setUserModal(customer);
  };

  const saveCustomer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!userModal && userDraft.password.length < 8) {
      toast.error(t('New account passwords must be at least 8 characters.'));
      return;
    }
    setSaving(true);
    const payload = {
      username: userDraft.username,
      email: userDraft.email,
      profile_full_name: userDraft.profile_full_name,
      profile_phone_number: userDraft.profile_phone_number,
      is_active: userDraft.is_active,
      is_staff: userDraft.is_superuser,
      is_superuser: userDraft.is_superuser,
      ...(userDraft.password ? { password: userDraft.password } : {}),
    };
    try {
      if (userModal) {
        await apiClient.patch(`users/${userModal.id}/`, payload);
        toast.success(t('Account updated.'));
      } else {
        await apiClient.post('users/', payload);
        toast.success(t('Account created.'));
      }
      setUserModal(undefined);
      await afterMutation();
    } catch (error: any) {
      console.error('Unable to save account:', error);
      const detail = error.response?.data;
      toast.error(typeof detail === 'object' ? JSON.stringify(detail) : t('Could not save this account.'));
    } finally {
      setSaving(false);
    }
  };

  const deleteCustomer = async (customer: AdminUser) => {
    if (!await confirmModal(
      `${customer.username} will be disabled and hidden from active accounts. Order and payment history will be kept. You can restore this account for seven days.`,
      'Delete account',
    )) return;
    try {
      await apiClient.delete(`users/${customer.id}/`);
      toast.success(t('Account deleted. You can restore it from Recently deleted for seven days.'));
      await afterMutation();
    } catch (error: any) {
      console.error('Unable to delete account:', error);
      const detail = error.response?.data?.detail;
      toast.error(detail || t('Could not delete this account.'));
    }
  };

  const restoreCustomer = async (customer: AdminUser) => {
    try {
      await apiClient.post(`users/${customer.id}/restore/`);
      toast.success(t('{username} has been restored.', { username: customer.username }));
      await afterMutation();
    } catch (error: any) {
      console.error('Unable to restore account:', error);
      toast.error(error.response?.data?.detail || t('Could not restore this account.'));
    }
  };

  const openNewProduct = () => {
    setProductDraft({
      product_name: '',
      description: '',
      price: '',
      stock: '',
      category: categories[0] ? String(categories[0].category_id) : '',
      status: true,
      product_image: null,
    });
    setProductModal(null);
  };

  const openEditProduct = (product: AdminProduct) => {
    setProductDraft({
      product_name: product.product_name,
      description: product.description,
      price: String(product.price),
      stock: String(product.stock),
      category: String(product.category),
      status: product.status,
      product_image: null,
    });
    setProductModal(product);
  };

  const saveProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!productDraft.category) {
      toast.error(t('Create a category before adding a product.'));
      return;
    }
    setSaving(true);
    const formData = new FormData();
    formData.append('product_name', productDraft.product_name);
    formData.append('description', productDraft.description);
    formData.append('price', productDraft.price);
    formData.append('stock', productDraft.stock);
    formData.append('category', productDraft.category);
    formData.append('status', String(productDraft.status));
    if (productDraft.product_image) formData.append('product_image', productDraft.product_image);
    try {
      if (productModal) {
        await apiClient.patch(`products/${productModal.product_id}/`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success(t('Product updated.'));
      } else {
        await apiClient.post('products/', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success(t('Product added to your catalog.'));
      }
      setProductModal(undefined);
      await afterMutation();
    } catch (error: any) {
      console.error('Unable to save product:', error);
      const message = error.response?.data;
      toast.error(typeof message === 'object' ? JSON.stringify(message) : t('Could not save product.'));
    } finally {
      setSaving(false);
    }
  };

  const toggleProductVisibility = async (product: AdminProduct) => {
    try {
      await apiClient.patch(`products/${product.product_id}/`, { status: !product.status });
      toast.success(t(product.status ? 'Product hidden from the storefront.' : 'Product is visible in the storefront.'));
      await afterMutation();
    } catch (error) {
      console.error('Unable to update product visibility:', error);
      toast.error(t('Could not update product visibility.'));
    }
  };

  const deleteProduct = async (product: AdminProduct) => {
    if (!await confirmModal(`Permanently delete "${product.product_name}"? Products with existing orders or cart records cannot be deleted.`, 'Delete product')) return;
    try {
      await apiClient.delete(`products/${product.product_id}/`);
      toast.success(t('Product deleted.'));
      await afterMutation();
    } catch (error: any) {
      console.error('Unable to delete product:', error);
      toast.error(error.response?.data?.detail || t('Could not delete this product.'));
    }
  };

  const saveBank = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (bankModal) {
        await apiClient.patch(`banks/${bankModal.id}/`, bankDraft);
        toast.success(t('Bank account updated.'));
      } else {
        await apiClient.post('banks/', bankDraft);
        toast.success(t('Bank account added.'));
      }
      setBankModal(undefined);
      await afterMutation();
    } catch (error: any) {
      console.error('Unable to save bank account:', error);
      toast.error(t('Could not save this bank account.'));
    } finally {
      setSaving(false);
    }
  };

  const deleteBank = async (bank: AdminBank) => {
    if (!await confirmModal(`Delete the ${bank.bank_name} account ending ${bank.account_number.slice(-4)}?`, 'Delete account')) return;
    try {
      await apiClient.delete(`banks/${bank.id}/`);
      toast.success(t('Bank account removed.'));
      await afterMutation();
    } catch (error) {
      console.error('Unable to delete bank account:', error);
      toast.error(t('Could not remove this bank account.'));
    }
  };

  const saveCategory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      await apiClient.post('categories/', { name: categoryName });
      setCategoryName('');
      setCategoryModal(false);
      toast.success(t('Category created.'));
      await loadTable();
    } catch (error: any) {
      console.error('Unable to create category:', error);
      toast.error(t('Could not create category.'));
    } finally {
      setSaving(false);
    }
  };

  const saveMaintenance = async () => {
    if (maintenance.maintenance_mode && !maintenance.maintenance_message.trim()) {
      toast.error(t('Add a message customers should see before enabling maintenance.'));
      return;
    }
    setSavingMaintenance(true);
    try {
      const response = await apiClient.patch('system/status/', maintenance);
      setMaintenance(response.data);
      toast.success(t(response.data.maintenance_mode ? 'Maintenance mode enabled.' : 'Store is open to customers.'));
    } catch (error: any) {
      console.error('Unable to update maintenance settings:', error);
      toast.error(error.response?.data?.maintenance_message || t('Could not update maintenance settings.'));
    } finally {
      setSavingMaintenance(false);
    }
  };

  const exportCurrentPage = () => {
    const rows: Record<string, unknown>[] = {
      orders: filteredOrders,
      products: filteredProducts,
      customers: filteredCustomers,
      banks: filteredBanks,
    }[activeTab] as Record<string, unknown>[] | undefined || [];
    if (!rows.length) {
      toast.error(t('There is no data on this page to export.'));
      return;
    }
    const headers = Object.keys(rows[0]);
    const csv = [
      headers.join(','),
      ...rows.map((row) =>
        headers.map((header) => `"${String(row[header] ?? '').replace(/"/g, '""')}"`).join(','),
      ),
    ].join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `melake-${activeTab}-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const onLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const pageCount = Math.max(1, Math.ceil(rowCount / pageSize));
  const needsSearch = ['orders', 'products', 'customers', 'banks'].includes(activeTab);
  return (
    <div className="min-h-screen bg-[#f7f8fb] text-slate-800">
      <div className="mx-auto flex min-h-screen max-w-[1680px]">
        <aside className="hidden w-[252px] shrink-0 flex-col border-r border-slate-200/80 bg-white px-5 py-7 lg:flex">
          <Link to="/" className="mb-10 flex items-center gap-3 px-2">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#7b4b55] text-white shadow-lg shadow-rose-900/10">
              <Store size={21} />
            </span>
            <span>
              <span className="block font-serif text-lg font-semibold text-slate-900">Melake Mihiret</span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">{t('Admin studio')}</span>
            </span>
          </Link>

          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">{t('Workspace')}</p>
          <nav className="space-y-1">
            {navItems.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => selectTab(id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[13px] font-medium transition ${
                  activeTab === id
                    ? 'bg-[#f7eff0] text-[#7b4b55]'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon size={18} strokeWidth={1.8} />
                {t(label)}
                {id === 'orders' && summary.pending_orders > 0 && (
                  <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                    {summary.pending_orders}
                  </span>
                )}
              </button>
            ))}
            <Link
              to="/messages"
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[13px] font-medium text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <MessageSquare size={18} strokeWidth={1.8} />
              {t('Customer messages')}
            </Link>
          </nav>

          <div className="mt-auto">
            <div className="mb-4 rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-slate-700">
                <ShieldCheck size={16} className="text-emerald-600" />
                {t('Superadmin access')}
              </div>
              <p className="truncate text-xs text-slate-500">{user?.username}</p>
              <p className="mt-1 text-[10px] text-slate-400">{t('Full store management enabled')}</p>
            </div>
            <Link to="/" className="mb-1 flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-500 hover:bg-slate-50">
              <ExternalLink size={17} /> {t('View storefront')}
            </Link>
            <button onClick={onLogout} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm text-slate-500 hover:bg-rose-50 hover:text-rose-700">
              <LogOut size={17} /> {t('Sign out')}
            </button>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-7 lg:px-10">
            <div className="flex h-[72px] items-center justify-between gap-4">
              <div className="flex items-center gap-3 lg:hidden">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7b4b55] text-white"><Store size={19} /></span>
                <span className="font-serif font-semibold text-slate-900">{t('Admin studio')}</span>
              </div>
              <div className="hidden lg:block">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Melake Mihiret · {t('Workspace')}</p>
                <h1 className="mt-0.5 text-lg font-semibold text-slate-900">{t(navItems.find((item) => item.id === activeTab)?.label || '')}</h1>
              </div>
              <div className="ml-auto flex items-center gap-2 sm:gap-3">
                <LanguageSwitcher />
                {needsSearch && (
                  <label className="relative hidden sm:block">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder={t('Search {section}...', { section: t(activeTab) })}
                      className="h-10 w-56 rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs outline-none transition focus:border-[#b9818a] focus:bg-white"
                    />
                  </label>
                )}
                {activeTab !== 'overview' && activeTab !== 'system' && (
                  <button onClick={exportCurrentPage} className="hidden h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 sm:flex">
                    <Download size={15} /> {t('Export')}
                  </button>
                )}
                {activeTab === 'customers' && (
                  <button onClick={openNewCustomer} className="flex h-10 items-center gap-2 rounded-xl bg-[#7b4b55] px-4 text-xs font-semibold text-white shadow-sm hover:bg-[#68404a]">
                    <Plus size={16} /> {t('Add user')}
                  </button>
                )}
                <button
                  onClick={() => activeTab === 'overview' || activeTab === 'system' ? void loadSummary() : void loadTable()}
                  aria-label={t('Refresh data')}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50"
                >
                  <RefreshCw size={16} className={summaryLoading || tableLoading ? 'animate-spin' : ''} />
                </button>
                <div className="hidden h-9 w-px bg-slate-200 sm:block" />
                <div className="hidden text-right sm:block">
                  <p className="text-xs font-semibold text-slate-800">{user?.full_name || user?.username}</p>
                  <p className="text-[10px] text-slate-400">{t('Super administrator')}</p>
                </div>
                <button onClick={onLogout} aria-label={t('Sign out')} className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f4e8e9] text-sm font-bold text-[#7b4b55]">
                  {(user?.username || 'A').slice(0, 1).toUpperCase()}
                </button>
              </div>
            </div>
            <div className="-mx-4 flex gap-1 overflow-x-auto border-t border-slate-100 px-4 py-2 lg:hidden">
              {navItems.map(({ id, label }) => (
                <button key={id} onClick={() => selectTab(id)} className={`whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium ${activeTab === id ? 'bg-[#f7eff0] text-[#7b4b55]' : 'text-slate-500'}`}>
                  {t(label)}
                </button>
              ))}
              <Link to="/messages" className="whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium text-slate-500">
                {t('Messages')}
              </Link>
            </div>
          </header>

          <main className="px-4 py-6 sm:px-7 sm:py-8 lg:px-10 lg:py-9">
            <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-slate-400">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
                <h2 className="mt-1 font-serif text-2xl font-semibold text-slate-900 sm:text-3xl">
                  {activeTab === 'overview' ? t('Good to see you') : t(navItems.find((item) => item.id === activeTab)?.label || '')}
                  {activeTab === 'overview' && <span className="text-[#9b6972]">, {user?.full_name?.split(' ')[0] || user?.username}</span>}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {activeTab === 'overview'
                    ? t('Here is what is happening across your store today.')
                    : t('Manage your store {section} from one place.', { section: t(activeTab === 'customers' ? 'accounts' : activeTab) })}
                </p>
              </div>
              {activeTab === 'products' && (
                <div className="flex gap-2">
                  <button onClick={() => setCategoryModal(true)} className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50">
                    <Plus size={15} /> {t('Category')}
                  </button>
                  <button onClick={openNewProduct} className="flex h-10 items-center gap-2 rounded-xl bg-[#7b4b55] px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-[#68404a]">
                    <Plus size={16} /> {t('Add product')}
                  </button>
                </div>
              )}
              {activeTab === 'banks' && (
                <button
                  onClick={() => { setBankDraft({ bank_name: '', account_number: '' }); setBankModal(null); }}
                  className="flex h-10 items-center gap-2 rounded-xl bg-[#7b4b55] px-4 text-xs font-semibold text-white shadow-sm hover:bg-[#68404a]"
                >
                  <Plus size={16} /> {t('Add bank account')}
                </button>
              )}
            </div>

            {activeTab === 'overview' && (
              <Overview
                summary={summary}
                loading={summaryLoading}
                onOrders={() => selectTab('orders')}
                onOrderDetails={(order) => void openOrderDetails(order)}
              />
            )}
            {activeTab === 'orders' && (
              <section>
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-xs text-slate-500">{t('{count} orders total', { count: rowCount.toLocaleString() })}</p>
                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-2 text-[11px] text-slate-500">
                      {t('Status')}
                      <select
                        value={orderStatusFilter}
                        onChange={(event) => {
                          setOrderStatusFilter(event.target.value);
                          setPage(1);
                        }}
                        className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none focus:border-[#b9818a]"
                      >
                        <option value="">{t('All statuses')}</option>
                        {ORDER_STATUSES.map((status) => <option key={status} value={status}>{t(status)}</option>)}
                      </select>
                    </label>
                    <SearchInput value={search} onChange={setSearch} />
                  </div>
                </div>
                <Panel>
                  {tableError ? <ErrorState message={tableError} onRetry={() => void loadTable()} /> : tableLoading ? <LoadingState /> : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[900px] text-left">
                        <TableHead columns={['Order', 'Customer / product', 'Date', 'Amount', 'Payment method', 'Payment proof', 'Status / cancellation', 'Update']} />
                        <tbody className="divide-y divide-slate-100">
                          {filteredOrders.map((order) => (
                            <tr
                              key={order.order_id}
                              tabIndex={0}
                              aria-label={t('Open order {number} details', { number: order.order_number })}
                              onClick={() => void openOrderDetails(order)}
                              onKeyDown={(event) => {
                                if (event.target !== event.currentTarget) return;
                                if (event.key === 'Enter' || event.key === ' ') {
                                  event.preventDefault();
                                  void openOrderDetails(order);
                                }
                              }}
                              className="cursor-pointer hover:bg-slate-50/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#b9818a]"
                            >
                              <td className="px-5 py-4 text-xs font-semibold text-slate-800">
                                <span className="text-[#7b4b55]">#{order.order_number}</span>
                              </td>
                              <td className="px-5 py-4">
                                <span className="block text-xs font-medium text-slate-800">
                                  {order.name || order.customer || t('Customer')}
                                </span>
                                <p className="mt-1 max-w-[220px] truncate text-[11px] text-slate-400">{order.product_name}</p>
                              </td>
                              <td className="px-5 py-4 text-xs text-slate-500">{formatDate(order.created_at)}</td>
                              <td className="px-5 py-4 text-xs font-semibold text-slate-800">{formatMoney(order.amount)}</td>
                              <td className="px-5 py-4 text-xs text-slate-600">
                                <span className="font-medium">
                                  {order.payment_method === 'chapa'
                                    ? t('Chapa')
                                    : order.payment_method === 'bank_transfer'
                                      ? t('Bank transfer')
                                      : t('Not recorded')}
                                </span>
                                {order.payment_method === 'bank_transfer' && order.bank_name && (
                                  <span className="mt-1 block text-[11px] text-slate-400">{order.bank_name}</span>
                                )}
                              </td>
                              <td className="px-5 py-4">
                                {order.payment_method === 'chapa' ? (
                                  <span className="text-[11px] font-semibold text-[#7b4b55]">{t('Chapa confirmation')}</span>
                                ) : order.payment_image ? (
                                  <span className="text-[11px] font-semibold text-[#7b4b55]">{t('View proof')}</span>
                                ) : <span className="text-[11px] text-slate-400">{t('Not provided')}</span>}
                              </td>
                              <td className="px-5 py-4">
                                <StatusBadge status={order.status} />
                                {order.status.toLowerCase() === 'cancelled' && order.cancellation_reason && (
                                  <p className="mt-1 max-w-[190px] text-[10px] leading-4 text-rose-600" title={order.cancellation_reason}>{order.cancellation_reason}</p>
                                )}
                              </td>
                              <td className="px-5 py-4">
                                <select value={order.status.toLowerCase()} onClick={(event) => event.stopPropagation()} onChange={(event) => {
                                  const nextStatus = event.target.value;
                                  if (nextStatus === 'cancelled' && order.status.toLowerCase() !== 'cancelled') {
                                    setCancellationReason('');
                                    setCancelOrderModal(order);
                                  } else {
                                    void updateOrderStatus(order, nextStatus);
                                  }
                                }} className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] text-slate-600 outline-none focus:border-[#b9818a]">
                                  {['pending', 'processing', 'shipped', 'delivered', 'cancelled'].map((status) => <option key={status} value={status}>{status[0].toUpperCase() + status.slice(1)}</option>)}
                                </select>
                              </td>
                            </tr>
                          ))}
                          {!filteredOrders.length && <EmptyTable colSpan={7} text="No orders found on this page." />}
                        </tbody>
                      </table>
                    </div>
                  )}
                  {!tableLoading && !tableError && <Pagination page={page} pageCount={pageCount} pageSize={pageSize} rowCount={rowCount} onChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />}
                </Panel>
              </section>
            )}
            {activeTab === 'products' && (
              <section>
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-xs text-slate-500">{rowCount.toLocaleString()} products in your catalog</p>
                  <SearchInput value={search} onChange={setSearch} />
                </div>
                <Panel>
                  {tableError ? <ErrorState message={tableError} onRetry={() => void loadTable()} /> : tableLoading ? <LoadingState /> : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[740px] text-left">
                        <TableHead columns={['Product', 'Category', 'Price', 'Stock', 'Visibility', 'Actions']} />
                        <tbody className="divide-y divide-slate-100">
                          {filteredProducts.map((product) => (
                            <tr key={product.product_id} className="hover:bg-slate-50/70">
                              <td className="px-5 py-3.5">
                                <div className="flex items-center gap-3">
                                  {product.product_image ? <img src={getMediaUrl(product.product_image)} alt="" className="h-10 w-10 rounded-xl object-cover" /> : <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f7eff0] text-[#9b6972]"><Package size={17} /></span>}
                                  <span className="max-w-[200px] truncate text-xs font-semibold text-slate-800">{product.product_name}</span>
                                </div>
                              </td>
                              <td className="px-5 py-4 text-xs text-slate-500">{product.category_name || `Category ${product.category}`}</td>
                              <td className="px-5 py-4 text-xs font-medium text-slate-700">{formatMoney(product.price)}</td>
                              <td className="px-5 py-4"><span className={`text-xs font-semibold ${product.stock <= 5 ? 'text-amber-700' : 'text-slate-700'}`}>{product.stock}</span></td>
                              <td className="px-5 py-4"><StatusBadge status={product.status ? 'active' : 'hidden'} /></td>
                              <td className="px-5 py-4">
                                <div className="flex items-center gap-1">
                                  <button onClick={() => openEditProduct(product)} className="rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-[#7b4b55] hover:bg-[#f7eff0]">{t('Edit')}</button>
                                  <button onClick={() => void toggleProductVisibility(product)} aria-label={t('{action} {name}', { action: t(product.status ? 'Hide' : 'Show'), name: product.product_name })} className="rounded-lg px-2 py-1.5 text-[11px] text-slate-500 hover:bg-slate-100">{t(product.status ? 'Hide' : 'Show')}</button>
                                  <button onClick={() => void deleteProduct(product)} aria-label={t('Delete {name}', { name: product.product_name })} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15} /></button>
                                </div>
                              </td>
                            </tr>
                          ))}
                          {!filteredProducts.length && <EmptyTable colSpan={6} text="No products found on this page." />}
                        </tbody>
                      </table>
                    </div>
                  )}
                  {!tableLoading && !tableError && <Pagination page={page} pageCount={pageCount} pageSize={pageSize} rowCount={rowCount} onChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />}
                </Panel>
              </section>
            )}
            {activeTab === 'customers' && (
              <section>
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-500">{rowCount.toLocaleString()} {t(showDeletedUsers ? 'deleted accounts' : 'customer accounts')}</p>
                    <p className="mt-1 text-[10px] text-slate-400">{t('Staff can access Django admin when permitted; this store dashboard is superuser-only.')}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setShowDeletedUsers((current) => !current);
                        setPage(1);
                        setSearch('');
                      }}
                      className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      {t(showDeletedUsers ? 'Active accounts' : 'Recently deleted')}
                    </button>
                    <SearchInput value={search} onChange={setSearch} />
                  </div>
                </div>
                <Panel>
                  {tableError ? <ErrorState message={tableError} onRetry={() => void loadTable()} /> : tableLoading ? <LoadingState /> : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[740px] text-left">
                        <TableHead columns={['Customer', 'Joined', 'Account status', 'Role', showDeletedUsers ? 'Restore' : 'Actions']} />
                        <tbody className="divide-y divide-slate-100">
                          {filteredCustomers.map((customer) => (
                            <tr key={customer.id} className="hover:bg-slate-50/70">
                              <td className="px-5 py-4">
                                <div className="flex items-center gap-3">
                                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f7eff0] text-xs font-bold text-[#7b4b55]">{customer.username.slice(0, 1).toUpperCase()}</span>
                                  <span><span className="block text-xs font-semibold text-slate-800">{customer.full_name || customer.username}</span><span className="mt-1 block text-[11px] text-slate-400">{customer.email || customer.username}</span></span>
                                </div>
                              </td>
                              <td className="px-5 py-4 text-xs text-slate-500">{formatDate(customer.date_joined)}</td>
                              <td className="px-5 py-4">
                                <StatusBadge status={customer.is_deleted ? 'deleted' : customer.is_active ? 'active' : 'disabled'} />
                                {customer.is_deleted && customer.restore_until && (
                                  <p className="mt-1 text-[10px] text-slate-400">
                                    {new Date(customer.restore_until).getTime() > Date.now()
                                      ? t('Restore by {date}', { date: formatDate(customer.restore_until) })
                                      : t('Restore period expired')}
                                  </p>
                                )}
                              </td>
                              <td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${customer.is_superuser ? 'bg-violet-50 text-violet-700' : 'bg-slate-100 text-slate-500'}`}>{t(customer.is_superuser ? 'Superadmin' : 'Customer')}</span></td>
                              <td className="px-5 py-4">
                                {showDeletedUsers ? (
                                  customer.restore_until && new Date(customer.restore_until).getTime() > Date.now()
                                    ? <button onClick={() => void restoreCustomer(customer)} className="rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50">{t('Restore')}</button>
                                    : <span className="text-[11px] text-slate-400">{t('Unavailable')}</span>
                                ) : customer.id === user?.id ? <span className="text-[11px] text-slate-400">{t('Current account')}</span> : (
                                  <div className="flex flex-wrap gap-1">
                                    <button onClick={() => openEditCustomer(customer)} className="rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-[#7b4b55] hover:bg-[#f7eff0]">{t('Edit')}</button>
                                    {!customer.is_superuser && (
                                      <button onClick={() => void toggleCustomerFlag(customer)} className="rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100">{t(customer.is_active ? 'Deactivate' : 'Activate')}</button>
                                    )}
                                    <button onClick={() => void deleteCustomer(customer)} aria-label={t('Delete {name}', { name: customer.username })} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={14} /></button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))}
                          {!filteredCustomers.length && <EmptyTable colSpan={5} text="No customer accounts found on this page." />}
                        </tbody>
                      </table>
                    </div>
                  )}
                  {!tableLoading && !tableError && <Pagination page={page} pageCount={pageCount} pageSize={pageSize} rowCount={rowCount} onChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />}
                </Panel>
              </section>
            )}
            {activeTab === 'banks' && (
              <section>
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-xs text-slate-500">{t('{count} payout and payment accounts', { count: rowCount.toLocaleString() })}</p>
                  <SearchInput value={search} onChange={setSearch} />
                </div>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {tableLoading ? <Panel><LoadingState /></Panel> : tableError ? <Panel><ErrorState message={tableError} onRetry={() => void loadTable()} /></Panel> : filteredBanks.map((bank) => (
                    <article key={bank.id} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30">
                      <div className="mb-6 flex items-start justify-between">
                        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><Banknote size={20} /></span>
                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">{t('Available at checkout')}</span>
                      </div>
                      <h3 className="font-semibold text-slate-900">{bank.bank_name}</h3>
                      <p className="mt-1 font-mono text-sm tracking-wider text-slate-500">{bank.account_number}</p>
                      <div className="mt-5 flex gap-2 border-t border-slate-100 pt-4">
                        <button onClick={() => { setBankDraft({ bank_name: bank.bank_name, account_number: bank.account_number }); setBankModal(bank); }} className="rounded-lg px-3 py-2 text-xs font-semibold text-[#7b4b55] hover:bg-[#f7eff0]">{t('Edit account')}</button>
                        <button onClick={() => void deleteBank(bank)} className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-rose-50 hover:text-rose-600">{t('Remove')}</button>
                      </div>
                    </article>
                  ))}
                  {!tableLoading && !tableError && filteredBanks.length === 0 && <Panel><EmptyState title="No bank accounts yet" text="Add a bank account so customers can see payment details at checkout." /></Panel>}
                </div>
                {!tableLoading && !tableError && <Pagination page={page} pageCount={pageCount} pageSize={pageSize} rowCount={rowCount} onChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />}
              </section>
            )}
            {activeTab === 'system' && (
              <SystemPanel
                apiOnline={apiOnline}
                summary={summary}
                loading={summaryLoading}
                maintenance={maintenance}
                saving={savingMaintenance}
                onMaintenanceChange={setMaintenance}
                onSaveMaintenance={() => void saveMaintenance()}
                onRefresh={() => void loadSummary()}
              />
            )}

            <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-5 text-[10px] text-slate-400">
              <span>Melake Mihiret · {t('Store management')}</span>
              <span>{t('Secure superadmin workspace')}</span>
            </footer>
          </main>
        </div>
      </div>

      {productModal !== undefined && (
        <Modal title={productModal ? 'Edit product' : 'Add a product'} onClose={() => setProductModal(undefined)}>
          <form onSubmit={saveProduct} className="space-y-4">
            <FormField label="Product name"><input required value={productDraft.product_name} onChange={(e) => setProductDraft({ ...productDraft, product_name: e.target.value })} className={inputClass} /></FormField>
            <FormField label="Description"><textarea required rows={3} value={productDraft.description} onChange={(e) => setProductDraft({ ...productDraft, description: e.target.value })} className={`${inputClass} resize-y`} /></FormField>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Price (Birr)"><input required min="0" step="0.01" type="number" value={productDraft.price} onChange={(e) => setProductDraft({ ...productDraft, price: e.target.value })} className={inputClass} /></FormField>
              <FormField label="Stock"><input required min="0" step="1" type="number" value={productDraft.stock} onChange={(e) => setProductDraft({ ...productDraft, stock: e.target.value })} className={inputClass} /></FormField>
            </div>
            <FormField label="Category">
              <select required value={productDraft.category} onChange={(e) => setProductDraft({ ...productDraft, category: e.target.value })} className={inputClass}>
                <option value="">{t('Choose category')}</option>
                {categories.map((category) => <option key={category.category_id} value={category.category_id}>{category.name}</option>)}
              </select>
            </FormField>
            <FormField label="Product image"><input type="file" accept="image/*" onChange={(e) => setProductDraft({ ...productDraft, product_image: e.target.files?.[0] || null })} className={`${inputClass} file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-2 file:py-1`} /></FormField>
            <label className="flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={productDraft.status} onChange={(e) => setProductDraft({ ...productDraft, status: e.target.checked })} className="accent-[#7b4b55]" /> {t('Visible in the storefront')}</label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setProductModal(undefined)} className="rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-500 hover:bg-slate-100">{t('Cancel')}</button>
              <button disabled={saving} className="rounded-xl bg-[#7b4b55] px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-50">{t(saving ? 'Saving…' : productModal ? 'Save changes' : 'Create product')}</button>
            </div>
          </form>
        </Modal>
      )}
      {bankModal !== undefined && (
        <Modal title={bankModal ? 'Edit bank account' : 'Add a bank account'} onClose={() => setBankModal(undefined)}>
          <form onSubmit={saveBank} className="space-y-4">
            <FormField label="Bank name"><input required value={bankDraft.bank_name} onChange={(e) => setBankDraft({ ...bankDraft, bank_name: e.target.value })} className={inputClass} /></FormField>
            <FormField label="Account number"><input required value={bankDraft.account_number} onChange={(e) => setBankDraft({ ...bankDraft, account_number: e.target.value })} className={inputClass} /></FormField>
            <p className="text-[11px] leading-5 text-slate-400">{t('This information is shown to customers during checkout.')}</p>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setBankModal(undefined)} className="rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-500 hover:bg-slate-100">{t('Cancel')}</button>
              <button disabled={saving} className="rounded-xl bg-[#7b4b55] px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-50">{t(saving ? 'Saving…' : bankModal ? 'Save changes' : 'Add account')}</button>
            </div>
          </form>
        </Modal>
      )}
      {categoryModal && (
        <Modal title="Create product category" onClose={() => setCategoryModal(false)}>
          <form onSubmit={saveCategory} className="space-y-4">
            <FormField label="Category name"><input required maxLength={100} value={categoryName} onChange={(e) => setCategoryName(e.target.value)} className={inputClass} placeholder={t('e.g. Skincare')} /></FormField>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCategoryModal(false)} className="rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-500 hover:bg-slate-100">{t('Cancel')}</button>
              <button disabled={saving} className="rounded-xl bg-[#7b4b55] px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-50">{t(saving ? 'Creating…' : 'Create category')}</button>
            </div>
          </form>
        </Modal>
      )}
      {userModal !== undefined && (
        <Modal title={userModal ? 'Edit user account' : 'Create user account'} onClose={() => setUserModal(undefined)}>
          <form onSubmit={saveCustomer} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Username"><input required minLength={3} value={userDraft.username} onChange={(e) => setUserDraft({ ...userDraft, username: e.target.value })} className={inputClass} /></FormField>
              <FormField label="Email"><input type="email" value={userDraft.email} onChange={(e) => setUserDraft({ ...userDraft, email: e.target.value })} className={inputClass} /></FormField>
              <FormField label="Full name"><input value={userDraft.profile_full_name} onChange={(e) => setUserDraft({ ...userDraft, profile_full_name: e.target.value })} className={inputClass} /></FormField>
              <FormField label="Phone number"><input value={userDraft.profile_phone_number} onChange={(e) => setUserDraft({ ...userDraft, profile_phone_number: e.target.value })} className={inputClass} /></FormField>
            </div>
            <FormField label={userModal ? 'New password (optional)' : 'Password'}>
              <input
                type="password"
                required={!userModal}
                minLength={8}
                autoComplete="new-password"
                value={userDraft.password}
                onChange={(e) => setUserDraft({ ...userDraft, password: e.target.value })}
                className={inputClass}
                placeholder={t(userModal ? 'Leave blank to keep current password' : 'At least 8 characters')}
              />
            </FormField>
            <div className="space-y-2 rounded-xl bg-slate-50 p-3">
              <label className="flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={userDraft.is_active} onChange={(e) => setUserDraft({ ...userDraft, is_active: e.target.checked })} className="accent-[#7b4b55]" /> {t('Account can sign in')}</label>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700"><input type="checkbox" checked={userDraft.is_superuser} onChange={(e) => setUserDraft({ ...userDraft, is_superuser: e.target.checked })} className="accent-[#7b4b55]" /> {t('Superuser access')}</label>
              <p className="pl-5 text-[10px] leading-4 text-slate-400">{t('Superusers can control all store data and maintenance settings.')}</p>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setUserModal(undefined)} className="rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-500 hover:bg-slate-100">{t('Cancel')}</button>
              <button disabled={saving} className="rounded-xl bg-[#7b4b55] px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-50">{t(saving ? 'Saving…' : userModal ? 'Save account' : 'Create account')}</button>
            </div>
          </form>
        </Modal>
      )}
      {cancelOrderModal && (
        <Modal title={`Cancel order #${cancelOrderModal.order_number}`} onClose={() => setCancelOrderModal(null)} zIndexClass="z-[60]">
          <form onSubmit={(event) => {
            event.preventDefault();
            if (!cancellationReason.trim()) {
              toast.error(t('Enter a cancellation reason for the customer.'));
              return;
            }
            void updateOrderStatus(cancelOrderModal, 'cancelled', cancellationReason.trim());
          }} className="space-y-4">
            <p className="text-xs leading-5 text-slate-500">{t('The customer and admin team will be able to see this reason in the order history.')}</p>
            <FormField label="Cancellation reason"><textarea required rows={4} value={cancellationReason} onChange={(e) => setCancellationReason(e.target.value)} className={`${inputClass} resize-y`} placeholder={t('Explain why this order was cancelled...')} /></FormField>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCancelOrderModal(null)} className="rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-500 hover:bg-slate-100">{t('Keep order')}</button>
              <button disabled={saving} className="rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-50">{t(saving ? 'Updating…' : 'Cancel order')}</button>
            </div>
          </form>
        </Modal>
      )}
      {selectedOrder && (
        <OrderDetailsModal
          order={selectedOrder}
          customer={orderCustomer}
          loading={orderDetailsLoading}
          error={orderDetailsError}
          onStatusChange={(nextStatus) => {
            if (nextStatus === 'cancelled' && selectedOrder.status.toLowerCase() !== 'cancelled') {
              setCancellationReason('');
              setCancelOrderModal(selectedOrder);
            } else {
              void updateOrderStatus(selectedOrder, nextStatus);
            }
          }}
          onClose={() => {
            setSelectedOrder(null);
            setOrderCustomer(null);
            setOrderDetailsError('');
          }}
        />
      )}
    </div>
  );
}

function Overview({
  summary,
  loading,
  onOrders,
  onOrderDetails,
}: {
  summary: DashboardSummary;
  loading: boolean;
  onOrders: () => void;
  onOrderDetails: (order: AdminOrder) => void;
}) {
  const cards = [
    { title: 'Gross revenue', value: formatMoney(summary.total_revenue), detail: t('Orders excluding cancellations'), icon: Banknote, color: 'bg-emerald-50 text-emerald-700', trend: 'Live total' },
    { title: 'Total orders', value: summary.total_orders.toLocaleString(), detail: t('{count} need attention', { count: summary.pending_orders }), icon: ShoppingBag, color: 'bg-blue-50 text-blue-700', trend: 'All time' },
    { title: 'Active products', value: summary.active_products.toLocaleString(), detail: t('{count} running low', { count: summary.low_stock_products }), icon: Package, color: 'bg-violet-50 text-violet-700', trend: 'Catalogued' },
    { title: 'Customers', value: summary.total_users.toLocaleString(), detail: t('{count} active accounts', { count: summary.active_users }), icon: Users, color: 'bg-amber-50 text-amber-700', trend: 'Registered' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ title, value, detail, icon: Icon, color, trend }) => (
          <article key={title} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30">
            <div className="flex items-start justify-between">
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${color}`}><Icon size={19} /></span>
              <span className="rounded-full bg-slate-50 px-2.5 py-1 text-[9px] font-semibold text-slate-400">{t(trend)}</span>
            </div>
            <p className="mt-5 text-xs font-medium text-slate-400">{t(title)}</p>
            <p className="mt-1 text-[25px] font-semibold tracking-tight text-slate-900">{loading ? '—' : value}</p>
            <p className="mt-1 text-[11px] text-slate-500">{detail}</p>
          </article>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.65fr_1fr]">
        <Panel className="p-5 sm:p-6">
          <div className="mb-5 flex items-start justify-between">
            <div><h3 className="text-sm font-semibold text-slate-900">{t('Sales activity')}</h3><p className="mt-1 text-[11px] text-slate-400">{t('Orders and revenue · last 7 days')}</p></div>
            <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700"><Activity size={12} /> {t('Live data')}</span>
          </div>
          {loading ? <LoadingState /> : <SalesChart sales={summary.sales} />}
        </Panel>
        <Panel className="p-5 sm:p-6">
          <div className="mb-5"><h3 className="text-sm font-semibold text-slate-900">{t('Order status')}</h3><p className="mt-1 text-[11px] text-slate-400">{t('Current order distribution')}</p></div>
          {summary.order_statuses.length ? (
            <div className="space-y-4">
              {summary.order_statuses.map(({ status, count }) => {
                const total = Math.max(summary.total_orders, 1);
                const color = status.toLowerCase() === 'delivered' ? 'bg-emerald-500' : status.toLowerCase() === 'cancelled' ? 'bg-rose-400' : status.toLowerCase() === 'pending' ? 'bg-amber-400' : 'bg-[#9b6972]';
                return <div key={status}>
                  <div className="mb-1.5 flex justify-between text-[11px]"><span className="capitalize text-slate-600">{t(status)}</span><span className="font-semibold text-slate-800">{count}</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${color}`} style={{ width: `${Math.min(100, count / total * 100)}%` }} /></div>
                </div>;
              })}
            </div>
          ) : <EmptyState title="No orders yet" text="Order activity will appear here when customers start checking out." />}
          <button onClick={onOrders} className="mt-6 flex w-full items-center justify-between border-t border-slate-100 pt-4 text-xs font-semibold text-[#7b4b55]">
            {t('Review all orders')} <ChevronRight size={15} />
          </button>
        </Panel>
      </div>

      <Panel>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div><h3 className="text-sm font-semibold text-slate-900">{t('Recent orders')}</h3><p className="mt-1 text-[11px] text-slate-400">{t('Latest activity in your store')}</p></div>
          <button onClick={onOrders} className="text-xs font-semibold text-[#7b4b55] hover:underline">{t('View all')}</button>
        </div>
        {summary.recent_orders.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left">
              <TableHead columns={['Order', 'Customer', 'Product', 'Date', 'Amount', 'Status']} />
              <tbody className="divide-y divide-slate-100">
                {summary.recent_orders.map((order) => <tr key={order.order_id}>
                  <td className="px-5 py-3.5 text-xs font-semibold text-slate-800">
                    <button onClick={() => onOrderDetails(order)} className="text-[#7b4b55] hover:underline">#{order.order_number}</button>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    <button onClick={() => onOrderDetails(order)} className="hover:text-[#7b4b55] hover:underline">{order.customer}</button>
                  </td>
                  <td className="max-w-[180px] truncate px-5 py-3.5 text-xs text-slate-500">{order.product_name}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-500">{formatDate(order.created_at)}</td>
                  <td className="px-5 py-3.5 text-xs font-semibold text-slate-800">{formatMoney(order.amount)}</td>
                  <td className="px-5 py-3.5"><StatusBadge status={order.status} /></td>
                </tr>)}
              </tbody>
            </table>
          </div>
        ) : <EmptyState title="No orders to show" text="New customer orders will appear here." />}
      </Panel>
    </div>
  );
}

function OrderDetailsModal({
  order,
  customer,
  loading,
  error,
  onStatusChange,
  onClose,
}: {
  order: AdminOrder;
  customer: AdminUser | null;
  loading: boolean;
  error: string;
  onStatusChange: (status: string) => void;
  onClose: () => void;
}) {
  const productImage = order.product_image ? getMediaUrl(order.product_image) : '';
  const paymentImage = order.payment_display_image
    ? getMediaUrl(order.payment_display_image)
    : order.payment_image ? getMediaUrl(order.payment_image) : '';

  return (
    <Modal title={`Order #${order.order_number}`} onClose={onClose}>
      <div className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500">{t('Order placed {date}', { date: formatDate(order.created_at) })}</p>
            <p className="mt-1 text-[11px] text-slate-400">{t('Order ID: {id}', { id: order.order_id })}</p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={order.status} />
            <select
              aria-label={t('Change order status')}
              value={order.status.toLowerCase()}
              onChange={(event) => onStatusChange(event.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] text-slate-600 outline-none focus:border-[#b9818a]"
            >
              {ORDER_STATUSES.map((status) => <option key={status} value={status}>{t(status)}</option>)}
            </select>
          </div>
        </div>

        {loading && <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-500"><RefreshCw size={14} className="animate-spin" /> {t('Loading linked customer details…')}</div>}
        {error && <p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">{error}</p>}

        <DetailSection title="Customer account">
          <DetailRow label="Name" value={customer?.full_name || order.name} />
          <DetailRow label="Username" value={customer?.username} />
          <DetailRow label="Email" value={customer?.email} />
          <DetailRow label="Phone" value={customer?.phone_number || order.phone_number} />
          <DetailRow label="Account address" value={customer?.address} />
          <DetailRow label="Customer ID" value={order.user ?? customer?.id} />
        </DetailSection>

        <DetailSection title="Delivery information">
          <DetailRow label="Recipient" value={order.name} />
          <DetailRow label="Contact number" value={order.phone_number} />
          <DetailRow label="Delivery address" value={order.address} />
        </DetailSection>

        <DetailSection title="Product and amount">
          <div className="mb-4 flex items-center gap-4 border-b border-slate-100 pb-4">
            {productImage ? <img src={productImage} alt={order.product_name} className="h-28 w-28 rounded-xl border border-slate-100 bg-slate-50 object-cover" /> : <span className="flex h-28 w-28 items-center justify-center rounded-xl bg-slate-100"><Package size={24} className="text-slate-400" /></span>}
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-800">{order.product_name || 'Product'}</p>
              <p className="mt-1 text-[10px] text-slate-400">Product ID: {order.product ?? '—'}</p>
            </div>
          </div>
          <DetailRow label="Quantity" value={order.quantity} />
          <DetailRow label="Order total" value={formatMoney(order.amount)} emphasize />
        </DetailSection>

        <DetailSection title="Payment">
          <DetailRow label="Payment record ID" value={order.payment ?? t('No linked payment record')} />
          <DetailRow
            label={t('Payment method')}
            value={
              order.payment_method === 'chapa'
                ? t('Chapa')
                : order.payment_method === 'bank_transfer'
                  ? t('Bank transfer')
                  : t('Not recorded')
            }
          />
          {order.payment_method === 'bank_transfer' && order.bank_name && (
            <DetailRow label={t('Bank name')} value={order.bank_name} />
          )}
          {paymentImage ? (
            <a href={paymentImage} target="_blank" rel="noreferrer" className="mt-3 block">
              <img src={paymentImage} alt={order.payment_method === 'chapa' ? 'Chapa payment confirmation' : 'Customer payment proof'} className="max-h-56 w-full rounded-xl border border-slate-200 bg-slate-50 object-contain" />
              <span className="mt-2 inline-block text-[11px] font-semibold text-[#7b4b55] hover:underline">
                {order.payment_method === 'chapa' ? t('Chapa confirmation') : t('Open payment proof')}
              </span>
            </a>
          ) : <p className="mt-2 text-[11px] text-slate-400">{t('No payment proof was attached.')}</p>}
        </DetailSection>

        {order.status.toLowerCase() === 'cancelled' && (
          <DetailSection title="Cancellation">
            <DetailRow label="Reason" value={order.cancellation_reason || t('No reason recorded')} />
          </DetailSection>
        )}
      </div>
      <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
        <button onClick={onClose} className="rounded-xl bg-[#7b4b55] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#68404a]">{t('Close details')}</button>
      </div>
    </Modal>
  );
}

function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="rounded-xl border border-slate-200 p-4">
    <h4 className="mb-3 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">{t(title)}</h4>
    {children}
  </section>;
}

function DetailRow({ label, value, emphasize = false }: { label: string; value: string | number | null | undefined; emphasize?: boolean }) {
  return <div className="flex items-start justify-between gap-4 py-1.5">
    <span className="shrink-0 text-[11px] text-slate-400">{t(label)}</span>
    <span className={`max-w-[70%] whitespace-pre-wrap break-words text-right text-xs ${emphasize ? 'font-semibold text-slate-900' : 'text-slate-700'}`}>{value || '—'}</span>
  </div>;
}

function SalesChart({ sales }: { sales: DashboardSummary['sales'] }) {
  const maxOrders = Math.max(...sales.map((item) => item.orders), 1);
  const maxRevenue = Math.max(...sales.map((item) => item.revenue), 1);
  const linePoints = sales.map((item, index) => {
    const x = sales.length < 2 ? 50 : index * (100 / (sales.length - 1));
    const y = 85 - item.revenue / maxRevenue * 65;
    return `${x},${y}`;
  }).join(' ');

  if (!sales.length) return <EmptyState title="Waiting for sales" text="Your weekly sales chart will populate once orders come in." />;

  return (
    <div>
      <div className="relative h-48 border-b border-l border-slate-100 px-3 pb-2 pt-3">
        <div className="absolute inset-0 flex flex-col justify-between px-3 pb-2 pt-3">
          {[0, 1, 2, 3].map((line) => <span key={line} className="w-full border-t border-dashed border-slate-100" />)}
        </div>
        <div className="relative z-[1] flex h-full items-end justify-around gap-2">
          {sales.map((item) => (
            <div key={item.date} className="flex h-full flex-1 items-end justify-center">
              <div
                title={`${item.orders} orders · ${formatMoney(item.revenue)}`}
                className="w-full max-w-9 rounded-t-md bg-[#ecdadd] transition hover:bg-[#c9969e]"
                style={{ height: `${Math.max(4, item.orders / maxOrders * 82)}%` }}
              />
            </div>
          ))}
          <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none" aria-label="Revenue trend line">
            <polyline points={linePoints} fill="none" stroke="#7b4b55" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
            {linePoints.split(' ').map((point, index) => {
              const [cx, cy] = point.split(',');
              return <circle key={index} cx={cx} cy={cy} r="1.8" fill="#7b4b55" vectorEffect="non-scaling-stroke" />;
            })}
          </svg>
        </div>
      </div>
      <div className="mt-2 flex justify-around pl-3">
        {sales.map((item) => <span key={item.date} className="flex-1 text-center text-[9px] text-slate-400">{new Date(`${item.date}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short' })}</span>)}
      </div>
      <div className="mt-4 flex flex-wrap gap-4 text-[10px] text-slate-500">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#ecdadd]" />{t('Orders')}</span>
        <span className="flex items-center gap-1.5"><span className="h-[2px] w-3 bg-[#7b4b55]" />{t('Revenue trend')}</span>
      </div>
    </div>
  );
}

function SystemPanel({
  apiOnline,
  summary,
  loading,
  maintenance,
  saving,
  onMaintenanceChange,
  onSaveMaintenance,
  onRefresh,
}: {
  apiOnline: boolean;
  summary: DashboardSummary;
  loading: boolean;
  maintenance: MaintenanceSettings;
  saving: boolean;
  onMaintenanceChange: (settings: MaintenanceSettings) => void;
  onSaveMaintenance: () => void;
  onRefresh: () => void;
}) {
  const checks = [
    { label: 'Admin API', detail: 'Dashboard endpoint and authentication', okay: apiOnline },
    { label: 'Catalog', detail: `${summary.active_products} active products`, okay: !loading && summary.total_products >= summary.active_products },
    { label: 'Payments', detail: `${summary.total_banks} bank account${summary.total_banks === 1 ? '' : 's'} available at checkout`, okay: !loading && summary.total_banks > 0 },
  ];
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Panel className="p-6">
        <div className="mb-5 flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><Activity size={19} /></span><div><h3 className="text-sm font-semibold text-slate-900">{t('System health')}</h3><p className="text-[11px] text-slate-400">{t('Live service checks')}</p></div></div>
        <div className="divide-y divide-slate-100">
          {checks.map((check) => <div key={check.label} className="flex items-center justify-between gap-3 py-4">
            <div><p className="text-xs font-semibold text-slate-800">{t(check.label)}</p><p className="mt-1 text-[11px] text-slate-400">{t(check.detail)}</p></div>
            <span className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ${check.okay ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
              {check.okay ? <Check size={12} /> : <CircleAlert size={12} />}{t(check.okay ? 'Operational' : 'Check')}
            </span>
          </div>)}
        </div>
        <button onClick={onRefresh} className="mt-2 flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"><RefreshCw size={14} /> {t('Run checks')}</button>
      </Panel>
      <Panel className="p-6">
        <div className="mb-5 flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-700"><ShieldCheck size={19} /></span><div><h3 className="text-sm font-semibold text-slate-900">{t('Workspace & maintenance')}</h3><p className="text-[11px] text-slate-400">{t('Access controls and customer availability')}</p></div></div>
        <div className="space-y-3">
          <SystemInfo label="Frontend build" value={import.meta.env.DEV ? 'Development' : 'Production'} />
          <SystemInfo label="Session role" value="Superuser" />
          <SystemInfo label="API authorization" value="Token authentication" />
          <SystemInfo label="Dashboard access" value="Restricted to superusers" />
        </div>
        <div className="mt-6 border-t border-slate-100 pt-5">
          <label className="flex cursor-pointer items-center justify-between gap-4">
            <span><span className="block text-xs font-semibold text-slate-800">{t('Maintenance mode')}</span><span className="mt-1 block text-[11px] text-slate-400">{t('Temporarily pause customer access to the storefront')}</span></span>
            <input
              type="checkbox"
              checked={maintenance.maintenance_mode}
              onChange={(event) => onMaintenanceChange({ ...maintenance, maintenance_mode: event.target.checked })}
              className="h-4 w-4 accent-[#7b4b55]"
            />
          </label>
          <label className="mt-4 block text-xs font-semibold text-slate-600">
            {t('Message shown to customers')}
            <textarea
              rows={3}
              value={maintenance.maintenance_message}
              onChange={(event) => onMaintenanceChange({ ...maintenance, maintenance_message: event.target.value })}
              className={`${inputClass} resize-y`}
              placeholder={t('The message customers will see during maintenance')}
            />
          </label>
          <p className="mt-2 text-[10px] leading-4 text-slate-400">{t('Customers see this notice on the storefront and login page. Superusers can still sign in and manage the store.')}</p>
          {maintenance.maintenance_mode && (
            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">
              {t('Maintenance is currently active. Customers cannot browse or use store APIs; your superadmin access remains enabled.')}
            </div>
          )}
          <button onClick={onSaveMaintenance} disabled={saving} className="mt-4 rounded-xl bg-[#7b4b55] px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50">
            {t(saving ? 'Saving…' : maintenance.maintenance_mode ? 'Save & keep store locked' : 'Save maintenance settings')}
          </button>
        </div>
      </Panel>
    </div>
  );
}

function SystemInfo({ label, value }: { label: string; value: string }) {
  return <div className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 px-4 py-3"><span className="text-xs text-slate-500">{t(label)}</span><span className="text-right text-xs font-semibold text-slate-800">{t(value)}</span></div>;
}

const inputClass = 'mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-300 focus:border-[#b9818a] focus:ring-2 focus:ring-[#b9818a]/10';

function FormField({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block text-xs font-semibold text-slate-600">{t(label)}{children}</label>;
}

function Modal({ title, children, onClose, zIndexClass = 'z-50' }: { title: string; children: ReactNode; onClose: () => void; zIndexClass?: string }) {
  return (
    <div className={`fixed inset-0 ${zIndexClass} flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4 backdrop-blur-sm`} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="my-auto w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
        <div className="mb-5 flex items-center justify-between"><h3 className="font-serif text-xl font-semibold text-slate-900">{t(title)}</h3><button onClick={onClose} aria-label={t('Close dialog')} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={17} /></button></div>
        {children}
      </div>
    </div>
  );
}

function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-200/30 ${className}`}>{children}</div>;
}

function TableHead({ columns }: { columns: string[] }) {
  return <thead className="bg-slate-50/80"><tr>{columns.map((column) => <th key={column} className="whitespace-nowrap px-5 py-3 text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">{t(column)}</th>)}</tr></thead>;
}

function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  const style = ['active', 'delivered', 'completed'].includes(normalized)
    ? 'bg-emerald-50 text-emerald-700'
    : ['pending', 'processing'].includes(normalized)
      ? 'bg-amber-50 text-amber-700'
      : ['shipped'].includes(normalized)
        ? 'bg-blue-50 text-blue-700'
        : ['cancelled', 'disabled', 'hidden'].includes(normalized)
          ? 'bg-slate-100 text-slate-500'
          : 'bg-slate-100 text-slate-600';
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize ${style}`}>{t(normalized)}</span>;
}

function SearchInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <label className="relative sm:hidden"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={value} onChange={(event) => onChange(event.target.value)} placeholder={t('Search...')} className="h-9 w-40 rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs outline-none focus:border-[#b9818a]" /></label>;
}

function Pagination({
  page,
  pageCount,
  pageSize,
  rowCount,
  onChange,
  onPageSizeChange,
}: {
  page: number;
  pageCount: number;
  pageSize: number;
  rowCount: number;
  onChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}) {
  const start = rowCount ? (page - 1) * pageSize + 1 : 0;
  const end = Math.min(page * pageSize, rowCount);
  return <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3">
    <span className="text-[10px] text-slate-400">{t('Showing {start}–{end} of {count}', { start, end, count: rowCount })}</span>
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-1" aria-label={t('Rows per page')}>
        <span className="mr-1 text-[10px] text-slate-400">{t('Rows')}</span>
        {PAGE_SIZE_OPTIONS.map((size) => (
          <button
            key={size}
            type="button"
            aria-pressed={pageSize === size}
            onClick={() => onPageSizeChange(size)}
            className={`h-7 min-w-8 rounded-md px-2 text-[10px] font-semibold ${pageSize === size ? 'bg-[#7b4b55] text-white' : 'text-slate-500 hover:bg-slate-100'}`}
          >
            {size}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <button disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label={t('Previous page')} className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 disabled:opacity-30"><ChevronLeft size={15} /></button>
        <span className="text-[10px] text-slate-500">{t('Page {page} of {count}', { page, count: pageCount })}</span>
        <button disabled={page >= pageCount} onClick={() => onChange(page + 1)} aria-label={t('Next page')} className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 disabled:opacity-30"><ChevronRight size={15} /></button>
      </div>
    </div>
  </div>;
}

function EmptyTable({ colSpan, text }: { colSpan: number; text: string }) {
  return <tr><td colSpan={colSpan} className="px-5 py-12 text-center text-xs text-slate-400">{t(text)}</td></tr>;
}

function EmptyState({ title, text }: { title: string; text: string }) {
  return <div className="px-5 py-10 text-center"><span className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 text-slate-400"><Boxes size={19} /></span><p className="text-xs font-semibold text-slate-700">{t(title)}</p><p className="mx-auto mt-1 max-w-xs text-[11px] leading-5 text-slate-400">{t(text)}</p></div>;
}

function LoadingState() {
  return <div className="flex items-center justify-center gap-2 px-5 py-12 text-xs text-slate-400"><RefreshCw size={14} className="animate-spin" /> {t('Loading secure store data…')}</div>;
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return <div className="px-5 py-10 text-center"><p className="text-xs text-rose-600">{t(message)}</p><button onClick={onRetry} className="mt-3 text-xs font-semibold text-[#7b4b55] hover:underline">{t('Try again')}</button></div>;
}
