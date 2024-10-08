
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Package, FileText, Bell,
  AlertTriangle, ArrowLeft, ArrowRight,
  MoreHorizontal, Download, ChevronRight,
  RefreshCw, Moon, Sun, Activity
} from 'lucide-react';
import {
  Card, CardContent, CardHeader, CardTitle, CardFooter
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle,
} from '@/components/ui/sheet';
import { Home } from 'lucide-react';
import VendorSidebar from '@/components/VendorSidebar';
import ThemeToggle from '@/components/ThemeToggle';
import { backendModuleService } from '@/services/backendModuleService';
import { useAuth } from '@/context/AuthContext';
import { toast } from '@/hooks/use-toast';

const PAGE_SIZE = 25;

function titleCase(value = '') {
  if (!value) return '';
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatDate(dateValue) {
  if (!dateValue) return '-';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return dateValue;
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
}

function toTitle(label) {
  if (!label) return '';
  return label
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (match) => match.toUpperCase());
}

const THEME_STORAGE_KEY = 'warehouse-theme';

const VendorPortalPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { role } = useAuth();
  const activeTab = useMemo(() => {
    if (location.pathname.startsWith('/vendor/requests')) return 'requests';
    if (location.pathname.startsWith('/vendor/products')) return 'products';
    return 'dashboard';
  }, [location.pathname]);

  const adminBackPath = useMemo(() => {
    const stateFrom = location.state?.from;
    if (typeof stateFrom === 'string' && stateFrom.startsWith('/')) {
      return stateFrom;
    }

    const searchFrom = new URLSearchParams(location.search).get('from');
    if (searchFrom === 'control-tower') {
      return '/control-tower';
    }

    return '/dashboard';
  }, [location.state, location.search]);

  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);

  const [products, setProducts] = useState([]);
  const [requests, setRequests] = useState([]);

  const [productSearch, setProductSearch] = useState('');
  const [productStockFilter, setProductStockFilter] = useState('all');
  const [productTrendFilter, setProductTrendFilter] = useState('all');
  const [productCategoryFilter, setProductCategoryFilter] = useState('all');

  const [requestSearch, setRequestSearch] = useState('');
  const [requestStatusFilter, setRequestStatusFilter] = useState('all');
  const [requestUrgencyFilter, setRequestUrgencyFilter] = useState('all');
  const [requestTypeFilter, setRequestTypeFilter] = useState('all');

  const [selectedEntry, setSelectedEntry] = useState(null);
  const [selectedEntryType, setSelectedEntryType] = useState('');
  const [detailOpen, setDetailOpen] = useState(false);
  const [isSavingRequestAction, setIsSavingRequestAction] = useState(false);

  const loadVendorData = async () => {
    setIsLoading(true);
    try {
      const data = await backendModuleService.getModuleData('vendorPortal');
      setProducts(Array.isArray(data?.products) ? data.products : []);
      setRequests(Array.isArray(data?.requests) ? data.requests : []);
    } catch (err) {
      console.error('Failed to load vendor portal data:', err);
      toast({
        title: 'Unable to load vendor data',
        description: err.message || 'Please check backend and Supabase connectivity.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadVendorData();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [
    activeTab,
    productSearch, productStockFilter, productTrendFilter, productCategoryFilter,
    requestSearch, requestStatusFilter, requestUrgencyFilter, requestTypeFilter,
  ]);

  const openDetails = (entryType, entry) => {
    setSelectedEntryType(entryType);
    setSelectedEntry(entry);
    setDetailOpen(true);
  };

  const closeDetails = () => {
    setDetailOpen(false);
    setSelectedEntry(null);
    setSelectedEntryType('');
  };

  const saveRequestAction = async (decision) => {
    if (!selectedEntry || selectedEntryType !== 'request') return;

    setIsSavingRequestAction(true);
    try {
      await backendModuleService.recordVendorRequestDecision(
        selectedEntry.id,
        decision,
        selectedEntry,
        decision === 'Accepted' ? 'Accepted from Vendor Portal' : 'Rejected from Vendor Portal'
      );

      toast({
        title: `Request ${decision.toLowerCase()}`,
        description: `${selectedEntry.id} has been marked as ${decision.toLowerCase()}.`,
      });

      await loadVendorData();
      closeDetails();
    } catch (error) {
      toast({
        title: 'Action failed',
        description: error.message || 'Could not update the request.',
        variant: 'destructive',
      });
    } finally {
      setIsSavingRequestAction(false);
    }
  };

  const productCategories = useMemo(() => {
    return [...new Set(products.map((p) => p.category).filter(Boolean))];
  }, [products]);

  const requestTypes = useMemo(() => {
    return [...new Set(requests.map((r) => r.type).filter(Boolean))];
  }, [requests]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((prod) => {
      const matchesSearch = !q ||
        String(prod.name || '').toLowerCase().includes(q) ||
        String(prod.sku || '').toLowerCase().includes(q);
      const matchesStock = productStockFilter === 'all' || prod.stockStatus === productStockFilter;
      const matchesTrend = productTrendFilter === 'all' || prod.trend === productTrendFilter;
      const matchesCategory = productCategoryFilter === 'all' || prod.category === productCategoryFilter;
      return matchesSearch && matchesStock && matchesTrend && matchesCategory;
    });
  }, [products, productSearch, productStockFilter, productTrendFilter, productCategoryFilter]);

  const filteredRequests = useMemo(() => {
    const q = requestSearch.trim().toLowerCase();
    return requests.filter((req) => {
      const matchesSearch = !q ||
        String(req.id || '').toLowerCase().includes(q) ||
        String(req.product || '').toLowerCase().includes(q) ||
        String(req.reason || '').toLowerCase().includes(q);
      const matchesStatus = requestStatusFilter === 'all' || req.status === requestStatusFilter;
      const matchesUrgency = requestUrgencyFilter === 'all' || req.urgency === requestUrgencyFilter;
      const matchesType = requestTypeFilter === 'all' || req.type === requestTypeFilter;
      return matchesSearch && matchesStatus && matchesUrgency && matchesType;
    });
  }, [requests, requestSearch, requestStatusFilter, requestUrgencyFilter, requestTypeFilter]);

  const paginatedProducts = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredProducts.slice(start, start + PAGE_SIZE);
  }, [filteredProducts, page]);

  const paginatedRequests = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredRequests.slice(start, start + PAGE_SIZE);
  }, [filteredRequests, page]);

  const maxPages = useMemo(() => {
    if (activeTab === 'products') return Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
    if (activeTab === 'requests') return Math.max(1, Math.ceil(filteredRequests.length / PAGE_SIZE));
    return 1;
  }, [activeTab, filteredProducts.length, filteredRequests.length]);

  const dashboardMetrics = useMemo(() => {
    const pendingRequests = requests.filter((r) => r.status === 'Pending').length;
    const openRequests = requests.filter((r) => r.status === 'Pending').length;
    const acceptedRequests = requests.filter((r) => r.status === 'Accepted').length;
    const rejectedRequests = requests.filter((r) => r.status === 'Rejected').length;
    const activeStores = products.reduce((max, p) => Math.max(max, Number(p.activeStores || 0)), 0);

    return {
      activeProducts: products.length,
      activeStores,
      pendingRequests,
      openRequests,
      acceptedRequests,
      rejectedRequests,
    };
  }, [products, requests]);

  const renderDetailRows = () => {
    if (!selectedEntry) return null;

    const entries = Object.entries(selectedEntry).filter(([key]) => key !== 'id');
    return entries.map(([key, value]) => (
      <div key={key} className="rounded-lg border border-border bg-muted/50 p-3">
        <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{toTitle(key)}</div>
        <div className="mt-1 text-sm text-foreground break-words">
          {Array.isArray(value) ? value.join(', ') : typeof value === 'object' && value !== null ? JSON.stringify(value, null, 2) : String(value)}
        </div>
      </div>
    ));
  };

  const headerTitle = useMemo(() => {
    if (activeTab === 'products') return 'Product Performance';
    if (activeTab === 'requests') return 'Requests & Actions';
    return 'Vendor Portal';
  }, [activeTab]);

  return (
    <div className="flex min-h-screen bg-background text-foreground font-sans selection:bg-blue-500/30">
      <VendorSidebar />

      <div className="flex min-w-0 flex-1 flex-col pb-20">
        <header className="sticky top-0 z-40 border-b border-sidebar-border bg-sidebar/95 backdrop-blur-md px-4 md:px-6 h-16 flex items-center">

          <div className="flex items-center justify-between gap-4 w-full">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500/10 rounded-lg border border-blue-500/20">
                <Package className="w-6 h-6 text-blue-500" />
              </div>
              <h1 className="text-xl font-bold tracking-tight text-foreground md:text-2xl">{headerTitle}</h1>
            </div>

            <div className="flex items-center gap-2">
              {role === 'admin' && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 border-border bg-background text-muted-foreground hover:text-foreground"
                  onClick={() => navigate(adminBackPath)}
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Inventory
                </Button>
              )}

              <Button variant="outline" size="icon" className="h-9 w-9 relative border-border text-muted-foreground bg-background hover:bg-muted hover:text-foreground">
                <Bell className="w-4 h-4" />
                <span className="absolute top-2 right-2 w-1.5 h-1.5 bg-red-500 rounded-full border border-background"></span>
              </Button>
              <Button variant="outline" size="icon" className="h-9 w-9 border-border text-muted-foreground bg-background hover:bg-muted hover:text-foreground" onClick={loadVendorData} disabled={isLoading}>
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              </Button>
              <Button size="sm" className="h-9 bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20">
                <Download className="w-3.5 h-3.5 mr-2" /> Export
              </Button>

              <div className="ml-1 pl-1 border-l border-border h-6 flex items-center">
                <ThemeToggle />
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1700px] space-y-6 p-4 md:p-6">

        {isLoading && (
          <div className="mb-6 rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground shadow-sm">
            Loading vendor portal data from Supabase...
          </div>
        )}

        {/* DASHBOARD CONTENT */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Summary Impact Strip */}
            <div className="flex items-center gap-4 bg-blue-500/5 p-4 rounded-xl border border-blue-500/10 overflow-x-auto custom-scrollbar">
              <div className="flex items-center gap-3 pr-6 border-r border-blue-500/20">
                <Activity className="w-5 h-5 text-blue-500" />
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tight">Portal Insights</p>
                  <p className="text-xs text-blue-500 dark:text-blue-400 font-medium">Real-time Operational Summary</p>
                </div>
              </div>
              
              <div className="flex gap-8 px-4">
                <div className="flex flex-col">
                  <span className="text-[9px] text-muted-foreground uppercase font-bold tracking-tight">Active Coverage</span>
                  <span className="text-xl font-bold text-foreground">100%</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[9px] text-muted-foreground uppercase font-bold tracking-tight">Response Rate</span>
                  <span className="text-xl font-bold text-green-600 dark:text-green-500">94.2%</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[9px] text-muted-foreground uppercase font-bold tracking-tight">Alert Volume</span>
                  <span className="text-xl font-bold text-foreground">{dashboardMetrics.pendingRequests} <span className="text-[10px] text-muted-foreground font-normal">Active</span></span>
                </div>
              </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="bg-card border-border shadow-sm hover:shadow-md transition-shadow">
                <CardHeader className="pb-2">
                  <CardTitle className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Active Products</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-foreground tracking-tight">{dashboardMetrics.activeProducts}</div>
                  <p className="text-xs text-green-600 dark:text-green-500 mt-1 flex items-center font-medium">
                    <ArrowRight className="w-3 h-3 mr-1" /> 100% Availability
                  </p>
                </CardContent>
              </Card>
              <Card className="bg-card border-border shadow-sm hover:shadow-md transition-shadow">
                <CardHeader className="pb-2">
                  <CardTitle className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Active Stores</CardTitle>
                </CardHeader>
                <CardContent>
