import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Truck, MapPin, AlertTriangle, ArrowRight,
  MoreHorizontal, Package, Thermometer,
  ShieldAlert, Activity, Search, LayoutDashboard,
  ArrowRightLeft, Store, Zap, LogOut, Home, RefreshCw
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from "@/components/ui/sheet";
import { Progress } from "@/components/ui/progress";
import { Separator } from '@/components/ui/separator';
import { backendModuleService } from '@/services/backendModuleService';
import { toast } from '@/hooks/use-toast';
import {
    Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink,
    BreadcrumbPage, BreadcrumbSeparator
} from '@/components/ui/breadcrumb';
import { useAuth } from '@/context/AuthContext';
import Sidebar from '@/components/Sidebar';

// --- Mock Data ---

const FALLBACK_KPI_METRICS = [
  { label: 'Active Transfers', value: '42', trend: '+5', status: 'neutral', icon: Truck },
  { label: 'In-Transit', value: '28', trend: '+12', status: 'neutral', icon: Activity },
  { label: 'Delayed', value: '3', trend: '-2', status: 'critical', icon: AlertTriangle },
  { label: 'At Risk', value: '5', trend: '+1', status: 'warning', icon: ShieldAlert },
];

const FALLBACK_TRANSFERS_DATA = [
  {
    id: 'TRF-2024-001',
    sku: 'APP-ORG-001',
    product: 'Organic Honeycrisp Apples',
    qty: 500,
    unit: 'kg',
    source: 'DC-North (Warehouse)',
    destination: 'Store #104 (Downtown)',
    type: 'Warehouse -> Store',
    status: 'In Transit',
    eta: 'Today, 14:00',
    sla_status: 'On Track',
    cold_chain: true,
    risk_level: 'Low',
    events: [
      { time: '10:00 AM', event: 'Departed DC-North', location: 'Seattle, WA' },
      { time: '08:30 AM', event: 'Loaded via Dock 4', location: 'Seattle, WA' },
      { time: '07:00 AM', event: 'Pick & Pack Completed', location: 'Seattle, WA' }
    ]
  },
  {
    id: 'TRF-2024-002',
    sku: 'DAI-MLK-202',
    product: 'Whole Milk 2L',
    qty: 200,
    unit: 'units',
    source: 'Store #201 (Westside)',
    destination: 'Store #104 (Downtown)',
    type: 'Inter-store',
    status: 'Delayed',
    eta: 'Today, 18:30',
    sla_status: 'At Risk',
    cold_chain: true,
    risk_level: 'High',
    events: [
      { time: '11:15 AM', event: 'Delay Alert: Traffic Congestion', location: 'I-5 South' },
      { time: '09:45 AM', event: 'Departed Store #201', location: 'Portland, OR' }
    ]
  },
  {
    id: 'TRF-2024-003',
    sku: 'ELE-TAB-009',
    product: 'Samsung Galaxy Tab S9',
    qty: 15,
    unit: 'units',
    source: 'Vendor (Samsung)',
    destination: 'DC-Central',
    type: 'Vendor -> Warehouse',
    status: 'Planned',
    eta: 'Tomorrow, 09:00',
    sla_status: 'On Track',
    cold_chain: false,
    risk_level: 'None',
    events: [
      { time: 'Yesterday', event: 'Order Confirmed by Vendor', location: 'System' }
    ]
  },
  {
    id: 'TRF-2024-004',
    sku: 'BAK-BRD-101',
    product: 'Artisan Sourdough',
    qty: 100,
    unit: 'loaves',
    source: 'Bakery Central',
    destination: 'Store #105 (Suburban)',
    type: 'Warehouse -> Store',
    status: 'Dispatched',
    eta: 'Today, 12:00',
    sla_status: 'On Track',
    cold_chain: false,
    risk_level: 'Low',
    events: [
      { time: '11:00 AM', event: 'Dispatched', location: 'Bakery Central' }
    ]
  },
  {
    id: 'TRF-2024-005',
    sku: 'FRZ-IC-505',
    product: 'Vanilla Bean Ice Cream',
    qty: 50,
    unit: 'cases',
    source: 'DC-ColdStorage',
    destination: 'Store #102 (Northgate)',
    type: 'Warehouse -> Store',
    status: 'In Transit',
    eta: 'Today, 15:45',
    sla_status: 'Critical',
    cold_chain: true,
    risk_level: 'Critical',
    risk_reason: 'Temp Fluctuation',
    events: [
      { time: '12:30 PM', event: 'Temp Alert: +4°C variance', location: 'En route' },
      { time: '11:00 AM', event: 'Departed Cold Storage', location: 'Tacoma, WA' }
    ]
  }
];

export default function LogisticsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const fromControlTower = queryParams.get('from') === 'control-tower';
  const { role } = useAuth();

  const [isLoading, setIsLoading] = useState(true);
  const [transfersData, setTransfersData] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedTransfer, setSelectedTransfer] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedTransferStatus, setSelectedTransferStatus] = useState('');
  const [createSheetOpen, setCreateSheetOpen] = useState(false);
  const [isSavingTransfer, setIsSavingTransfer] = useState(false);
  const [createError, setCreateError] = useState('');
  const [newTransfer, setNewTransfer] = useState({
    product: '',
    source: 'Store 100 (Delhi)',
    destination: 'Store 400 (Noida)',
    type: 'Inter-store',
    qty: '100',
    unit: 'units',
    status: 'Planned',
    eta: '2026-04-22 10:00',
    sla_status: 'On Track',
    risk_level: 'Low',
    cold_chain: false,
    region: 'North',
  });

  const loadLogisticsData = async () => {
    setIsLoading(true);
    try {
      const data = await backendModuleService.getModuleData('logistics');
      setTransfersData(Array.isArray(data?.transfers) ? data.transfers : []);
    } catch (error) {
      console.error('Failed to load logistics data:', error);
      toast({
        title: 'Unable to load logistics data',
        description: error.message || 'Please check backend connectivity.',
        variant: 'destructive',
      });
      setTransfersData(FALLBACK_TRANSFERS_DATA);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadLogisticsData();
  }, []);

  const resetCreateForm = () => {
    setNewTransfer({
      product: '',
      source: 'Store 100 (Delhi)',
      destination: 'Store 400 (Noida)',
      type: 'Inter-store',
      qty: '100',
      unit: 'units',
      status: 'Planned',
      eta: '2026-04-22 10:00',
      sla_status: 'On Track',
      risk_level: 'Low',
      cold_chain: false,
      region: 'North',
    });
    setCreateError('');
  };

  const openCreateSheet = () => {
    resetCreateForm();
    setCreateSheetOpen(true);
  };

  const handleCreateFieldChange = (field, value) => {
    setNewTransfer((prev) => ({ ...prev, [field]: value }));
  };

  const handleRowClick = (transfer) => {
    setSelectedTransfer(transfer);
    setSelectedTransferStatus(transfer.status || 'Planned');
    setDetailOpen(true);
  };

  const handleSaveTransfer = async () => {
    if (!newTransfer.product.trim()) {
      setCreateError('Product name is required.');
      return;
    }

    setIsSavingTransfer(true);
    setCreateError('');

    const transfer = {
      id: `TRF-${Date.now()}`,
      sku: `SKU-${Math.floor(Math.random() * 10000)}`,
      product: newTransfer.product.trim(),
      qty: Number(newTransfer.qty) || 100,
      unit: newTransfer.unit,
      source: newTransfer.source.trim(),
      destination: newTransfer.destination.trim(),
      type: newTransfer.type,
      status: newTransfer.status,
      eta: newTransfer.eta.trim(),
      sla_status: newTransfer.sla_status,
      cold_chain: newTransfer.cold_chain,
      risk_level: newTransfer.risk_level,
      region: newTransfer.region,
      risk_reason: newTransfer.risk_level === 'Critical' ? 'Route capacity constraint' : '',
      events: [{ time: 'Now', event: 'Transfer created', location: newTransfer.source.trim() }],
      updatedAt: new Date().toISOString(),
    };

    try {
      await backendModuleService.addModuleItem('logistics', 'transfers', transfer);
      await loadLogisticsData();
      setCreateSheetOpen(false);
      resetCreateForm();
      toast({
        title: 'Transfer saved',
        description: 'The logistics transfer has been added successfully.',
      });
    } catch (error) {
      console.error('Failed to save transfer:', error);
      setCreateError(error.message || 'Could not save transfer.');
      toast({
        title: 'Save failed',
        description: error.message || 'Could not save transfer.',
        variant: 'destructive',
      });
    } finally {
      setIsSavingTransfer(false);
    }
  };

  const handleUpdateTransfer = async () => {
    if (!selectedTransfer) return;

    setIsSavingTransfer(true);
    try {
      const updatedTransfer = {
        ...selectedTransfer,
        status: selectedTransferStatus,
        updatedAt: new Date().toISOString(),
        events: [
          { time: 'Now', event: `Status updated to ${selectedTransferStatus}`, location: selectedTransfer.destination || selectedTransfer.source },
          ...(selectedTransfer.events || []),
        ],
      };

      await backendModuleService.updateModuleItem('logistics', 'transfers', updatedTransfer.id, updatedTransfer);
      await loadLogisticsData();
      setSelectedTransfer(updatedTransfer);
      toast({
        title: 'Transfer updated',
        description: `${updatedTransfer.id} status saved as ${selectedTransferStatus}.`,
      });
    } catch (error) {
      toast({
        title: 'Update failed',
        description: error.message || 'Could not update the transfer.',
        variant: 'destructive',
      });
    } finally {
      setIsSavingTransfer(false);
    }
  };

  const filteredTransfers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return transfersData.filter((transfer) => {
      const matchesSearch = !query || [transfer.id, transfer.sku, transfer.product, transfer.source, transfer.destination]
        .some((value) => String(value || '').toLowerCase().includes(query));
      const matchesRegion = regionFilter === 'all' || String(transfer.region || '').toLowerCase() === regionFilter;
      const matchesType = typeFilter === 'all' || String(transfer.type || '').toLowerCase() === typeFilter;
      const matchesStatus = statusFilter === 'all' || String(transfer.status || '').toLowerCase() === statusFilter;
      return matchesSearch && matchesRegion && matchesType && matchesStatus;
    });
  }, [searchQuery, transfersData, regionFilter, typeFilter, statusFilter]);

  const kpiMetrics = useMemo(() => {
    const active = transfersData.filter((transfer) => ['Planned', 'Dispatched', 'In Transit'].includes(transfer.status)).length;
    const inTransit = transfersData.filter((transfer) => transfer.status === 'In Transit').length;
    const delayed = transfersData.filter((transfer) => transfer.status === 'Delayed').length;
    const atRisk = transfersData.filter((transfer) => ['High', 'Critical'].includes(transfer.risk_level)).length;

    return [
      { label: 'Active Transfers', value: String(active), trend: '+5', status: 'neutral', icon: Truck },
      { label: 'In-Transit', value: String(inTransit), trend: '+12', status: 'neutral', icon: Activity },
      { label: 'Delayed', value: String(delayed), trend: '-2', status: 'critical', icon: AlertTriangle },
      { label: 'At Risk', value: String(atRisk), trend: '+1', status: 'warning', icon: ShieldAlert },
    ];
  }, [transfersData]);

  const regionOptions = useMemo(() => {
    return [...new Set(transfersData.map((transfer) => String(transfer.region || '').trim()).filter(Boolean))];
  }, [transfersData]);

  const typeOptions = useMemo(() => {
    return [...new Set(transfersData.map((transfer) => String(transfer.type || '').trim()).filter(Boolean))];
  }, [transfersData]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'In Transit': return 'bg-blue-900/20 text-blue-400 border-blue-800';
      case 'Delayed': return 'bg-red-900/20 text-red-400 border-red-800';
      case 'Planned': return 'bg-gray-800 text-gray-400 border-gray-700';
      case 'Dispatched': return 'bg-yellow-900/20 text-yellow-400 border-yellow-800';
      case 'Delivered': return 'bg-green-900/20 text-green-400 border-green-800';
      default: return 'bg-gray-800 text-gray-400';
    }
  };

  const getRiskColor = (level) => {
    switch (level) {
      case 'Critical': return 'text-red-500';
      case 'High': return 'text-orange-500';
      case 'Medium': return 'text-yellow-500';
      case 'Low': return 'text-green-500';
      default: return 'text-gray-500';
    }
  };
  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-blue-500/30 pb-20 flex flex-col">
            {/* Header Section */}
            <header className="sticky top-0 z-30 bg-sidebar/95 backdrop-blur-md border-b border-sidebar-border shadow-lg">
                {/* Breadcrumb Section */}
                <div className="px-6 pt-3">
                    <Breadcrumb>
                        <BreadcrumbList>
                            <BreadcrumbItem>
                                <BreadcrumbLink
                                    onClick={() => navigate(role === 'vendor' ? '/vendor' : '/dashboard')}
                                    className="flex items-center gap-1 text-muted-foreground hover:text-blue-400 cursor-pointer text-[11px] transition-colors"
                                >
                                    <Home className="w-3 h-3" />
                                    {role === 'vendor' ? 'Vendor Portal' : 'Home'}
                                </BreadcrumbLink>
                            </BreadcrumbItem>
                            <BreadcrumbSeparator className="text-gray-600" />
                            {fromControlTower && (
                                <>
                                    <BreadcrumbItem>
                                        <BreadcrumbLink
                                            onClick={() => navigate('/control-tower')}
                                            className="flex items-center gap-1 text-muted-foreground hover:text-blue-400 cursor-pointer text-[11px] transition-colors"
                                        >
                                            Control Tower
                                        </BreadcrumbLink>
                                    </BreadcrumbItem>
                                    <BreadcrumbSeparator className="text-gray-600" />
                                </>
                            )}
                            <BreadcrumbItem>
                                <BreadcrumbPage className="text-blue-400 text-[11px] font-medium">
                                    Logistics
                                </BreadcrumbPage>
                            </BreadcrumbItem>
                        </BreadcrumbList>
                    </Breadcrumb>
                </div>

                <div className="px-6 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-center space-x-4">
                        <div className="p-2 bg-blue-500/10 rounded-lg">
                            <Truck className="w-6 h-6 text-blue-500" />
                        </div>
                        <div>
                            <div className="flex items-center space-x-3">
                                <h1 className="text-xl font-bold text-foreground tracking-tight uppercase">Logistics & Transfers</h1>
                                <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-card border border-border text-[9px] font-bold text-muted-foreground uppercase tracking-wider">
                                    <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
                                    Real-time Feed
                                </div>
                            </div>
                            <p className="text-xs text-muted-foreground">Monitoring active inventory movements and inter-store replenishment lanes.</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <Button
                            variant="outline"
                            size="sm"
                            className="h-9 border-border bg-muted text-muted-foreground hover:bg-border hover:text-foreground shadow-inner"
                            onClick={loadLogisticsData}
                            disabled={isLoading}
                        >
                            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                            Sync Feed
                        </Button>
                        <Button
                            className="h-9 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-widest shadow-lg shadow-blue-600/20"
                            onClick={openCreateSheet}
                        >
                            <Truck className="w-4 h-4 mr-2" /> Add Transfer
                        </Button>
                    </div>
                </div>
            </header>

            <main className="p-6 space-y-6 overflow-y-auto">
                {/* Search & Filters Bar */}
                <Card className="bg-card/50 border-border shadow-sm">
                    <CardContent className="p-3">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                                <Input
