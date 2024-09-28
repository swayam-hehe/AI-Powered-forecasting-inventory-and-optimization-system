import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  Bell,
  Calendar,
  Cloud,
  Clock,
  LineChart,
  Moon,
  Package,
  ShieldCheck,
  ShoppingCart,
  Store,
  TrendingUp,
  Truck,
  Sun,
  Zap,
} from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import Sidebar from '@/components/Sidebar';
import { backendModuleService } from '@/services/backendModuleService';
import { checkoutVisionService } from '@/services/checkoutVisionService';
import { eventService } from '@/services/eventService';
import { forecastService } from '@/services/forecastService';
import { inventoryService } from '@/services/inventoryService';
import { masterDataService } from '@/services/masterDataService';
import { storeHealthService } from '@/services/storeHealthService';
import { trendService } from '@/services/trendService';
import { weatherService } from '@/services/weatherService';

const currency = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

function asNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatCurrency(value) {
  return `Rs. ${currency.format(asNumber(value))}`;
}

function firstText(...values) {
  return values.find((value) => value !== undefined && value !== null && String(value).trim() !== '') || '—';
}

const DashboardPage = () => {
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [error, setError] = useState('');
  const [cities, setCities] = useState([]);
  const [stores, setStores] = useState([]);
  const [selectedCityId, setSelectedCityId] = useState('');
  const [selectedStoreId, setSelectedStoreId] = useState('');
  const [selectedCityName, setSelectedCityName] = useState('All Cities');

  const [dashboardData, setDashboardData] = useState({
    vendorPortal: { products: [], requests: [] },
    logistics: { transfers: [] },
    stockRebalancing: { recommendations: [], summary: null },
    alerts: { alerts: [], kpis: {} },
    checkout: { kpis: [], transactions: [] },
    forecasts: [],
    events: [],
    trends: [],
    weather: [],
    inventoryRisks: [],
    storeHealth: null,
    storeSummary: null,
  });

  useEffect(() => {
    let mounted = true;

    const loadMasterData = async () => {
      try {
        const cityData = await masterDataService.getCities();
        if (!mounted) return;

        setCities(cityData || []);
        if (cityData?.length > 0) {
          setSelectedCityId((current) => current || cityData[0].city_id);
          setSelectedCityName((current) => current || cityData[0].city_name || 'All Cities');
        }
      } catch (loadError) {
        console.error('Failed to load cities:', loadError);
      }
    };

    loadMasterData();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    const loadStores = async () => {
      if (!selectedCityId) {
        setStores([]);
        setSelectedStoreId('');
        return;
      }

      try {
        const storeData = await masterDataService.getStores({ cityId: selectedCityId });
        if (!mounted) return;

        setStores(storeData || []);
        setSelectedStoreId((current) => {
          if (current && storeData?.some((store) => store.store_id === current)) {
            return current;
          }
          return storeData?.[0]?.store_id || '';
        });
        setSelectedCityName(cities.find((city) => city.city_id === selectedCityId)?.city_name || 'All Cities');
      } catch (loadError) {
        console.error('Failed to load stores:', loadError);
        if (mounted) {
          setStores([]);
          setSelectedStoreId('');
        }
      }
    };

    loadStores();

    return () => {
      mounted = false;
    };
  }, [cities, selectedCityId]);

  useEffect(() => {
    let mounted = true;

    const loadDashboardData = async () => {
      setIsLoading(true);
      setError('');

      try {
        const [vendorPortal, logistics, stockRebalancing, alerts, checkout, forecasts, events, trends, weather, inventoryRisks, storeHealth, storeSummary] = await Promise.allSettled([
          backendModuleService.getModuleData('vendorPortal'),
          backendModuleService.getModuleData('logistics'),
          backendModuleService.getModuleData('stockRebalancing', selectedCityName !== 'All Cities' ? { city: selectedCityName } : {}),
          backendModuleService.getModuleData('alerts'),
          checkoutVisionService.getCheckoutData(),
          forecastService.getForecasts({ productId: 'all', cityId: selectedCityId || 'all', categoryId: 'all', horizon: 7, modelVersion: 'varied_v1' }),
          eventService.getEventSignals(selectedCityId || null),
          trendService.getTrendSignals(),
          weatherService.getWeatherImpact(selectedCityId || cities[0]?.city_id || '', 7),
          inventoryService.getInventoryRisksFiltered({ cityId: selectedCityId || 'all' }),
          selectedStoreId ? storeHealthService.getStoreHealth(selectedStoreId) : Promise.resolve(null),
          selectedStoreId ? storeHealthService.getStoreSummary(selectedStoreId) : Promise.resolve(null),
        ]);

        if (!mounted) return;

        setDashboardData({
          vendorPortal: vendorPortal.status === 'fulfilled' ? vendorPortal.value || { products: [], requests: [] } : { products: [], requests: [] },
          logistics: logistics.status === 'fulfilled' ? logistics.value || { transfers: [] } : { transfers: [] },
          stockRebalancing: stockRebalancing.status === 'fulfilled' ? stockRebalancing.value || { recommendations: [], summary: null } : { recommendations: [], summary: null },
          alerts: alerts.status === 'fulfilled' ? alerts.value || { alerts: [], kpis: {} } : { alerts: [], kpis: {} },
          checkout: checkout.status === 'fulfilled' ? checkout.value || { kpis: [], transactions: [] } : { kpis: [], transactions: [] },
          forecasts: forecasts.status === 'fulfilled' ? forecasts.value || [] : [],
          events: events.status === 'fulfilled' ? events.value || [] : [],
          trends: trends.status === 'fulfilled' ? trends.value || [] : [],
          weather: weather.status === 'fulfilled' ? weather.value || [] : [],
          inventoryRisks: inventoryRisks.status === 'fulfilled' ? inventoryRisks.value || [] : [],
          storeHealth: storeHealth.status === 'fulfilled' ? storeHealth.value : null,
          storeSummary: storeSummary.status === 'fulfilled' ? storeSummary.value : null,
        });

        setLastUpdated(new Date());
      } catch (loadError) {
        console.error('Failed to load dashboard data:', loadError);
        if (mounted) {
          setError('Some dashboard modules could not be loaded.');
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    if (selectedCityId) {
      loadDashboardData();
    }

    return () => {
      mounted = false;
    };
  }, [selectedCityId, selectedStoreId, selectedCityName, cities]);

  const logisticsKpis = useMemo(() => {
    const transfers = Array.isArray(dashboardData?.logistics?.transfers) ? dashboardData.logistics.transfers : [];
    return {
      total: transfers.length,
      inTransit: transfers.filter((transfer) => transfer?.status === 'In Transit').length,
      delayed: transfers.filter((transfer) => transfer?.status === 'Delayed').length,
      atRisk: transfers.filter((transfer) => String(transfer?.risk_level || '').toLowerCase() === 'high' || String(transfer?.risk_level || '').toLowerCase() === 'critical').length,
      topTransfer: transfers[0] || null,
    };
  }, [dashboardData]);

  const stockKpis = useMemo(() => {
    const recommendations = Array.isArray(dashboardData?.stockRebalancing?.recommendations) ? dashboardData.stockRebalancing.recommendations : [];
    return {
      total: recommendations.length,
      highPriority: recommendations.filter((recommendation) => ['high', 'critical'].includes(String(recommendation?.priority || '').toLowerCase())).length,
      topRecommendation: recommendations[0] || null,
      summary: dashboardData?.stockRebalancing?.summary || null,
    };
  }, [dashboardData]);

  const checkoutKpis = useMemo(() => {
    const transactions = Array.isArray(dashboardData?.checkout?.transactions) ? dashboardData.checkout.transactions : [];
    const totalSales = transactions.reduce((sum, transaction) => sum + asNumber(transaction?.total), 0);
    const topLane = transactions.reduce((counts, transaction) => {
      const lane = transaction?.lane || 'Unknown';
      counts[lane] = (counts[lane] || 0) + 1;
      return counts;
    }, {});
    const busiestLane = Object.entries(topLane).sort((a, b) => b[1] - a[1])[0] || [];

    return {
      transactionCount: transactions.length,
      totalSales,
      avgTransaction: transactions.length ? totalSales / transactions.length : 0,
      busiestLane: busiestLane[0] || 'Lane 01',
      topTransaction: transactions[0] || null,
      latestTransactions: transactions.slice(0, 4),
    };
  }, [dashboardData]);

  const vendorKpis = useMemo(() => {
    const products = Array.isArray(dashboardData?.vendorPortal?.products) ? dashboardData.vendorPortal.products : [];
    const requests = Array.isArray(dashboardData?.vendorPortal?.requests) ? dashboardData.vendorPortal.requests : [];
    const pendingRequests = requests.filter((request) => String(request?.status || '').toLowerCase() === 'pending');

    return {
      productCount: products.length,
      requestCount: requests.length,
      pendingRequests: pendingRequests.length,
      topRequest: pendingRequests[0] || requests[0] || null,
      topProduct: products[0] || null,
    };
  }, [dashboardData]);

  const alertKpis = useMemo(() => {
    const alerts = Array.isArray(dashboardData?.alerts?.alerts) ? dashboardData.alerts.alerts : [];
    return {
      total: alerts.length,
      critical: alerts.filter((alert) => alert.priority === 'Critical').length,
      high: alerts.filter((alert) => alert.priority === 'High').length,
      topAlert: alerts[0] || null,
    };
  }, [dashboardData]);

  const inventoryKpis = useMemo(() => {
    const risks = Array.isArray(dashboardData?.inventoryRisks) ? dashboardData.inventoryRisks : [];
    return {
      total: risks.length,
      shortage: risks.filter((risk) => risk.risk_type === 'Shortage').length,
      overstock: risks.filter((risk) => risk.risk_type === 'Overstock').length,
      spoilage: risks.filter((risk) => risk.risk_type === 'Spoilage').length,
      topRisk: risks[0] || null,
    };
  }, [dashboardData]);

  const forecastKpis = useMemo(() => {
    const forecasts = Array.isArray(dashboardData?.forecasts) ? dashboardData.forecasts : [];
    const byDate = forecasts.reduce((accumulator, forecast) => {
      const dateKey = forecast?.forecast_date || 'Unknown';
      accumulator[dateKey] = (accumulator[dateKey] || 0) + asNumber(forecast?.predicted_units);
      return accumulator;
    }, {});
    const peakDay = Object.entries(byDate).sort((a, b) => b[1] - a[1])[0] || [];

    return {
      totalPredicted: forecasts.reduce((sum, forecast) => sum + asNumber(forecast?.predicted_units), 0),
      recordCount: forecasts.length,
      peakDay: peakDay[0] || '—',
      peakVolume: peakDay[1] || 0,
    };
  }, [dashboardData]);

  const eventKpis = useMemo(() => {
    const events = Array.isArray(dashboardData?.events) ? dashboardData.events : [];
    const topEvent = events[0] || null;
    const impactedCategories = topEvent?.event_category_impact || [];

    return {
      total: events.length,
      topEvent,
      impactedCategories: impactedCategories.length,
    };
  }, [dashboardData]);

  const trendKpis = useMemo(() => {
    const trends = Array.isArray(dashboardData?.trends) ? dashboardData.trends : [];
    const topTrend = [...trends].sort((a, b) => asNumber(b?.trend_score) - asNumber(a?.trend_score))[0] || null;
    const avgScore = trends.length ? trends.reduce((sum, trend) => sum + asNumber(trend?.trend_score), 0) / trends.length : 0;

    return {
      total: trends.length,
      avgScore,
      topTrend,
    };
  }, [dashboardData]);

  const weatherKpis = useMemo(() => {
    const weather = Array.isArray(dashboardData?.weather) ? dashboardData.weather : [];
    const hottest = weather.reduce((current, entry) => (asNumber(entry?.temp_max) > asNumber(current?.temp_max) ? entry : current), weather[0] || null);
    const wettest = weather.reduce((current, entry) => (asNumber(entry?.precipitation) > asNumber(current?.precipitation) ? entry : current), weather[0] || null);

    return {
      total: weather.length,
      hottest,
      wettest,
      advisory: weather.length > 0
        ? asNumber(wettest?.precipitation) > 30
          ? 'Logistics delay risk'
          : asNumber(hottest?.temp_max) > 35
            ? 'Spoilage and cooling risk'
            : 'Weather neutral'
        : 'No weather data',
    };
  }, [dashboardData]);

  const healthKpis = useMemo(() => {
    const health = dashboardData?.storeHealth;
    const summary = dashboardData?.storeSummary;
    const attentionQueue = Array.isArray(health?.attentionQueue) ? health.attentionQueue : [];

    return {
      score: health?.overallScore ?? 0,
      status: health?.status || 'Unknown',
      attentionCount: attentionQueue.length,
      summary: summary?.narrative || '',
      topAttention: attentionQueue[0] || null,
    };
  }, [dashboardData]);

  const moduleCards = useMemo(() => {
    const firstRecentTransaction = checkoutKpis.topTransaction;
    const recentAlert = alertKpis.topAlert;
    const recentRisk = inventoryKpis.topRisk;

    return [
      {
        title: 'Vendor Portal',
        icon: Store,
        accent: 'text-emerald-400',
        border: 'border-emerald-500/30',
        badge: 'Summary',
        route: null,
        summary: `${vendorKpis.pendingRequests} pending request${vendorKpis.pendingRequests === 1 ? '' : 's'} and ${vendorKpis.productCount} active product${vendorKpis.productCount === 1 ? '' : 's'}.`,
        metrics: [
          { label: 'Requests', value: vendorKpis.requestCount },
          { label: 'Pending', value: vendorKpis.pendingRequests },
          { label: 'Top request', value: firstText(vendorKpis.topRequest?.product, vendorKpis.topRequest?.reason) },
        ],
      },
      {
        title: 'Logistics',
        icon: Truck,
        accent: 'text-cyan-400',
        border: 'border-cyan-500/30',
        badge: 'Live',
        route: '/logistics',
        summary: `${logisticsKpis.inTransit} in transit, ${logisticsKpis.delayed} delayed, ${logisticsKpis.atRisk} high-risk transfers.`,
        metrics: [
          { label: 'Transfers', value: logisticsKpis.total },
          { label: 'Delayed', value: logisticsKpis.delayed },
          { label: 'Top lane', value: firstText(logisticsKpis.topTransfer?.destination, logisticsKpis.topTransfer?.type) },
        ],
      },
      {
        title: 'Billing',
        icon: ShoppingCart,
        accent: 'text-blue-400',
        border: 'border-blue-500/30',
        badge: 'Live',
        route: '/checkout-vision',
        summary: `${checkoutKpis.transactionCount} transactions with ${formatCurrency(checkoutKpis.totalSales)} total sales.`,
        metrics: [
          { label: 'Transactions', value: checkoutKpis.transactionCount },
          { label: 'Avg bill', value: formatCurrency(checkoutKpis.avgTransaction) },
          { label: 'Busiest lane', value: checkoutKpis.busiestLane },
        ],
      },
      {
        title: 'Store Health',
        icon: ShieldCheck,
        accent: 'text-green-400',
        border: 'border-green-500/30',
        badge: 'Live',
        route: '/control-tower/store-health',
        summary: healthKpis.summary || `Health score ${healthKpis.score}/100 with ${healthKpis.attentionCount} attention items.`,
        metrics: [
          { label: 'Score', value: `${healthKpis.score}/100` },
          { label: 'Status', value: healthKpis.status },
          { label: 'Attention', value: healthKpis.attentionCount },
        ],
      },
      {
        title: 'Stock Rebalancing',
        icon: ArrowRightLeft,
        accent: 'text-yellow-400',
