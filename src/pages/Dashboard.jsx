import React, { useState, useEffect, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { AuthContext } from '../context/AuthContext';
import { DEMO_MASK } from '../utils/demoMode';
import { STORE_URL } from '../utils/storeUrl';
import { BarChart, Bar, AreaChart, Area, ComposedChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';
import {
  TrendingUp, ShoppingCart, DollarSign, Receipt, AlertTriangle, Package,
  PackageX, ShoppingBag, Clock, ArrowRight, Sparkles, ChevronRight,
  AlertCircle, Globe, Share2, BarChart3, Lock, X,
  Target, RefreshCw, ArrowUpRight, ArrowDownRight, Calculator, ReceiptText, Home, Wallet,
  Users, Search, Phone, ChevronDown, ChevronUp
} from 'lucide-react';
import toast from 'react-hot-toast';

const FIXED_COSTS_MONTHLY = 1000000;
const META_FACTURACION_MENSUAL_DEFECTO = 4000000;
const META_FACTURACION_DIARIA_DEFECTO = 40000;
const META_GANANCIA_DIARIA_DEFECTO = 30000;

const formatCurrency = (val) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(val);

const DeltaBadge = ({ value }) => {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return <span className="text-[10px] text-stone-500">—</span>;
  }
  const n = Number(value);
  const positive = n >= 0;
  return (
    <span className={`inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-md tabular-nums ${positive ? 'text-emerald-400 bg-emerald-500/10' : 'text-red-400 bg-red-500/10'}`}>
      {positive ? <ArrowUpRight size={11} /> : <ArrowDownRight size={11} />}
      {positive ? '+' : ''}{n.toFixed(1).replace('.', ',')}%
    </span>
  );
};


const formatNum = (val) => {
  if (val === DEMO_MASK) return DEMO_MASK;
  if (val === undefined || val === null) return '0';
  const n = Number(val);
  if (!Number.isFinite(n)) return '0';
  return Number.isInteger(n) ? n.toLocaleString('es-AR') : n.toLocaleString('es-AR', { maximumFractionDigits: 0 });
};

const formatHours = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const fecha = d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' });
  const hora = d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
  return `${fecha} · ${hora}`;
};

const formatTimeAgo = (iso) => {
  if (!iso) return '';
  const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return 'recién';
  if (min < 60) return `hace ${min} min`;
  const h = Math.floor(min / 60);
  return `hace ${h} h`;
};

const now = new Date();
const greeting = () => {
  const h = now.getHours();
  if (h < 12) return 'Buenos días';
  if (h < 18) return 'Buenas tardes';
  return 'Buenas noches';
};
const dias = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const fechaStr = dias[now.getDay()] + ', ' + now.getDate() + ' de ' + meses[now.getMonth()] + ' de ' + now.getFullYear();

/* ─── Buscador rápido de clientes ─── */
const BuscadorClientesRapido = () => {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const texto = q.trim();
    if (texto.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const { data } = await api.get(`/customers/buscar?q=${encodeURIComponent(texto)}&limit=8`);
        setResults(data);
        setOpen(true);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const ir = (id) => {
    setOpen(false);
    setQ('');
    setResults([]);
    navigate(`/clientes/${id}`);
  };

  return (
    <div className="relative w-full max-w-md">
      <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-textMuted pointer-events-none" />
      <input
        value={q}
        onChange={e => setQ(e.target.value)}
        onFocus={() => results.length && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={e => {
          if (e.key === 'Escape') setOpen(false);
          if (e.key === 'Enter' && results[0]) ir(results[0]._id);
        }}
        placeholder="Buscar cliente rápido (nombre o teléfono)..."
        className="w-full bg-surface border border-stone-700 rounded-xl pl-9 pr-3 py-2.5 text-sm text-textLight placeholder-textMuted focus:outline-none focus:border-primary transition-colors"
      />
      {loading && (
        <RefreshCw size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-textMuted animate-spin" />
      )}
      {open && (
        <div className="absolute z-50 mt-2 w-full bg-surface border border-stone-800 rounded-xl shadow-2xl overflow-hidden max-h-80 overflow-y-auto">
          {results.length === 0 ? (
            <p className="px-4 py-4 text-sm text-textMuted text-center">Sin resultados para "{q.trim()}"</p>
          ) : (
            results.map(c => (
              <button
                key={c._id}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => ir(c._id)}
                className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-stone-800/50 transition-colors text-left border-b border-stone-800/60 last:border-0"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-textLight truncate">{c.nombre}</p>
                  <p className="text-xs text-textMuted flex items-center gap-1">
                    <Phone size={11} /> {c.telefono || 'sin teléfono'} · {c.totalCompras || 0} compras
                    {c.ultimaCompra && ` · última ${new Date(c.ultimaCompra).toLocaleDateString('es-AR')}`}
                  </p>
                </div>
                <span className="text-sm font-bold text-primary shrink-0">{formatCurrency(c.totalGastado)}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};

const Dashboard = () => {
  const { user } = useContext(AuthContext);
  const esDemo = user?.rol === 'demo';
  const [summary, setSummary] = useState(null);
  const [globalStats, setGlobalStats] = useState(null);
  const [lowStock, setLowStock] = useState([]);
  const [withoutMovement, setWithoutMovement] = useState({ total: 0 });
  const [recentSales, setRecentSales] = useState([]);
  const [showRecentSales, setShowRecentSales] = useState(true);
  const [refreshingSales, setRefreshingSales] = useState(false);
  const [unreadOrders, setUnreadOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('top');
  const [toolTab, setToolTab] = useState('gasto');
  const [showCashClose, setShowCashClose] = useState(false);
  const [cashClose, setCashClose] = useState(null);
  const [loadingCashClose, setLoadingCashClose] = useState(false);
  const [dashboardExtra, setDashboardExtra] = useState(null);
  const [monthlyComparison, setMonthlyComparison] = useState(null);
  const [monthlyRange, setMonthlyRange] = useState(12);
  const [loadingMonthly, setLoadingMonthly] = useState(false);
  const [metaDiaria, setMetaDiaria] = useState(META_FACTURACION_DIARIA_DEFECTO);
  const [metaMensual, setMetaMensual] = useState(META_FACTURACION_MENSUAL_DEFECTO);
  const [metaGananciaDiaria, setMetaGananciaDiaria] = useState(META_GANANCIA_DIARIA_DEFECTO);

  const [gastoMonto, setGastoMonto] = useState('');
  const [gastoMotivo, setGastoMotivo] = useState('');
  const [gastoCategoria, setGastoCategoria] = useState('caja');
  const [savingGasto, setSavingGasto] = useState(false);

  const [calcMonto, setCalcMonto] = useState('');
  const [calcPct, setCalcPct] = useState('');

  const fetchMain = async () => {
    try {
      const [resSummary, resLow, resGlobal, resWM, resSales] = await Promise.all([
        api.get('/reports/summary'),
        api.get('/products/low-stock'),
        api.get('/reports/global-stats'),
        api.get('/products/without-movement?months=3'),
        api.get('/reports/latest-sales?limit=5'),
      ]);

      const chartData = (resSummary.data.ventasPorHora || []).map(item => ({
        hora: String(item._id).padStart(2, '0') + ':00',
        total: item.total,
      }));

      setSummary({ ...resSummary.data, chartData });
      setLowStock(resLow.data);
      setGlobalStats(resGlobal.data);
      setWithoutMovement(resWM.data);
      setRecentSales(Array.isArray(resSales.data) ? resSales.data : []);
    } catch (error) {
      console.error('Error cargando dashboard', error);
    }
  };

  const fetchExtra = async () => {
    try {
      const resExtra = await api.get('/reports/dashboard-extra');
      setDashboardExtra(resExtra.data);
    } catch (error) {
      console.error('Error cargando dashboard-extra', error);
    }
  };

  const fetchMonthly = async (months = monthlyRange) => {
    setLoadingMonthly(true);
    try {
      const { data } = await api.get(`/reports/monthly-comparison?months=${months}`);
      setMonthlyComparison(data);
    } catch (error) {
      console.error('Error cargando comparativa mensual', error);
    } finally {
      setLoadingMonthly(false);
    }
  };

  useEffect(() => {
    api.get('/system-config')
      .then(res => {
        const c = res.data?.config;
        if (c) {
          setMetaDiaria(c.metaFacturacionDiaria || META_FACTURACION_DIARIA_DEFECTO);
          setMetaMensual(c.metaFacturacionMensual || META_FACTURACION_MENSUAL_DEFECTO);
          setMetaGananciaDiaria(c.metaGananciaDiaria || META_GANANCIA_DIARIA_DEFECTO);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchMonthly(monthlyRange);
  }, [monthlyRange]);

  useEffect(() => {
    const fetchAll = async () => {
      await fetchMain();
      setLoading(false);
      await fetchExtra();
    };
    fetchAll();
    // refresca las ultimas ventas cada 60s para que aparezcan sin recargar
    const intervalo = setInterval(() => fetchMain(), 60000);
    return () => clearInterval(intervalo);
  }, []);

  useEffect(() => {
    // revisa pedidos nuevos del catálogo cada 15 segundos
    cargarPedidosNuevos();
    const t = setInterval(cargarPedidosNuevos, 15000);
    return () => clearInterval(t);
  }, []);

  const handleShareCatalog = () => {
    navigator.clipboard.writeText(STORE_URL);
    toast.success('Link de la tienda copiado');
  };

  const refreshSales = async () => {
    setRefreshingSales(true);
    try {
      const { data } = await api.get('/reports/latest-sales?limit=5');
      setRecentSales(Array.isArray(data) ? data : []);
    } catch {
      toast.error('No se pudieron actualizar las ventas');
    } finally {
      setRefreshingSales(false);
    }
  };

  const cargarPedidosNuevos = async () => {
    try {
      const { data } = await api.get('/orders/unread-list?limit=5');
      setUnreadOrders(Array.isArray(data) ? data : []);
    } catch {
      // silencioso: la próxima pasada reintenta
    }
  };

  const marcarPedidosLeidos = async () => {
    try {
      await Promise.all(unreadOrders.map(o => api.patch(`/orders/${o._id}/read`)));
      setUnreadOrders([]);
      toast.success('Pedidos marcados como leídos');
    } catch {
      toast.error('No se pudieron marcar los pedidos');
    }
  };

  const handleCashClose = async () => {
    setLoadingCashClose(true);
    try {
      const { data } = await api.get('/reports/cash-close');
      setCashClose(data);
      setShowCashClose(true);
    } catch {
      toast.error('Error al cargar cierre de caja');
    } finally {
      setLoadingCashClose(false);
    }
  };

  const handleSaveGasto = async (e) => {
    e.preventDefault();
    const montoNum = parseFloat(String(gastoMonto).replace(/[^\d.]/g, ''));
    if (!montoNum || montoNum <= 0) {
      toast.error('Ingresá un monto válido');
      return;
    }
    if (!gastoMotivo.trim()) {
      toast.error('Ingresá el motivo del gasto');
      return;
    }
    setSavingGasto(true);
    try {
      await api.post('/expenses', {
        descripcion: gastoMotivo.trim(),
        monto: montoNum,
        categoria: gastoCategoria,
      });
      toast.success('Gasto registrado y descontado de la facturación');
      setGastoMonto('');
      setGastoMotivo('');
      setGastoCategoria('caja');
      await fetchMain();
      await fetchExtra();
      await fetchMonthly(monthlyRange);
    } catch {
      toast.error('Error al registrar el gasto');
    } finally {
      setSavingGasto(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const totalProducts = globalStats && globalStats.productos ? globalStats.productos.total : 0;
  const extra = dashboardExtra || {};
  const mes = extra.mesActual || {};
  const historico = extra.historicoMensual || [];
  const reposicion = extra.reposicionMercaderia || {};

  const facturacionMesAnterior = mes.facturacionMesAnterior || 0;
  const facturacionActual = summary && summary.mes ? summary.mes.facturacion : 0;
  const gananciaMes = summary && summary.mes ? summary.mes.ganancia : 0;
  const gananciaNeta = mes.gananciaNeta || 0;
  const gastosMes = mes.gastosTotal || 0;
  const diaDelMes = mes.diaDelMes || now.getDate();
  const diasEnMes = mes.diasEnMes || 30;

  const pctFacturacion = facturacionMesAnterior > 0 ? (facturacionActual / facturacionMesAnterior) * 100 : 0;
  const pctGastosFijos = FIXED_COSTS_MONTHLY > 0 ? (facturacionActual / FIXED_COSTS_MONTHLY) * 100 : 0;

  const pctMetaFacturacion = metaMensual > 0 ? (facturacionActual / metaMensual) * 100 : 0;
  const faltaMeta = Math.max(0, metaMensual - facturacionActual);
  const gastosFijosCubiertos = facturacionActual >= FIXED_COSTS_MONTHLY;
  const faltaGastosFijos = Math.max(0, FIXED_COSTS_MONTHLY - facturacionActual);
  const histFacturacion = globalStats && globalStats.ventas ? globalStats.ventas.facturacionTotal : 0;
  const ventasMes = summary && summary.mes ? summary.mes.ventas : 0;
  const netoMes = facturacionActual - gastosMes;

  const gastosHoy = summary ? summary.gastosHoy || 0 : 0;
  const facturacionHoy = summary ? summary.facturacionHoy || 0 : 0;
  const facturacionNetaHoy = summary ? summary.facturacionNetaHoy || 0 : 0;
  const gananciaHoy = summary ? summary.gananciaHoy || 0 : 0;

  const calcMontoNum = parseFloat(String(calcMonto).replace(/[^\d.]/g, '')) || 0;
  const calcPctNum = parseFloat(String(calcPct).replace(/[^\d.]/g, '')) || 0;
  const calcResultado = (calcMontoNum * calcPctNum) / 100;
  const calcFinal = calcMontoNum - calcResultado;

  const ticketPromedio = summary && summary.mes && summary.mes.ventas > 0
    ? summary.mes.facturacion / summary.mes.ventas
    : 0;
  const mcMeses = monthlyComparison?.meses || [];
  const mcActual = mcMeses.length > 0 ? mcMeses[mcMeses.length - 1] : null;
  const mcTotales = monthlyComparison?.totales || null;


  return (
    <div className="space-y-6">

      {/* Aviso de pedidos nuevos del catálogo */}
      {unreadOrders.length > 0 && (
        <section className="rounded-2xl border border-primary/25 bg-gradient-to-r from-primary/[0.12] via-primary/[0.04] to-transparent p-3.5 animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center shrink-0 shadow-glow">
                <ShoppingBag size={17} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-textLight">
                  {unreadOrders.length === 1 ? 'Tenés 1 pedido nuevo' : `Tenés ${unreadOrders.length} pedidos nuevos`}
                </p>
                <p className="text-[10px] text-stone-500">Desde el catálogo público · se actualiza cada 15 segundos</p>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:ml-auto shrink-0">
              <button
                onClick={marcarPedidosLeidos}
                className="px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.09] border border-line text-[11px] font-medium text-textMuted hover:text-textLight transition-colors"
              >
                Marcar leídos
              </button>
              <Link
                to="/orders"
                className="px-3 py-1.5 rounded-lg bg-primary hover:bg-primaryDark text-[11px] font-bold text-white transition-colors flex items-center gap-1.5"
              >
                Ver pedidos <ArrowRight size={11} />
              </Link>
            </div>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {unreadOrders.map(o => (
              <Link
                key={o._id}
                to="/orders"
                className="flex items-center gap-2 bg-surface/60 border border-line/70 rounded-lg px-2.5 py-1.5 hover:border-primary/40 transition-colors"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse shrink-0" />
                <span className="text-[10px] font-bold text-textLight font-mono">{o.numero}</span>
                <span className="text-[10px] text-textMuted truncate max-w-[120px]">{o.cliente && o.cliente.nombre ? o.cliente.nombre : o.clienteNombre}</span>
                <span className="text-[10px] font-bold text-primary">{formatCurrency(o.total)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-line/70 bg-gradient-to-br from-[#1b1410] via-surface to-[#0c0a09] shadow-card animate-fade-in-up">
        <div className="absolute -top-28 -right-20 w-72 h-72 rounded-full bg-primary/[0.14] blur-[100px] pointer-events-none" />
        <div className="absolute -bottom-24 left-1/3 w-64 h-64 rounded-full bg-primary/[0.05] blur-[90px] pointer-events-none" />
        <div className="relative p-5 md:p-6 flex flex-col xl:flex-row gap-6 xl:items-center xl:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-[9px] uppercase tracking-[0.18em] text-stone-500 font-bold">
              <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Panel de control</span>
              <span className="text-stone-700">/</span>
              <span className="normal-case tracking-normal font-medium capitalize">{fechaStr}</span>
            </div>
            <h1 className="mt-2 font-display text-2xl md:text-[28px] leading-9 font-extrabold tracking-tight text-textLight">{greeting()}!</h1>
            <p className="text-xs text-textMuted mt-1 max-w-md">Resumen de ventas, objetivos y rendimiento de tu negocio en tiempo real.</p>

            <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-2">
              <BuscadorClientesRapido />
              <Link to="/clientes" className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-line/70 text-textMuted hover:text-textLight hover:border-stone-600 text-[11px] font-semibold transition-colors shrink-0">
                <Users size={14} /> Ver clientes
              </Link>
            </div>

            <Link to="/analisis-ventas" target="_blank" className="mt-2.5 inline-flex items-center gap-1 text-[10px] font-semibold text-primary/80 hover:text-primary transition-colors">
              <BarChart3 size={11} /> Generar análisis de ventas con IA <ArrowRight size={10} />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-2 w-full xl:w-[340px] shrink-0">
            <Link to="/pos" className="col-span-2 h-11 rounded-xl bg-gradient-to-r from-primary to-primaryDark hover:brightness-110 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-[0_12px_26px_-16px_rgba(249,115,22,0.9)] transition-all">
              <ShoppingCart size={15} /> Nueva venta
            </Link>
            <button
              onClick={handleCashClose}
              disabled={loadingCashClose}
              className="h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/25 hover:bg-emerald-500/15 text-emerald-300 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
            >
              {loadingCashClose ? (
                <span className="w-3.5 h-3.5 border-2 border-emerald-300/30 border-t-emerald-300 rounded-full animate-spin" />
              ) : (
                <Lock size={13} />
              )}
              Cierre de caja
            </button>
            <a href={STORE_URL} target="_blank" rel="noopener noreferrer" className="h-10 rounded-xl bg-white/[0.04] border border-line/70 hover:bg-white/[0.07] hover:border-stone-600 text-textMuted hover:text-textLight text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors">
              <Globe size={13} /> Catálogo
            </a>
            <Link to="/products" className="h-10 rounded-xl bg-white/[0.04] border border-line/70 hover:bg-white/[0.07] hover:border-stone-600 text-textMuted hover:text-textLight text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors">
              <Package size={13} /> Productos
            </Link>
            <button onClick={handleShareCatalog} className="h-10 rounded-xl bg-white/[0.04] border border-line/70 hover:bg-white/[0.07] hover:border-stone-600 text-textMuted hover:text-textLight text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors" title="Compartir catálogo">
              <Share2 size={13} /> Compartir
            </button>
          </div>
        </div>
      </section>

      {/* KPIs del día */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="group relative overflow-hidden rounded-2xl border border-line/70 bg-surface p-4 card-hover">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          <div className="flex items-start justify-between gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-primaryDark flex items-center justify-center shadow-[0_10px_24px_-14px_rgba(249,115,22,0.8)]">
              <DollarSign size={16} className="text-white" />
            </div>
            {gastosHoy > 0 && facturacionHoy > 0 && (
              <span className="text-[9px] font-bold px-1.5 py-1 rounded-md bg-red-500/10 text-red-400">
                -{Math.round((gastosHoy / facturacionHoy) * 100)}% gastos
              </span>
            )}
          </div>
          <p className="text-[9px] uppercase tracking-[0.14em] text-stone-500 font-bold mt-3">Facturación hoy</p>
          <p className="text-[22px] leading-7 font-extrabold text-textLight mt-0.5 truncate tabular-nums">{formatCurrency(facturacionHoy)}</p>
          <p className="text-[10px] text-stone-500 mt-1 truncate">
            {gastosHoy > 0 ? (
              <>Neto <span className={facturacionNetaHoy >= 0 ? 'text-emerald-400 font-semibold' : 'text-red-400 font-semibold'}>{formatCurrency(facturacionNetaHoy)}</span></>
            ) : (
              'Sin gastos registrados'
            )}
          </p>
          <div className="absolute bottom-0 inset-x-0 h-[2px] bg-gradient-to-r from-primary/70 via-primary/25 to-transparent" />
        </div>

        <div className="group relative overflow-hidden rounded-2xl border border-line/70 bg-surface p-4 card-hover">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          <div className="flex items-start justify-between gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center shadow-[0_10px_24px_-14px_rgba(16,185,129,0.8)]">
              <TrendingUp size={16} className="text-white" />
            </div>
            {facturacionHoy > 0 && (
              <span className="text-[9px] font-bold px-1.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400">
                {Math.round((gananciaHoy / facturacionHoy) * 100)}% margen
              </span>
            )}
          </div>
          <p className="text-[9px] uppercase tracking-[0.14em] text-stone-500 font-bold mt-3">Ganancia hoy</p>
          <p className="text-[22px] leading-7 font-extrabold text-textLight mt-0.5 truncate tabular-nums">{formatCurrency(gananciaHoy)}</p>
          <p className="text-[10px] text-stone-500 mt-1 truncate">Meta {formatCurrency(metaGananciaDiaria)}</p>
          <div className="absolute bottom-0 inset-x-0 h-[2px] bg-gradient-to-r from-emerald-500/70 via-emerald-500/25 to-transparent" />
        </div>

        <div className="group relative overflow-hidden rounded-2xl border border-line/70 bg-surface p-4 card-hover">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          <div className="flex items-start justify-between gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center shadow-[0_10px_24px_-14px_rgba(245,158,11,0.8)]">
              <Receipt size={16} className="text-white" />
            </div>
            <span className="text-[9px] font-bold px-1.5 py-1 rounded-md bg-white/[0.04] border border-line/60 text-stone-500">Hoy</span>
          </div>
          <p className="text-[9px] uppercase tracking-[0.14em] text-stone-500 font-bold mt-3">Tickets hoy</p>
          <p className="text-[22px] leading-7 font-extrabold text-textLight mt-0.5 tabular-nums">{summary ? summary.ventasHoy : 0}</p>
          <p className="text-[10px] text-stone-500 mt-1 truncate">
            {summary && summary.ventasHoy > 0 ? `Promedio ${formatCurrency(facturacionHoy / summary.ventasHoy)}` : 'Sin ventas todavía'}
          </p>
          <div className="absolute bottom-0 inset-x-0 h-[2px] bg-gradient-to-r from-amber-500/70 via-amber-500/25 to-transparent" />
        </div>

        <div className="group relative overflow-hidden rounded-2xl border border-line/70 bg-surface p-4 card-hover">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          <div className="flex items-start justify-between gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-purple-700 flex items-center justify-center shadow-[0_10px_24px_-14px_rgba(139,92,246,0.8)]">
              <Package size={16} className="text-white" />
            </div>
            {lowStock.length > 0 && (
              <span className="text-[9px] font-bold px-1.5 py-1 rounded-md bg-amber-500/10 text-amber-400">{lowStock.length} alertas</span>
            )}
          </div>
          <p className="text-[9px] uppercase tracking-[0.14em] text-stone-500 font-bold mt-3">Productos</p>
          <p className="text-[22px] leading-7 font-extrabold text-textLight mt-0.5 tabular-nums">{formatNum(totalProducts)}</p>
          <p className="text-[10px] text-stone-500 mt-1 truncate">
            {lowStock.length > 0 ? 'Con stock bajo' : 'Stock en orden'}
          </p>
          <div className="absolute bottom-0 inset-x-0 h-[2px] bg-gradient-to-r from-violet-500/70 via-violet-500/25 to-transparent" />
        </div>
      </div>

      {/* Objetivos de hoy + estado del mes */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 rounded-2xl border border-line/70 bg-surface p-5 card-hover">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[9px] uppercase tracking-[0.16em] text-stone-500 font-bold">Objetivos de hoy</p>
              <h3 className="text-base font-bold text-textLight mt-0.5">Metas diarias</h3>
            </div>
            <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center">
              <Target size={16} />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
            {(() => {
              const pctDiaria = metaDiaria > 0 ? (facturacionHoy / metaDiaria) * 100 : 0;
              const supero = pctDiaria >= 100;
              return (
                <div className="rounded-xl border border-line/60 bg-white/[0.02] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={'w-6 h-6 rounded-lg flex items-center justify-center ' + (supero ? 'bg-emerald-500/15 text-emerald-400' : 'bg-primary/10 text-primary')}>
                        <DollarSign size={13} />
                      </span>
                      <p className="text-[11px] font-semibold text-textLight">Facturación</p>
                    </div>
                    <span className={'text-[10px] font-bold tabular-nums ' + (supero ? 'text-emerald-400' : 'text-primary')}>{esDemo ? DEMO_MASK : `${pctDiaria.toFixed(0)}%`}</span>
                  </div>
                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <p className="text-[17px] font-extrabold text-textLight tabular-nums truncate">{formatCurrency(facturacionHoy)}</p>
                    <p className="text-[10px] text-stone-500 tabular-nums shrink-0">de {formatCurrency(metaDiaria)}</p>
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-white/[0.05] overflow-hidden">
                    <div
                      className={'h-full rounded-full progress-fill bg-gradient-to-r ' + (supero ? 'from-emerald-500 to-emerald-400' : pctDiaria >= 70 ? 'from-amber-500 to-amber-400' : 'from-primary to-orange-400')}
                      style={{ width: esDemo ? '0%' : Math.min(pctDiaria, 100) + '%' }}
                    />
                  </div>
                  <p className={'text-[10px] mt-1.5 ' + (supero ? 'text-emerald-400 font-semibold' : 'text-stone-500')}>
                    {esDemo ? 'Datos ocultos en modo demo' : supero ? 'Meta superada' : 'Falta ' + formatCurrency(Math.max(0, metaDiaria - facturacionHoy))}
                  </p>
                </div>
              );
            })()}

            {(() => {
              const pctGanancia = metaGananciaDiaria > 0 ? (gananciaHoy / metaGananciaDiaria) * 100 : 0;
              const supero = pctGanancia >= 100;
              return (
                <div className="rounded-xl border border-line/60 bg-white/[0.02] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={'w-6 h-6 rounded-lg flex items-center justify-center ' + (supero ? 'bg-emerald-500/15 text-emerald-400' : 'bg-violet-500/10 text-violet-300')}>
                        <Wallet size={13} />
                      </span>
                      <p className="text-[11px] font-semibold text-textLight">Ganancia</p>
                    </div>
                    <span className={'text-[10px] font-bold tabular-nums ' + (supero ? 'text-emerald-400' : 'text-violet-300')}>{esDemo ? DEMO_MASK : `${pctGanancia.toFixed(0)}%`}</span>
                  </div>
                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <p className="text-[17px] font-extrabold text-textLight tabular-nums truncate">{formatCurrency(gananciaHoy)}</p>
                    <p className="text-[10px] text-stone-500 tabular-nums shrink-0">de {formatCurrency(metaGananciaDiaria)}</p>
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-white/[0.05] overflow-hidden">
                    <div
                      className={'h-full rounded-full progress-fill bg-gradient-to-r ' + (supero ? 'from-emerald-500 to-emerald-400' : pctGanancia >= 70 ? 'from-violet-500 to-purple-400' : 'from-primary to-orange-400')}
                      style={{ width: esDemo ? '0%' : Math.min(pctGanancia, 100) + '%' }}
                    />
                  </div>
                  <p className={'text-[10px] mt-1.5 ' + (supero ? 'text-emerald-400 font-semibold' : 'text-stone-500')}>
                    {esDemo ? 'Datos ocultos en modo demo' : supero ? 'Meta superada' : 'Falta ' + formatCurrency(Math.max(0, metaGananciaDiaria - gananciaHoy))}
                  </p>
                </div>
              );
            })()}
          </div>

          <div className="mt-4 pt-3 border-t border-line/60 grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-[9px] uppercase tracking-[0.12em] text-stone-500 font-bold">Gastos hoy</p>
              <p className="text-[11px] font-bold text-danger tabular-nums mt-0.5">{formatCurrency(gastosHoy)}</p>
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-[0.12em] text-stone-500 font-bold">Neto hoy</p>
              <p className={'text-[11px] font-bold tabular-nums mt-0.5 ' + (facturacionNetaHoy >= 0 ? 'text-emerald-400' : 'text-red-400')}>{formatCurrency(facturacionNetaHoy)}</p>
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-[0.12em] text-stone-500 font-bold">Ventas</p>
              <p className="text-[11px] font-bold text-textLight tabular-nums mt-0.5">{summary ? summary.ventasHoy : 0}</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-line/70 bg-surface p-5 card-hover">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[9px] uppercase tracking-[0.16em] text-stone-500 font-bold">Mes en curso</p>
              <h3 className="text-base font-bold text-textLight mt-0.5">{meses[now.getMonth()]}</h3>
            </div>
            <span className="text-[9px] font-bold px-2 py-1 rounded-md bg-white/[0.04] border border-line/60 text-stone-500 tabular-nums shrink-0">{diaDelMes} / {diasEnMes}</span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            {[
              { label: 'Facturación', value: formatCurrency(facturacionActual), cls: 'text-textLight' },
              { label: 'Ganancia neta', value: formatCurrency(gananciaNeta), cls: gananciaNeta >= 0 ? 'text-emerald-400' : 'text-red-400' },
              { label: 'Gastos', value: formatCurrency(gastosMes), cls: 'text-danger' },
              { label: 'Ticket promedio', value: formatCurrency(ticketPromedio), cls: 'text-textLight' },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border border-line/60 bg-white/[0.02] px-3 py-2">
                <p className="text-[9px] uppercase tracking-[0.12em] text-stone-500 font-bold">{s.label}</p>
                <p className={'text-[12px] font-bold mt-0.5 tabular-nums truncate ' + s.cls}>{s.value}</p>
              </div>
            ))}
          </div>

          <div className="mt-4">
            <div className="flex justify-between text-[10px] mb-1">
              <span className="text-stone-500">Meta mensual</span>
              <span className="text-stone-500 tabular-nums">{esDemo ? DEMO_MASK : `${pctMetaFacturacion.toFixed(0)}%`}</span>
            </div>
            <div className="h-2 bg-white/[0.05] rounded-full overflow-hidden">
              <div
                className={'h-full rounded-full progress-fill bg-gradient-to-r ' + (pctMetaFacturacion >= 100 ? 'from-emerald-500 to-emerald-400' : pctMetaFacturacion >= 70 ? 'from-amber-500 to-amber-400' : 'from-primary to-orange-400')}
                style={{ width: esDemo ? '0%' : Math.min(100, pctMetaFacturacion) + '%' }}
              />
            </div>
            <p className="text-[10px] text-stone-500 mt-1">
              {esDemo ? 'Datos ocultos en modo demo' : pctMetaFacturacion >= 100 ? '¡Meta lograda!' : 'Falta ' + formatCurrency(faltaMeta)}
            </p>
          </div>

          <div className="mt-3 pt-3 border-t border-line/60 flex items-center justify-between gap-2 text-[10px]">
            {esDemo ? (
              <span className="text-stone-500">Datos ocultos</span>
            ) : facturacionMesAnterior > 0 ? (
              <span className={pctFacturacion >= 100 ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                {pctFacturacion >= 100 ? '+' : ''}{(pctFacturacion - 100).toFixed(0)}% vs mes ant.
              </span>
            ) : (
              <span className="text-stone-500">Sin historial previo</span>
            )}
            <Link to="/products" className="text-amber-400/80 hover:text-amber-400 inline-flex items-center gap-1 font-semibold transition-colors">
              <RefreshCw size={10} /> {reposicion.productosNecesitan || 0} reponer
            </Link>
          </div>
        </div>
      </div>

      {/* Herramientas rápidas */}
      <div className="rounded-2xl border border-line/70 bg-surface p-5 card-hover">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[9px] uppercase tracking-[0.16em] text-stone-500 font-bold">Herramientas</p>
            <h3 className="text-base font-bold text-textLight mt-0.5">Acciones rápidas</h3>
          </div>
          <div className="flex rounded-xl bg-white/[0.03] border border-line/60 p-1">
            <button
              onClick={() => setToolTab('gasto')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all ${toolTab === 'gasto' ? 'bg-primary text-white shadow-[0_6px_16px_-10px_rgba(249,115,22,0.9)]' : 'text-textMuted hover:text-textLight'}`}
            >
              <ReceiptText size={13} /> Gasto del día
            </button>
            <button
              onClick={() => setToolTab('calc')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all ${toolTab === 'calc' ? 'bg-emerald-500 text-white shadow-[0_6px_16px_-10px_rgba(16,185,129,0.9)]' : 'text-textMuted hover:text-textLight'}`}
            >
              <Calculator size={13} /> Calculadora
            </button>
          </div>
        </div>

        {toolTab === 'gasto' ? (
          <form onSubmit={handleSaveGasto} className="mt-4 grid grid-cols-1 md:grid-cols-[1fr_1fr_1.7fr_auto] gap-2.5 items-end">
            <div>
              <label className="block text-[9px] text-stone-500 uppercase tracking-[0.12em] font-bold mb-1">Monto ($)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={gastoMonto}
                onChange={(e) => setGastoMonto(e.target.value)}
                placeholder="5000"
                className="w-full bg-background/70 border border-line rounded-xl px-3 py-2 text-[12px] text-textLight focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/60 placeholder:text-stone-600 tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[9px] text-stone-500 uppercase tracking-[0.12em] font-bold mb-1">Categoría</label>
              <select
                value={gastoCategoria}
                onChange={(e) => setGastoCategoria(e.target.value)}
                className="w-full bg-background/70 border border-line rounded-xl px-3 py-2 text-[12px] text-textLight focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/60 cursor-pointer"
              >
                <option value="caja">Caja</option>
                <option value="otros">Otros</option>
                <option value="alquiler">Alquiler</option>
                <option value="servicios">Servicios</option>
                <option value="insumos">Insumos</option>
                <option value="mantenimiento">Mantenimiento</option>
                <option value="impuestos">Impuestos</option>
                <option value="sueldos">Sueldos</option>
              </select>
            </div>
            <div>
              <label className="block text-[9px] text-stone-500 uppercase tracking-[0.12em] font-bold mb-1">Motivo / razón</label>
              <input
                type="text"
                value={gastoMotivo}
                onChange={(e) => setGastoMotivo(e.target.value)}
                placeholder="Ej: comida del día, viático, bolsas..."
                className="w-full bg-background/70 border border-line rounded-xl px-3 py-2 text-[12px] text-textLight focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/60 placeholder:text-stone-600"
              />
            </div>
            <button
              type="submit"
              disabled={savingGasto}
              className="h-[38px] px-4 bg-gradient-to-r from-red-500 to-rose-600 hover:brightness-110 text-white rounded-xl font-bold text-[11px] transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_10px_24px_-16px_rgba(239,68,68,0.9)]"
            >
              {savingGasto ? (
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <ReceiptText size={13} />
              )}
              Registrar
            </button>
            {gastosHoy > 0 && (
              <p className="md:col-span-4 text-[10px] text-stone-500">
                Hoy ya registraste <span className="text-danger font-semibold">{formatCurrency(gastosHoy)}</span> en gastos de caja.
              </p>
            )}
          </form>
        ) : (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
            <div>
              <label className="block text-[9px] text-stone-500 uppercase tracking-[0.12em] font-bold mb-1">Monto ($)</label>
              <input
                type="number"
                min="0"
                value={calcMonto}
                onChange={(e) => setCalcMonto(e.target.value)}
                placeholder="100000"
                className="w-full bg-background/70 border border-line rounded-xl px-3 py-2 text-[12px] text-textLight focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/60 placeholder:text-stone-600 tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[9px] text-stone-500 uppercase tracking-[0.12em] font-bold mb-1">Porcentaje (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={calcPct}
                onChange={(e) => setCalcPct(e.target.value)}
                placeholder="15"
                className="w-full bg-background/70 border border-line rounded-xl px-3 py-2 text-[12px] text-textLight focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/60 placeholder:text-stone-600 tabular-nums"
              />
            </div>
            <div className="rounded-xl border border-line/60 bg-white/[0.02] px-3 py-2 h-[38px] flex items-center justify-between gap-2">
              {calcMontoNum > 0 && calcPctNum > 0 ? (
                <>
                  <div className="min-w-0">
                    <p className="text-[9px] uppercase tracking-[0.12em] text-stone-500 font-bold leading-none">Descuento</p>
                    <p className="text-[10px] text-danger font-semibold tabular-nums mt-0.5">-{formatCurrency(calcResultado)}</p>
                  </div>
                  <p className="text-[13px] font-extrabold text-emerald-400 tabular-nums shrink-0">{formatCurrency(calcFinal)}</p>
                </>
              ) : (
                <p className="text-[10px] text-stone-500">Ingresá monto y % para calcular</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Facturación histórica */}
      {historico.length > 0 && (
        <div className="rounded-2xl border border-line/70 bg-surface p-5 card-hover">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[9px] uppercase tracking-[0.16em] text-stone-500 font-bold">Rendimiento</p>
              <h3 className="text-base font-bold text-textLight mt-0.5">Facturación histórica</h3>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-primary" />
                <span className="text-[10px] text-stone-500">Facturación</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-[10px] text-stone-500">Ganancia neta</span>
              </div>
              <span className="text-[9px] text-stone-500 bg-white/[0.04] border border-line/60 px-2 py-1 rounded-md uppercase tracking-[0.12em] font-bold">12 meses</span>
            </div>
          </div>

          <div className="mt-5 h-72">
            {esDemo ? (
              <div className="h-full rounded-xl border border-dashed border-line/70 bg-white/[0.01] flex flex-col items-center justify-center gap-2 text-stone-500">
                <span className="text-3xl font-extrabold tracking-[0.3em]">{DEMO_MASK}</span>
                <span className="text-[10px] uppercase tracking-[0.14em]">Facturación y ganancia ocultas en modo demo</span>
              </div>
            ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={historico}>
                <defs>
                  <linearGradient id="colorFacturacion" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorGanancia" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.24} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1c1916" vertical={false} />
                <XAxis dataKey="nombre" stroke="#57534e" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#57534e" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(val) => '$' + (val >= 1000000 ? (val / 1000000).toFixed(1) + 'M' : val >= 1000 ? (val / 1000).toFixed(0) + 'k' : val)} />
                <RechartsTooltip
                  cursor={{ fill: '#1c1916', opacity: 0.6 }}
                  contentStyle={{ backgroundColor: '#12100e', borderColor: '#2a2521', borderRadius: '0.75rem', border: '1px solid #2a2521', boxShadow: '0 10px 30px -10px rgba(0,0,0,0.5)' }}
                  labelStyle={{ color: '#a89e8d', fontSize: 12 }}
                  formatter={(value, name) => [formatCurrency(value), name === 'facturacion' ? 'Facturación' : 'Ganancia neta']}
                />
                <Area type="monotone" dataKey="facturacion" stroke="#f97316" strokeWidth={2} fillOpacity={1} fill="url(#colorFacturacion)" />
                <Area type="monotone" dataKey="gananciaNeta" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorGanancia)" />
              </AreaChart>
            </ResponsiveContainer>
            )}
          </div>

          <div className="mt-4 grid grid-cols-3 md:grid-cols-6 gap-2">
            {historico.slice(-6).map((h) => {
              const actual = h.mes === (mes.mesActualSeleccionado || historico[historico.length - 1]?.mes);
              return (
                <div key={h.mes} className={'rounded-xl border px-2.5 py-2 ' + (actual ? 'border-primary/30 bg-primary/[0.06]' : 'border-line/60 bg-white/[0.02]')}>
                  <p className="text-[9px] uppercase tracking-[0.1em] text-stone-500 font-bold truncate">{h.nombre}</p>
                  <p className="text-[11px] font-bold text-textLight tabular-nums truncate mt-0.5">{formatCurrency(h.facturacion)}</p>
                  <p className={'text-[9px] tabular-nums truncate ' + (typeof h.gananciaNeta === 'number' ? (h.gananciaNeta >= 0 ? 'text-emerald-400' : 'text-red-400') : 'text-stone-500')}>{formatCurrency(h.gananciaNeta)}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Comparativa mes a mes */}
      {mcActual && (
        <div className="rounded-2xl border border-line/70 bg-surface p-5 card-hover">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[9px] uppercase tracking-[0.16em] text-stone-500 font-bold">Crecimiento</p>
              <h3 className="text-base font-bold text-textLight mt-0.5">Comparativa mes a mes</h3>
              <p className="text-[11px] text-stone-500 mt-0.5">Ventas, ganancias, gastos y facturación electrónica, mes a mes</p>
            </div>
            <div className="flex items-center gap-2">
              {loadingMonthly && <RefreshCw size={13} className="text-primary animate-spin" />}
              <div className="flex items-center gap-0.5 rounded-lg bg-white/[0.03] border border-line/60 p-0.5">
                {[6, 12, 24].map((m) => (
                  <button
                    key={m}
                    onClick={() => setMonthlyRange(m)}
                    className={'px-2.5 py-1.5 rounded-md text-[10px] font-bold transition-all ' + (monthlyRange === m ? 'bg-primary/15 text-primary' : 'text-stone-500 hover:text-textLight')}
                  >
                    {m} meses
                  </button>
                ))}
              </div>
            </div>
          </div>

          {esDemo ? (
            <div className="mt-5 h-56 rounded-xl border border-dashed border-line/70 bg-white/[0.01] flex flex-col items-center justify-center gap-2 text-stone-500">
              <span className="text-3xl font-extrabold tracking-[0.3em]">{DEMO_MASK}</span>
              <span className="text-[10px] uppercase tracking-[0.14em]">Reporte mensual oculto en modo demo</span>
            </div>
          ) : (
            <>
              {/* KPI del mes actual vs mes anterior */}
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                <div className="rounded-2xl border border-line/70 bg-white/[0.02] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[9px] uppercase tracking-[0.14em] text-stone-500 font-bold">Ventas del mes</p>
                    <Wallet size={14} className="text-primary" />
                  </div>
                  <p className="text-[21px] leading-7 font-extrabold text-textLight tabular-nums mt-1.5">{formatCurrency(mcActual.facturacion)}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <DeltaBadge value={mcActual.variacion?.facturacionPct} />
                    <span className="text-[10px] text-stone-500">vs mes anterior ({formatCurrency(mcActual.mesAnterior?.facturacion || 0)})</span>
                  </div>
                </div>

                <div className="rounded-2xl border border-line/70 bg-white/[0.02] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[9px] uppercase tracking-[0.14em] text-stone-500 font-bold">Ganancia neta</p>
                    <TrendingUp size={14} className="text-emerald-400" />
                  </div>
                  <p className={'text-[21px] leading-7 font-extrabold tabular-nums mt-1.5 ' + (mcActual.gananciaNeta >= 0 ? 'text-emerald-400' : 'text-red-400')}>{formatCurrency(mcActual.gananciaNeta)}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <DeltaBadge value={mcActual.variacion?.gananciaNetaPct} />
                    <span className="text-[10px] text-stone-500">Margen bruto {String(mcActual.margenBrutoPct).replace('.', ',')}% · Gastos {formatCurrency(mcActual.gastos)}</span>
                  </div>
                </div>

                <div className="rounded-2xl border border-line/70 bg-white/[0.02] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[9px] uppercase tracking-[0.14em] text-stone-500 font-bold">Ventas realizadas</p>
                    <ShoppingCart size={14} className="text-sky-400" />
                  </div>
                  <p className="text-[21px] leading-7 font-extrabold text-textLight tabular-nums mt-1.5">{formatNum(mcActual.tickets)} <span className="text-[11px] font-semibold text-textMuted">tickets</span></p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <DeltaBadge value={mcActual.variacion?.ticketsPct} />
                    <span className="text-[10px] text-stone-500">Ticket promedio {formatCurrency(mcActual.ticketPromedio)}</span>
                  </div>
                </div>

                <div className="rounded-2xl border border-line/70 bg-white/[0.02] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[9px] uppercase tracking-[0.14em] text-stone-500 font-bold">Facturación electrónica</p>
                    <ReceiptText size={14} className="text-sky-400" />
                  </div>
                  <p className="text-[21px] leading-7 font-extrabold text-textLight tabular-nums mt-1.5">{formatNum(mcActual.facturasCantidad)} <span className="text-[11px] font-semibold text-textMuted">facturas ARCA</span></p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <DeltaBadge value={mcActual.variacion?.montoFacturadoPct} />
                    <span className="text-[10px] text-stone-500">Facturado {formatCurrency(mcActual.montoFacturado)}{mcActual.porcentajeFacturado !== null ? ` · ${String(mcActual.porcentajeFacturado).replace('.', ',')}% de las ventas` : ''}</span>
                  </div>
                </div>
              </div>

              {/* Gráfico evolutivo */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-primary" />
                    <span className="text-[10px] text-stone-500">Ventas</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-sky-400" />
                    <span className="text-[10px] text-stone-500">Facturado ARCA</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span className="text-[10px] text-stone-500">Ganancia neta</span>
                  </div>
                </div>
                <span className="text-[9px] text-stone-500">{mcActual.nombreLargo} está en curso</span>
              </div>
              <div className="mt-3 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={mcMeses} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1c1916" vertical={false} />
                    <XAxis dataKey="nombre" stroke="#57534e" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis stroke="#57534e" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(val) => { const abs = Math.abs(val); const sign = val < 0 ? '-' : ''; return sign + '$' + (abs >= 1000000 ? (abs / 1000000).toFixed(1) + 'M' : abs >= 1000 ? (abs / 1000).toFixed(0) + 'k' : abs); }} />
                    <RechartsTooltip
                      cursor={{ fill: '#1c1916', opacity: 0.6 }}
                      contentStyle={{ backgroundColor: '#12100e', borderColor: '#2a2521', borderRadius: '0.75rem', border: '1px solid #2a2521', boxShadow: '0 10px 30px -10px rgba(0,0,0,0.5)' }}
                      labelStyle={{ color: '#a89e8d', fontSize: 12 }}
                      labelFormatter={(label, payload) => (payload && payload[0] ? payload[0].payload.nombreLargo : label)}
                      formatter={(value, name) => [formatCurrency(value), name === 'facturacion' ? 'Ventas' : name === 'montoFacturado' ? 'Facturado ARCA' : 'Ganancia neta']}
                    />
                    <Bar dataKey="facturacion" name="facturacion" fill="#f97316" radius={[5, 5, 0, 0]} maxBarSize={24} />
                    <Bar dataKey="montoFacturado" name="montoFacturado" fill="#38bdf8" radius={[5, 5, 0, 0]} maxBarSize={24} />
                    <Line type="monotone" dataKey="gananciaNeta" name="gananciaNeta" stroke="#10b981" strokeWidth={2} dot={{ r: 2.5, fill: '#10b981', strokeWidth: 0 }} activeDot={{ r: 4 }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              {/* Tabla comparativa */}
              <div className="mt-5 overflow-x-auto custom-scrollbar rounded-xl border border-line/60">
                <table className="w-full min-w-[1040px] text-left text-[11px] text-textLight">
                  <thead className="bg-white/[0.03] text-[9px] uppercase tracking-[0.1em] text-stone-500">
                    <tr>
                      <th className="px-3 py-2.5 font-bold">Mes</th>
                      <th className="px-3 py-2.5 font-bold text-right">Ventas</th>
                      <th className="px-3 py-2.5 font-bold text-right">Var. mes ant.</th>
                      <th className="px-3 py-2.5 font-bold text-right">Tickets</th>
                      <th className="px-3 py-2.5 font-bold text-right">Ticket prom.</th>
                      <th className="px-3 py-2.5 font-bold text-right">Ganancia bruta</th>
                      <th className="px-3 py-2.5 font-bold text-right">Gastos</th>
                      <th className="px-3 py-2.5 font-bold text-right">Ganancia neta</th>
                      <th className="px-3 py-2.5 font-bold text-right">Facturas ARCA</th>
                      <th className="px-3 py-2.5 font-bold text-right">Facturado ARCA</th>
                      <th className="px-3 py-2.5 font-bold text-right">% facturado</th>
                      <th className="px-3 py-2.5 font-bold text-right">Clientes nuevos</th>
                      <th className="px-3 py-2.5 font-bold">Producto top</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/50">
                    {[...mcMeses].reverse().map((m) => (
                      <tr key={m.mes} className={m.esMesActual ? 'bg-primary/[0.06]' : 'hover:bg-white/[0.02] transition-colors'}>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <span className="font-bold text-textLight">{m.nombre}</span>
                          {m.esMesActual && <span className="ml-1.5 text-[8px] font-bold uppercase tracking-wider text-primary bg-primary/10 border border-primary/20 px-1.5 py-0.5 rounded">En curso</span>}
                        </td>
                        <td className="px-3 py-2.5 text-right font-bold tabular-nums whitespace-nowrap">{formatCurrency(m.facturacion)}</td>
                        <td className="px-3 py-2.5 text-right whitespace-nowrap">
                          {m.variacion?.facturacionPct === null || m.variacion?.facturacionPct === undefined ? (
                            <span className="text-stone-600">—</span>
                          ) : (
                            <span className={'font-bold tabular-nums ' + (m.variacion.facturacionPct >= 0 ? 'text-emerald-400' : 'text-red-400')}>
                              {m.variacion.facturacionPct >= 0 ? '▲ +' : '▼ '}{String(m.variacion.facturacionPct).replace('.', ',')}%
                            </span>
                          )}
                          {m.variacionAnual?.facturacionPct !== null && m.variacionAnual?.facturacionPct !== undefined && (
                            <p className="text-[9px] text-stone-500 mt-0.5">vs año ant. {m.variacionAnual.facturacionPct >= 0 ? '+' : ''}{String(m.variacionAnual.facturacionPct).replace('.', ',')}%</p>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums text-textMuted whitespace-nowrap">{formatNum(m.tickets)}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums text-textMuted whitespace-nowrap">{formatCurrency(m.ticketPromedio)}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums whitespace-nowrap">{formatCurrency(m.gananciaBruta)}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums text-amber-300/90 whitespace-nowrap">{formatCurrency(m.gastos)}</td>
                        <td className={'px-3 py-2.5 text-right font-bold tabular-nums whitespace-nowrap ' + (m.gananciaNeta >= 0 ? 'text-emerald-400' : 'text-red-400')}>{formatCurrency(m.gananciaNeta)}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums text-textMuted whitespace-nowrap">{formatNum(m.facturasCantidad)}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums text-sky-300/90 whitespace-nowrap">{formatCurrency(m.montoFacturado)}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums text-textMuted whitespace-nowrap">{m.porcentajeFacturado !== null ? `${String(m.porcentajeFacturado).replace('.', ',')}%` : '—'}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums text-textMuted whitespace-nowrap">{formatNum(m.clientesNuevos)}</td>
                        <td className="px-3 py-2.5 text-textMuted max-w-[180px] truncate" title={m.productoTop?.nombre || ''}>
                          {m.productoTop ? `${m.productoTop.nombre} · ${formatNum(m.productoTop.cantidad)} u.` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Resumen del período */}
              <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                <div className="rounded-xl border border-line/60 bg-white/[0.02] px-3.5 py-2.5">
                  <p className="text-[9px] uppercase tracking-[0.12em] text-stone-500 font-bold">Ventas del período ({monthlyComparison?.mesesConsultados || monthlyRange} meses)</p>
                  <p className="text-[15px] font-extrabold text-textLight tabular-nums mt-0.5">{formatCurrency(mcTotales?.facturacion || 0)}</p>
                </div>
                <div className="rounded-xl border border-line/60 bg-white/[0.02] px-3.5 py-2.5">
                  <p className="text-[9px] uppercase tracking-[0.12em] text-stone-500 font-bold">Ganancia neta acumulada</p>
                  <p className={'text-[15px] font-extrabold tabular-nums mt-0.5 ' + ((mcTotales?.gananciaNeta || 0) >= 0 ? 'text-emerald-400' : 'text-red-400')}>{formatCurrency(mcTotales?.gananciaNeta || 0)}</p>
                </div>
                <div className="rounded-xl border border-line/60 bg-white/[0.02] px-3.5 py-2.5">
                  <p className="text-[9px] uppercase tracking-[0.12em] text-stone-500 font-bold">Promedio mensual</p>
                  <p className="text-[15px] font-extrabold text-textLight tabular-nums mt-0.5">{formatCurrency(monthlyComparison?.promedioMensualFacturacion || 0)}</p>
                </div>
                <div className="rounded-xl border border-line/60 bg-white/[0.02] px-3.5 py-2.5">
                  <p className="text-[9px] uppercase tracking-[0.12em] text-stone-500 font-bold">Mejor mes</p>
                  <p className="text-[15px] font-extrabold text-textLight tabular-nums mt-0.5 truncate">
                    {monthlyComparison?.mejorMes?.nombre || '—'} <span className="text-[11px] font-semibold text-textMuted">· {formatCurrency(monthlyComparison?.mejorMes?.facturacion || 0)}</span>
                  </p>
                </div>
              </div>
              <p className="mt-3 text-[10px] text-stone-500">
                Facturación electrónica: comprobantes ARCA emitidos en el ambiente actual ({monthlyComparison?.ambiente || 'produccion'}) y su importe. El mes en curso se compara con meses completos.
              </p>
            </>
          )}
        </div>
      )}

      {/* Ventas por hora + productos destacados */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 rounded-2xl border border-line/70 bg-surface p-5 card-hover">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[9px] uppercase tracking-[0.16em] text-stone-500 font-bold">Actividad</p>
              <h3 className="text-base font-bold text-textLight mt-0.5">Ventas por hora</h3>
            </div>
            <span className="text-[9px] text-stone-500 bg-white/[0.04] border border-line/60 px-2 py-1 rounded-md uppercase tracking-[0.12em] font-bold">Hoy</span>
          </div>
          <div className="mt-4 h-64 w-full">
            {esDemo ? (
              <div className="h-full rounded-xl border border-dashed border-line/70 bg-white/[0.01] flex flex-col items-center justify-center gap-2 text-stone-500">
                <span className="text-2xl font-extrabold tracking-[0.3em]">{DEMO_MASK}</span>
                <span className="text-[10px] uppercase tracking-[0.14em]">Ventas por hora ocultas en modo demo</span>
              </div>
            ) : (
            <ResponsiveContainer width="100%" height="100%" minHeight={200}>
              <BarChart data={summary ? summary.chartData : []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1c1916" vertical={false} />
                <XAxis dataKey="hora" stroke="#57534e" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#57534e" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(val) => '$' + (val >= 1000 ? (val / 1000).toFixed(0) + 'k' : val)} />
                <RechartsTooltip
                  cursor={{ fill: '#1c1916', opacity: 0.6 }}
                  contentStyle={{ backgroundColor: '#12100e', borderColor: '#2a2521', borderRadius: '0.75rem', border: '1px solid #2a2521', boxShadow: '0 10px 30px -10px rgba(0,0,0,0.5)' }}
                  labelStyle={{ color: '#a89e8d', fontSize: 12 }}
                  formatter={(value) => [formatCurrency(value), 'Ventas']}
                />
                <Bar dataKey="total" fill="#f97316" radius={[6, 6, 0, 0]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-line/70 bg-surface p-5 card-hover flex flex-col">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[9px] uppercase tracking-[0.16em] text-stone-500 font-bold">Inventario</p>
              <h3 className="text-base font-bold text-textLight mt-0.5">Productos</h3>
            </div>
            <div className="flex rounded-lg bg-white/[0.03] border border-line/60 p-0.5">
              <button
                onClick={() => setActiveTab('top')}
                className={'px-2.5 py-1.5 rounded-md text-[10px] font-bold transition-all ' + (activeTab === 'top' ? 'bg-primary/15 text-primary' : 'text-stone-500 hover:text-textLight')}
              >
                Top
              </button>
              <button
                onClick={() => setActiveTab('stock')}
                className={'px-2.5 py-1.5 rounded-md text-[10px] font-bold transition-all ' + (activeTab === 'stock' ? 'bg-amber-500/15 text-amber-400' : 'text-stone-500 hover:text-textLight')}
              >
                Stock bajo
              </button>
            </div>
          </div>

          <div className="mt-3 space-y-1.5 max-h-64 overflow-y-auto custom-scrollbar pr-1 flex-1">
            {activeTab === 'top' ? (
              summary && summary.topProducts && summary.topProducts.length > 0 ? (
                summary.topProducts.map((p, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-2 p-2 rounded-xl hover:bg-white/[0.03] transition-colors">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={'w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-extrabold shrink-0 ' + (idx === 0 ? 'bg-amber-500/20 text-amber-400' : idx === 1 ? 'bg-stone-400/15 text-stone-300' : idx === 2 ? 'bg-amber-700/20 text-amber-600' : 'bg-white/[0.04] text-stone-500')}>
                        {idx + 1}
                      </div>
                      <p className="text-[12px] font-medium text-textLight truncate">{p.nombre}</p>
                    </div>
                    <span className="text-[10px] font-bold text-primary bg-primary/10 px-2 py-1 rounded-md shrink-0 tabular-nums">{p.cantidad} und.</span>
                  </div>
                ))
              ) : (
                <p className="text-stone-500 text-xs text-center py-6">Sin ventas hoy</p>
              )
            ) : (
              lowStock.length > 0 ? (
                lowStock.slice(0, 6).map((p) => (
                  <div key={p._id} className="flex items-center justify-between gap-2 p-2 rounded-xl hover:bg-white/[0.03] transition-colors">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={'w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ' + (p.stock === 0 ? 'bg-red-500/15' : 'bg-amber-500/15')}>
                        <AlertCircle size={13} className={p.stock === 0 ? 'text-red-400' : 'text-amber-400'} />
                      </div>
                      <p className="text-[12px] text-textLight truncate">{p.nombre}</p>
                    </div>
                    <span className={'text-[10px] font-bold px-2 py-1 rounded-md shrink-0 tabular-nums ' + (p.stock === 0 ? 'bg-red-500/15 text-red-400' : 'bg-amber-500/15 text-amber-400')}>
                      {p.stock} {p.unidadMedida === 'unidad' ? 'u.' : p.unidadMedida}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-stone-500 text-xs text-center py-6">Stock en orden</p>
              )
            )}
          </div>

          <Link to={activeTab === 'top' ? '/rventas' : '/products'} className="mt-3 flex items-center justify-center gap-1 text-[10px] font-semibold text-primary/80 hover:text-primary transition-colors pt-2.5 border-t border-line/60">
            Ver más <ChevronRight size={11} />
          </Link>
        </div>
      </div>

      {/* Últimas ventas */}
      <section className="rounded-2xl border border-line/70 bg-surface overflow-hidden card-hover">
        <div className="flex items-center gap-2 px-4 py-3.5">
          <button
            onClick={() => setShowRecentSales(s => !s)}
            className="flex items-center gap-2 py-1 text-left flex-1 min-w-0 transition-colors"
            title={showRecentSales ? 'Contraer' : 'Expandir'}
          >
            <div className="w-7 h-7 rounded-lg bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
              <Clock size={13} />
            </div>
            <div className="min-w-0">
              <p className="text-[9px] uppercase tracking-[0.16em] text-stone-500 font-bold">Actividad reciente</p>
              <h3 className="text-sm font-bold text-textLight leading-tight">
                Últimas ventas
                <span className="ml-1.5 text-[10px] font-normal text-stone-500">({recentSales.length})</span>
              </h3>
            </div>
            {showRecentSales ? <ChevronUp size={15} className="text-stone-500 shrink-0 ml-auto" /> : <ChevronDown size={15} className="text-stone-500 shrink-0 ml-auto" />}
          </button>
          <button
            onClick={refreshSales}
            disabled={refreshingSales}
            className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-stone-500 hover:text-textLight transition-colors shrink-0"
            title="Actualizar ventas"
          >
            <RefreshCw size={13} className={refreshingSales ? 'animate-spin' : ''} />
          </button>
          <Link to="/sales" className="text-[10px] font-semibold text-primary/80 hover:text-primary flex items-center gap-1 shrink-0 transition-colors">
            Ver todas <ArrowRight size={11} />
          </Link>
        </div>

        {showRecentSales && (
          <div className="border-t border-line/60">
            {loading ? (
              <div className="divide-y divide-line/50">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="px-4 py-3.5 animate-pulse space-y-2">
                    <div className="h-2.5 w-40 rounded bg-white/[0.05]" />
                    <div className="h-2.5 w-full rounded bg-white/[0.03]" />
                  </div>
                ))}
              </div>
            ) : recentSales.length === 0 ? (
              <p className="text-xs text-stone-500 py-8 text-center">Todavía no hay ventas registradas.</p>
            ) : (
              <div className="divide-y divide-line/50">
                {recentSales.map(v => (
                  <div key={v._id} className="px-4 py-3 hover:bg-white/[0.02] transition-colors">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-textLight bg-white/[0.04] border border-line/60 px-2 py-1 rounded-md">
                        <Receipt size={11} className="text-primary" />
                        {v.numeroTicket}
                      </span>
                      <span className="text-[10px] text-stone-500 inline-flex items-center gap-1">
                        <Clock size={10} /> {formatHours(v.fecha)}
                      </span>
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/[0.04] border border-line/60 text-stone-500 capitalize">{v.metodoPago}</span>
                      {v.cliente ? (
                        <span className="inline-flex items-center gap-1.5 text-[10px] text-sky-400/90 min-w-0">
                          <Users size={10} className="shrink-0" />
                          <span className="truncate max-w-[160px]">{v.cliente.nombre}</span>
                          {v.puntosGanados > 0 && <span className="text-[9px] px-1 py-px rounded bg-primary/15 text-primary shrink-0">+{v.puntosGanados} pts</span>}
                        </span>
                      ) : (
                        <span className="text-[10px] text-stone-600 italic">Sin cliente</span>
                      )}

                      <div className="ml-auto flex items-center gap-4 shrink-0">
                        <div className="text-right">
                          <p className="text-[8px] uppercase tracking-[0.12em] text-stone-500 font-bold">Total</p>
                          <p className="text-[12px] font-bold text-textLight tabular-nums">{formatCurrency(v.totalFinal)}</p>
                        </div>
                        <div className="text-right min-w-[64px]">
                          <p className="text-[8px] uppercase tracking-[0.12em] text-stone-500 font-bold">Ganancia</p>
                          <p className={'text-[12px] font-bold tabular-nums ' + (v.ganancia >= 0 ? 'text-emerald-400' : 'text-red-400')}>
                            {v.ganancia >= 0 ? '+' : '−'}{formatCurrency(Math.abs(v.ganancia))}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {v.items.map((i, idx) => (
                        <span key={`${i.nombre}-${idx}`} className="text-[9px] px-1.5 py-0.5 rounded bg-white/[0.03] border border-line/50 text-stone-500">
                          {i.nombre} <b className="text-textMuted">x{i.cantidad}</b>
                          {i.esVentaSuelta && i.kilosVendidos ? <span className="text-primary/70"> ({i.kilosVendidos} kg)</span> : null}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Modal Cierre de Caja */}
      {showCashClose && cashClose && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="bg-surface w-full max-w-lg rounded-3xl border border-line shadow-card flex flex-col max-h-[90dvh] overflow-hidden animate-pop-in">
            <div className="p-5 border-b border-line/70 flex items-start justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <Lock size={18} />
                </div>
                <div>
                  <p className="text-[9px] uppercase tracking-[0.16em] text-stone-500 font-bold">Resumen del día</p>
                  <h3 className="text-base font-bold text-textLight">Cierre de caja</h3>
                  <p className="text-[10px] text-stone-500 mt-0.5 capitalize">
                    {new Date(cashClose.fecha).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}
                  </p>
                </div>
              </div>
              <button onClick={() => setShowCashClose(false)} className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-500 hover:text-textLight hover:bg-white/[0.06] transition-colors shrink-0">
                <X size={18} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto custom-scrollbar space-y-3 flex-1">
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-line/60 bg-white/[0.02] px-3 py-2.5">
                  <p className="text-[9px] uppercase tracking-[0.12em] text-stone-500 font-bold">Total ventas</p>
                  <p className="text-lg font-extrabold text-textLight tabular-nums mt-0.5">{cashClose.ventas.total}</p>
                </div>
                <div className="rounded-xl border border-primary/20 bg-primary/[0.06] px-3 py-2.5">
                  <p className="text-[9px] uppercase tracking-[0.12em] text-primary/70 font-bold">Facturación</p>
                  <p className="text-lg font-extrabold text-primary tabular-nums mt-0.5">{formatCurrency(cashClose.ventas.montoTotal)}</p>
                </div>
              </div>

              <div className="rounded-xl border border-line/60 bg-white/[0.02] p-3.5 space-y-2">
                <p className="text-[9px] uppercase tracking-[0.12em] text-stone-500 font-bold">Métodos de pago</p>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-textMuted">Efectivo</span>
                    <span className="text-[11px] font-semibold text-textLight tabular-nums">{formatCurrency(cashClose.ventas.efectivo)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-textMuted">Tarjeta</span>
                    <span className="text-[11px] font-semibold text-textLight tabular-nums">{formatCurrency(cashClose.ventas.tarjeta)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-textMuted">Tarjeta débito</span>
                    <span className="text-[11px] font-semibold text-textLight tabular-nums">{formatCurrency(cashClose.ventas.tarjeta_debito || 0)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-textMuted">Transferencia</span>
                    <span className="text-[11px] font-semibold text-textLight tabular-nums">{formatCurrency(cashClose.ventas.transferencia)}</span>
                  </div>
                  {(cashClose.impuestos || 0) > 0 && (
                    <div className="flex items-center justify-between border-t border-line/60 pt-1.5">
                      <span className="text-[11px] text-amber-400 font-semibold">Impuestos del día</span>
                      <span className="text-[11px] font-bold text-amber-400 tabular-nums">-{formatCurrency(cashClose.impuestos)}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between border-t border-line/60 pt-1.5">
                    <span className="text-[11px] text-emerald-400 font-bold">Efectivo en caja</span>
                    <span className="text-[11px] font-extrabold text-emerald-400 tabular-nums">{formatCurrency(cashClose.ventas.efectivoEnCaja)}</span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-line/60 bg-white/[0.02] p-3.5 space-y-2">
                <p className="text-[9px] uppercase tracking-[0.12em] text-stone-500 font-bold">Gastos del día</p>
                {cashClose.gastos.porCategoria.length > 0 ? (
                  <div className="space-y-1.5">
                    {cashClose.gastos.porCategoria.map((g) => (
                      <div key={g._id} className="flex items-center justify-between">
                        <span className="text-[11px] text-textMuted capitalize">{g._id} <span className="text-stone-600">({g.cantidad})</span></span>
                        <span className="text-[11px] font-semibold text-danger tabular-nums">{formatCurrency(g.total)}</span>
                      </div>
                    ))}
                    <div className="flex items-center justify-between border-t border-line/60 pt-1.5">
                      <span className="text-[11px] text-danger font-bold">Total gastos</span>
                      <span className="text-[11px] font-extrabold text-danger tabular-nums">{formatCurrency(cashClose.gastos.total)}</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-stone-500">Sin gastos registrados</p>
                )}
              </div>

              <div className={'rounded-xl p-4 border ' + (cashClose.balanceNeto >= 0 ? 'bg-emerald-500/[0.08] border-emerald-500/25' : 'bg-red-500/[0.08] border-red-500/25')}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[9px] uppercase tracking-[0.12em] text-stone-500 font-bold">Ganancia bruta</span>
                  <span className={'text-[11px] font-bold tabular-nums ' + (cashClose.gananciaBruta >= 0 ? 'text-emerald-400' : 'text-red-400')}>
                    {formatCurrency(cashClose.gananciaBruta)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[9px] uppercase tracking-[0.12em] text-stone-500 font-bold">− Gastos</span>
                  <span className="text-[11px] font-bold text-danger tabular-nums">{formatCurrency(cashClose.gastos.total)}</span>
                </div>
                <div className="flex items-center justify-between border-t border-line/60 mt-2.5 pt-2.5">
                  <span className="text-xs font-bold text-textLight">Balance neto del día</span>
                  <span className={'text-lg font-extrabold tabular-nums ' + (cashClose.balanceNeto >= 0 ? 'text-emerald-400' : 'text-red-400')}>
                    {formatCurrency(cashClose.balanceNeto)}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-line/70 shrink-0">
              <button
                onClick={() => setShowCashClose(false)}
                className="w-full py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.08] border border-line text-textLight font-semibold text-xs transition-colors"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
