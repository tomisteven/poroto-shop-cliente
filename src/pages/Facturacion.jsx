import React, { useState, useEffect, useCallback, useMemo } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';
import InvoiceModal from '../components/InvoiceModal';
import {
  Receipt, Plus, Search, X, RefreshCw, User, CheckCircle2,
  AlertTriangle, Building2, FileText, Loader2, Eye, Wifi
} from 'lucide-react';

const arsFormat = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });
const formatCurrency = (val) => arsFormat.format(Number(val) || 0);

const formatCuit = (cuit) => {
  const s = String(cuit || '').replace(/\D/g, '');
  if (s.length !== 11) return cuit || '';
  return `${s.slice(0, 2)}-${s.slice(2, 10)}-${s.slice(10)}`;
};

const formatFecha = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('es-AR');
};

const Facturacion = () => {
  const [config, setConfig] = useState(null);
  const [status, setStatus] = useState(null);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [invoices, setInvoices] = useState([]);
  const [loadingInvoices, setLoadingInvoices] = useState(true);
  const [customers, setCustomers] = useState([]);

  // Formulario
  const [importe, setImporte] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [modoCliente, setModoCliente] = useState('consumidor');
  const [clienteSel, setClienteSel] = useState(null);
  const [clienteSearch, setClienteSearch] = useState('');
  const [clienteNombre, setClienteNombre] = useState('');
  const [docTipo, setDocTipo] = useState('dni');
  const [docNro, setDocNro] = useState('');
  const [condicionId, setCondicionId] = useState(5);
  const [submitting, setSubmitting] = useState(false);

  // Modal factura
  const [viewInvoice, setViewInvoice] = useState(null);

  const fetchConfig = useCallback(async () => {
    try {
      const { data } = await api.get('/invoices/config');
      setConfig(data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'No se pudo cargar la configuración de ARCA');
    }
  }, []);

  const fetchInvoices = useCallback(async () => {
    setLoadingInvoices(true);
    try {
      const { data } = await api.get('/invoices');
      setInvoices(data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'No se pudieron cargar las facturas');
    } finally {
      setLoadingInvoices(false);
    }
  }, []);

  const fetchCustomers = useCallback(async () => {
    try {
      const { data } = await api.get('/customers?all=true');
      setCustomers(Array.isArray(data) ? data : []);
    } catch {
      setCustomers([]);
    }
  }, []);

  const fetchStatus = useCallback(async (silent = false) => {
    setLoadingStatus(true);
    try {
      const { data } = await api.get('/invoices/status');
      setStatus(data);
      if (!silent) {
        if (data.error) toast.error(data.error);
        else toast.success('Conexión con ARCA OK');
      }
    } catch (error) {
      const msg = error.response?.data?.message || 'No se pudo consultar el estado de ARCA';
      setStatus({ error: msg });
      if (!silent) toast.error(msg);
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    fetchConfig();
    fetchInvoices();
    fetchCustomers();
    fetchStatus(true);
  }, [fetchConfig, fetchInvoices, fetchCustomers, fetchStatus]);

  const condicionesCuit = useMemo(
    () => (config?.condicionesIva || []).filter((c) => [1, 4, 6, 7].includes(c.id)),
    [config]
  );

  const clientesFiltrados = useMemo(() => {
    const q = clienteSearch.trim().toLowerCase();
    const base = customers.filter((c) => c.activo !== false);
    if (!q) return base.slice(0, 8);
    return base
      .filter((c) =>
        c.nombre?.toLowerCase().includes(q) ||
        c.documentoNumero?.includes(q) ||
        c.telefono?.includes(q)
      )
      .slice(0, 12);
  }, [customers, clienteSearch]);

  const selectCliente = (c) => {
    setClienteSel(c);
    setClienteNombre(c.nombre || '');
    setClienteSearch('');
    const dt = String(c.documentoTipo || '').toLowerCase();
    if (dt === 'cuit') {
      setDocTipo('cuit');
      setDocNro(c.documentoNumero || '');
      setCondicionId([1, 4, 6, 7].includes(Number(c.condicionIvaReceptorId)) ? Number(c.condicionIvaReceptorId) : 1);
    } else {
      setDocTipo('dni');
      setDocNro(c.documentoNumero || '');
      setCondicionId(5);
    }
  };

  const clearCliente = () => {
    setClienteSel(null);
    setClienteNombre('');
    setClienteSearch('');
    setDocTipo('dni');
    setDocNro('');
    setCondicionId(5);
  };

  const resetForm = () => {
    setImporte('');
    setDescripcion('');
    setModoCliente('consumidor');
    clearCliente();
  };

  const handleEmitir = async (e) => {
    e.preventDefault();
    const total = Number(String(importe).replace(',', '.'));
    if (!Number.isFinite(total) || total <= 0) {
      return toast.error('Ingresá un importe válido mayor a 0');
    }

    let payload = {
      importe: total,
      descripcion: descripcion.trim(),
    };

    if (modoCliente === 'cliente') {
      if (!clienteNombre.trim()) return toast.error('Ingresá el nombre del cliente');
      if (docTipo === 'cuit') {
        const digits = docNro.replace(/\D/g, '');
        if (digits.length !== 11) return toast.error('Ingresá un CUIT válido de 11 dígitos');
        payload = {
          ...payload,
          clienteId: clienteSel?._id,
          clienteNombre: clienteNombre.trim(),
          docTipo: 'cuit',
          docNro: digits,
          condicionIvaReceptorId: condicionId,
        };
      } else {
        const digits = docNro.replace(/\D/g, '');
        if (digits.length < 6 || digits.length > 9) return toast.error('Ingresá un DNI válido (sin puntos)');
        payload = {
          ...payload,
          clienteId: clienteSel?._id,
          clienteNombre: clienteNombre.trim(),
          docTipo: 'dni',
          docNro: digits,
          condicionIvaReceptorId: 5,
        };
      }
    } else {
      payload = { ...payload, docTipo: 'consumidor_final' };
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/invoices', payload);
      toast.success(`Factura C ${data.invoice.numeroFormateado} emitida`);
      setViewInvoice(data.invoice);
      resetForm();
      fetchInvoices();
      fetchStatus(true);
    } catch (error) {
      toast.error(error.response?.data?.message || 'No se pudo emitir la factura');
    } finally {
      setSubmitting(false);
    }
  };

  const docClienteLabel = (inv) => {
    if (Number(inv.docTipo) === 99) return 'Consumidor Final';
    const label = Number(inv.docTipo) === 80 ? 'CUIT' : 'DNI';
    return `${label} ${inv.docNro}`;
  };

  const esHomologacion = config?.ambiente === 'homologacion';
  const ultimoNumero = status?.ultimoAutorizado;

  return (
    <div className="space-y-5 pb-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
            <Receipt size={19} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold text-textLight tracking-tight">Facturación</h1>
              {config && (
                <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-1 rounded-md border ${
                  esHomologacion
                    ? 'bg-amber-500/10 border-amber-500/25 text-amber-300'
                    : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                }`}>
                  {esHomologacion ? 'Homologación · sin validez fiscal' : 'Producción'}
                </span>
              )}
            </div>
            <p className="text-textMuted text-xs mt-0.5">Factura C · Monotributo · ARCA</p>
          </div>
        </div>

        <button
          onClick={() => fetchStatus(false)}
          disabled={loadingStatus}
          className="self-start md:self-auto inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-line/70 bg-white/[0.03] hover:bg-white/[0.06] text-[11px] font-semibold text-textMuted hover:text-textLight transition-colors disabled:opacity-50"
        >
          {loadingStatus ? <Loader2 size={13} className="animate-spin" /> : <Wifi size={13} className="text-emerald-400" />}
          Probar conexión ARCA
        </button>
      </div>

      {/* Estado ARCA */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-surface rounded-2xl border border-line/70 p-3.5">
          <p className="text-[9px] uppercase tracking-[0.14em] text-stone-500 font-bold">Punto de venta</p>
          <p className="text-lg font-extrabold text-textLight mt-1 tabular-nums">{config ? String(config.puntoVenta).padStart(5, '0') : '�'}</p>
        </div>
        <div className="bg-surface rounded-2xl border border-line/70 p-3.5">
          <p className="text-[9px] uppercase tracking-[0.14em] text-stone-500 font-bold">CUIT</p>
          <p className="text-sm font-bold text-textLight mt-1.5 tabular-nums">{config ? formatCuit(config.cuit) : '�'}</p>
        </div>
        <div className="bg-surface rounded-2xl border border-line/70 p-3.5">
          <p className="text-[9px] uppercase tracking-[0.14em] text-stone-500 font-bold">�altima Factura C</p>
          <p className="text-lg font-extrabold text-textLight mt-1 tabular-nums">{ultimoNumero !== null && ultimoNumero !== undefined ? `#${ultimoNumero}` : '�'}</p>
        </div>
        <div className="bg-surface rounded-2xl border border-line/70 p-3.5">
          <p className="text-[9px] uppercase tracking-[0.14em] text-stone-500 font-bold">Conexión ARCA</p>
          <p className={`text-[12px] font-bold mt-1.5 flex items-center gap-1.5 ${status?.auth ? 'text-emerald-400' : status?.error ? 'text-red-400' : 'text-stone-500'}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${status?.auth ? 'bg-emerald-400' : status?.error ? 'bg-red-400' : 'bg-stone-500'}`} />
            {status?.auth ? 'Autenticado' : status?.error ? 'Con error' : 'Sin verificar'}
          </p>
          {status?.error && <p className="text-[9px] text-red-400/80 mt-1 line-clamp-2">{status.error}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Formulario */}
        <form onSubmit={handleEmitir} className="lg:col-span-1 bg-surface rounded-2xl border border-line/70 shadow-card p-5 space-y-4">
          <div>
            <p className="text-[9px] uppercase tracking-[0.16em] text-stone-500 font-bold">Nueva factura</p>
            <h2 className="text-base font-bold text-textLight mt-0.5">Emitir Factura C</h2>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-[0.12em] text-stone-500 font-bold mb-1.5">Importe total</label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-500 font-bold">$</span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={importe}
                onChange={(e) => setImporte(e.target.value)}
                placeholder="0.00"
                className="w-full bg-background/70 border border-line rounded-xl pl-8 pr-3 py-3 text-lg font-extrabold text-textLight focus:ring-2 focus:ring-primary/20 focus:border-primary/60 focus:outline-none tabular-nums"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-[0.12em] text-stone-500 font-bold mb-1.5">Descripción (opcional)</label>
            <input
              type="text"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Ej: Venta de mercadería, alimento balanceado..."
              className="w-full bg-background/70 border border-line rounded-xl px-3 py-2.5 text-[12px] text-textLight focus:ring-2 focus:ring-primary/20 focus:border-primary/60 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-[0.12em] text-stone-500 font-bold mb-1.5">Cliente</label>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-white/[0.03] border border-line/60 p-1">
              <button
                type="button"
                onClick={() => setModoCliente('consumidor')}
                className={`py-2 rounded-lg text-[11px] font-bold transition-all ${modoCliente === 'consumidor' ? 'bg-primary text-white' : 'text-textMuted hover:text-textLight'}`}
              >
                Consumidor Final
              </button>
              <button
                type="button"
                onClick={() => setModoCliente('cliente')}
                className={`py-2 rounded-lg text-[11px] font-bold transition-all ${modoCliente === 'cliente' ? 'bg-primary text-white' : 'text-textMuted hover:text-textLight'}`}
              >
                Cliente con datos
              </button>
            </div>
          </div>

          {modoCliente === 'cliente' && (
            <div className="space-y-3 rounded-xl border border-line/60 bg-white/[0.02] p-3">
              {!clienteSel ? (
                <>
                  <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
                    <input
                      type="text"
                      value={clienteSearch}
                      onChange={(e) => setClienteSearch(e.target.value)}
                      placeholder="Buscar cliente guardado..."
                      className="w-full bg-background/70 border border-line rounded-lg pl-8 pr-3 py-2 text-[12px] text-textLight focus:outline-none focus:border-primary/60"
                    />
                  </div>
                  <div className="max-h-32 overflow-y-auto custom-scrollbar divide-y divide-line/50 rounded-lg border border-line/50">
                    {clientesFiltrados.length === 0 ? (
                      <p className="text-[11px] text-stone-500 px-3 py-2">Sin resultados. Completá los datos abajo.</p>
                    ) : (
                      clientesFiltrados.map((c) => (
                        <button
                          type="button"
                          key={c._id}
                          onClick={() => selectCliente(c)}
                          className="w-full text-left px-3 py-2 hover:bg-white/[0.04] transition-colors"
                        >
                          <p className="text-[12px] font-medium text-textLight truncate">{c.nombre}</p>
                          <p className="text-[10px] text-stone-500 truncate">
                            {c.documentoTipo ? `${String(c.documentoTipo).toUpperCase()} ${c.documentoNumero}` : (c.telefono || 'Sin documento')}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-between gap-2 bg-background/60 border border-line rounded-lg px-3 py-2">
                  <div className="min-w-0">
                    <p className="text-[12px] font-semibold text-textLight truncate">{clienteSel.nombre}</p>
                    <p className="text-[10px] text-stone-500">Cliente guardado</p>
                  </div>
                  <button type="button" onClick={clearCliente} className="text-stone-500 hover:text-danger shrink-0"><X size={14} /></button>
                </div>
              )}

              <div>
                <label className="block text-[10px] uppercase tracking-[0.12em] text-stone-500 font-bold mb-1">Nombre / Razón social</label>
                <input
                  type="text"
                  value={clienteNombre}
                  onChange={(e) => setClienteNombre(e.target.value)}
                  placeholder="Nombre del cliente"
                  className="w-full bg-background/70 border border-line rounded-lg px-3 py-2 text-[12px] text-textLight focus:outline-none focus:border-primary/60"
                />
              </div>

              <div className="grid grid-cols-[110px_1fr] gap-2">
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.12em] text-stone-500 font-bold mb-1">Documento</label>
                  <select
                    value={docTipo}
                    onChange={(e) => {
                      const v = e.target.value;
                      setDocTipo(v);
                      setCondicionId(v === 'cuit' ? 1 : 5);
                    }}
                    className="w-full bg-background/70 border border-line rounded-lg px-2 py-2 text-[12px] text-textLight focus:outline-none focus:border-primary/60"
                  >
                    <option value="dni">DNI</option>
                    <option value="cuit">CUIT</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.12em] text-stone-500 font-bold mb-1">Número</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={docNro}
                    onChange={(e) => setDocNro(e.target.value)}
                    placeholder={docTipo === 'cuit' ? '20XXXXXXXXX' : '12345678'}
                    className="w-full bg-background/70 border border-line rounded-lg px-3 py-2 text-[12px] text-textLight focus:outline-none focus:border-primary/60 tabular-nums"
                  />
                </div>
              </div>

              {docTipo === 'cuit' && (
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.12em] text-stone-500 font-bold mb-1">Condición frente al IVA del cliente</label>
                  <select
                    value={condicionId}
                    onChange={(e) => setCondicionId(Number(e.target.value))}
                    className="w-full bg-background/70 border border-line rounded-lg px-3 py-2 text-[12px] text-textLight focus:outline-none focus:border-primary/60"
                  >
                    {condicionesCuit.map((c) => (
                      <option key={c.id} value={c.id}>{c.label}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          <div className="text-[10px] text-stone-500 bg-white/[0.02] border border-line/60 rounded-xl px-3 py-2.5 leading-relaxed">
            Se emite <b className="text-textMuted">Factura C (código 011)</b>. Por ser monotributista, el importe total no discrimina IVA.
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-primary to-primaryDark hover:brightness-110 text-white text-xs font-bold uppercase tracking-wide flex items-center justify-center gap-2 transition-all disabled:opacity-50 shadow-[0_12px_26px_-16px_rgba(249,115,22,0.9)]"
          >
            {submitting ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
            {submitting ? 'Emitiendo en ARCA...' : 'Emitir Factura C'}
          </button>
        </form>

        {/* Info lateral */}
        <div className="lg:col-span-2 bg-surface rounded-2xl border border-line/70 shadow-card p-5 flex flex-col">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[9px] uppercase tracking-[0.16em] text-stone-500 font-bold">Historial</p>
              <h2 className="text-base font-bold text-textLight mt-0.5">Facturas emitidas</h2>
            </div>
            <button
              onClick={fetchInvoices}
              disabled={loadingInvoices}
              className="p-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-stone-500 hover:text-textLight transition-colors"
              title="Actualizar"
            >
              <RefreshCw size={14} className={loadingInvoices ? 'animate-spin' : ''} />
            </button>
          </div>

          <div className="mt-4 flex-1 overflow-auto custom-scrollbar">
            {loadingInvoices ? (
              <div className="flex justify-center py-12"><Loader2 size={22} className="animate-spin text-primary" /></div>
            ) : invoices.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-14 text-stone-500">
                <Receipt size={34} className="mb-2 opacity-40" />
                <p className="text-xs">Todavía no hay facturas emitidas{esHomologacion ? ' en homologación' : ''}.</p>
              </div>
            ) : (
              <table className="w-full text-left text-[12px] text-textLight">
                <thead className="text-[9px] text-stone-500 uppercase bg-white/[0.02] border-b border-line sticky top-0">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold tracking-[0.1em]">Fecha</th>
                    <th className="py-2.5 px-3 font-semibold tracking-[0.1em]">Comprobante</th>
                    <th className="py-2.5 px-3 font-semibold tracking-[0.1em]">Cliente</th>
                    <th className="py-2.5 px-3 font-semibold tracking-[0.1em] text-right">Total</th>
                    <th className="py-2.5 px-3 font-semibold tracking-[0.1em]">CAE</th>
                    <th className="py-2.5 px-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/50">
                  {invoices.map((inv) => (
                    <tr key={inv._id} className="hover:bg-white/[0.025] transition-colors">
                      <td className="py-2.5 px-3 text-textMuted whitespace-nowrap">{formatFecha(inv.fecha)}</td>
                      <td className="py-2.5 px-3 font-bold text-primary font-mono whitespace-nowrap">{inv.numeroFormateado}</td>
                      <td className="py-2.5 px-3">
                        <p className="font-medium text-textLight truncate max-w-[160px]">{inv.clienteNombre || 'Consumidor Final'}</p>
                        <p className="text-[10px] text-stone-500">{docClienteLabel(inv)}</p>
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold tabular-nums whitespace-nowrap">{formatCurrency(inv.importeTotal)}</td>
                      <td className="py-2.5 px-3 font-mono text-[10px] text-textMuted whitespace-nowrap">{inv.cae}</td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={() => setViewInvoice(inv)}
                          className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-stone-500 hover:text-primary hover:bg-primary/10 transition-colors"
                          title="Ver / Imprimir"
                        >
                          <Eye size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {viewInvoice && (
        <InvoiceModal invoice={viewInvoice} config={config} onClose={() => setViewInvoice(null)} />
      )}
    </div>
  );
};

export default Facturacion;
