import React, { useState, useEffect, useContext, useCallback } from 'react';
import api from '../api/axios';
import { AuthContext } from '../context/AuthContext';
import { useDebounce } from '../hooks/useDebounce';
import { History, Search, FileText, Ban, Printer, X, Download, User, UserPlus, Award, Pencil, Receipt, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import SalesEditor from '../components/SalesEditor';
import InvoiceModal from '../components/InvoiceModal';

const arsFormat = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });
const formatCurrency = (val) => arsFormat.format(val);

const CONDICIONES_IVA_CUIT = [
  { id: 1, label: 'IVA Responsable Inscripto' },
  { id: 4, label: 'IVA Sujeto Exento' },
  { id: 6, label: 'Responsable Monotributo' },
  { id: 7, label: 'Sujeto No Categorizado' },
];

// Ganancia por venta = total cobrado - costo de los ítems (precios históricos de la venta)
const calcularGanancia = (sale) => {
  const costoTotal = (sale.items || []).reduce((acc, it) => {
    const unidad = it.precioCompraHisto || 0;
    const costo = it.esVentaSuelta ? unidad : unidad * (it.cantidad || 0);
    return acc + costo;
  }, 0);
  return (sale.totalFinal || 0) - costoTotal;
};

const GananciaBadge = ({ sale }) => {
  const ganancia = calcularGanancia(sale);
  const positivo = ganancia >= 0;
  return (
    <span className={`font-bold ${positivo ? 'text-emerald-400' : 'text-danger'}`}>
      {positivo ? '' : '-'}{formatCurrency(Math.abs(ganancia))}
    </span>
  );
};

const SalesTableRow = React.memo(function SalesTableRow({ sale, isAdmin, onAssign, onPrint, onAnular, onEdit, onOpen, onFacturar, onViewInvoice }) {
  return (
    <tr className="hover:bg-stone-800/50 transition-colors cursor-pointer" onClick={(e) => { if (e.target.tagName !== 'BUTTON' && !e.target.closest('button')) onOpen(sale); }}>
      <td className="px-6 py-4 font-mono font-bold text-primary">
        {sale.numeroTicket}
        {sale.factura && <span className="block text-[9px] font-sans font-bold uppercase tracking-wider text-emerald-400 mt-0.5">Facturada</span>}
      </td>
      <td className="px-6 py-4">
        <div>{new Date(sale.fecha).toLocaleDateString()}</div>
        <div className="text-xs text-textMuted">{new Date(sale.fecha).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
      </td>
      <td className="px-6 py-4">{sale.empleado?.nombre || 'Desconocido'}</td>
      <td className="px-6 py-4">
        {sale.cliente ? (
          <div className="flex items-center gap-2">
            <User size={14} className="text-primary shrink-0" />
            <span className="truncate max-w-[160px]">{sale.cliente.nombre}</span>
            {sale.puntosGanados > 0 && (
              <span className="text-[10px] font-bold text-amber-400 whitespace-nowrap">+{sale.puntosGanados} pts</span>
            )}
          </div>
        ) : (
          <span className="text-textMuted">Sin asignar</span>
        )}
      </td>
      <td className="px-6 py-4 uppercase text-xs font-semibold">{sale.metodoPago}</td>
      <td className="px-6 py-4 text-right font-bold">{formatCurrency(sale.totalFinal)}</td>
      <td className="px-6 py-4 text-right whitespace-nowrap"><GananciaBadge sale={sale} /></td>
      <td className="px-6 py-4 text-center">
        <span className={`px-2 py-1 rounded text-xs font-bold ${sale.estado === 'completada' ? 'bg-emerald-500/20 text-emerald-500' : 'bg-danger/20 text-danger'}`}>
          {sale.estado.toUpperCase()}
        </span>
      </td>
      <td className="px-6 py-4">
        <div className="flex items-center justify-center gap-3">
          {sale.estado === 'completada' && (
            <button onClick={(e) => { e.stopPropagation(); onAssign(sale); }} className="text-primary hover:text-primary/80 transition-colors" title={sale.cliente ? 'Cambiar cliente' : 'Asignar cliente'}><UserPlus size={18} /></button>
          )}
          {isAdmin && sale.estado === 'completada' && (
            <button onClick={(e) => { e.stopPropagation(); onEdit(sale); }} className="text-primary hover:text-primary/80 transition-colors" title="Editar venta"><Pencil size={18} /></button>
          )}
          {isAdmin && sale.estado === 'completada' && (
            sale.factura ? (
              <button onClick={(e) => { e.stopPropagation(); onViewInvoice(sale); }} className="text-emerald-400 hover:text-emerald-300 transition-colors" title="Ver factura"><Receipt size={18} /></button>
            ) : (
              <button onClick={(e) => { e.stopPropagation(); onFacturar(sale); }} className="text-amber-400 hover:text-amber-300 transition-colors" title="Facturar venta"><Receipt size={18} /></button>
            )
          )}
          <button onClick={(e) => { e.stopPropagation(); onPrint(sale); }} className="text-stone-400 hover:text-white transition-colors"><Printer size={18} /></button>
          {(isAdmin && sale.estado === 'completada') && (
            <button onClick={(e) => { e.stopPropagation(); onAnular(sale._id); }} className="text-danger hover:text-red-400" title="Anular Venta"><Ban size={18} /></button>
          )}
        </div>
      </td>
    </tr>
  );
});

const SalesCardRow = React.memo(function SalesCardRow({ sale, isAdmin, onAssign, onPrint, onAnular, onEdit, onOpen, onFacturar, onViewInvoice }) {
  return (
    <div className="p-4 hover:bg-stone-800/30 transition-colors cursor-pointer" onClick={(e) => { if (e.target.tagName !== 'BUTTON' && !e.target.closest('button')) onOpen(sale); }}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono font-bold text-primary">{sale.numeroTicket}</p>
          <p className="text-xs text-textMuted mt-0.5">
            {new Date(sale.fecha).toLocaleDateString()} · {new Date(sale.fecha).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
          </p>
        </div>
        <span className={`px-2 py-1 rounded text-[10px] font-bold shrink-0 ${sale.estado === 'completada' ? 'bg-emerald-500/20 text-emerald-500' : 'bg-danger/20 text-danger'}`}>
          {sale.estado.toUpperCase()}
        </span>
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-textMuted">Empleado: <span className="text-textLight font-medium">{sale.empleado?.nombre || 'Desconocido'}</span></p>
          <p className="text-xs text-textMuted mt-0.5 truncate">
            {sale.cliente ? (
              <span className="flex items-center gap-1 text-textLight font-medium">
                <User size={12} className="text-primary shrink-0" /> {sale.cliente.nombre}
                {sale.puntosGanados > 0 && <span className="text-[10px] font-bold text-amber-400">+{sale.puntosGanados} pts</span>}
              </span>
            ) : 'Cliente: sin asignar'}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-[10px] uppercase font-bold text-textMuted">{sale.metodoPago}</p>
          <p className="text-base font-extrabold text-textLight">{formatCurrency(sale.totalFinal)}</p>
          <p className="text-[11px] text-textMuted">Ganancia: <GananciaBadge sale={sale} /></p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {sale.estado === 'completada' && (
          <button onClick={(e) => { e.stopPropagation(); onAssign(sale); }} className="flex-1 py-2 rounded-lg bg-stone-800 text-primary hover:bg-stone-700 transition-colors flex items-center justify-center gap-1.5 text-xs font-semibold" title={sale.cliente ? 'Cambiar cliente' : 'Asignar cliente'}>
            <UserPlus size={14} /> Cliente
          </button>
        )}
        {isAdmin && sale.estado === 'completada' && (
          <button onClick={(e) => { e.stopPropagation(); onEdit(sale); }} className="flex-1 py-2 rounded-lg bg-stone-800 text-primary hover:bg-stone-700 transition-colors flex items-center justify-center gap-1.5 text-xs font-semibold">
            <Pencil size={14} /> Editar
          </button>
        )}
        {isAdmin && sale.estado === 'completada' && (
          sale.factura ? (
            <button onClick={(e) => { e.stopPropagation(); onViewInvoice(sale); }} className="flex-1 py-2 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 transition-colors flex items-center justify-center gap-1.5 text-xs font-semibold">
              <Receipt size={14} /> Ver factura
            </button>
          ) : (
            <button onClick={(e) => { e.stopPropagation(); onFacturar(sale); }} className="flex-1 py-2 rounded-lg bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 transition-colors flex items-center justify-center gap-1.5 text-xs font-semibold">
              <Receipt size={14} /> Facturar
            </button>
          )
        )}
        <button onClick={(e) => { e.stopPropagation(); onPrint(sale); }} className="flex-1 py-2 rounded-lg bg-stone-800 text-stone-300 hover:bg-stone-700 transition-colors flex items-center justify-center gap-1.5 text-xs font-semibold">
          <Printer size={14} /> Imprimir
        </button>
        {(isAdmin && sale.estado === 'completada') && (
          <button onClick={(e) => { e.stopPropagation(); onAnular(sale._id); }} className="py-2 px-4 rounded-lg bg-danger/10 text-danger hover:bg-danger/20 transition-colors flex items-center justify-center gap-1.5 text-xs font-semibold">
            <Ban size={14} /> Anular
          </button>
        )}
      </div>
    </div>
  );
});

const Sales = () => {
  const { user } = useContext(AuthContext);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const debouncedStartDate = useDebounce(startDate, 400);
  const debouncedEndDate = useDebounce(endDate, 400);

  // Modal
  const [selectedSale, setSelectedSale] = useState(null);

  // Editar venta
  const [editSale, setEditSale] = useState(null);

  // Asignar cliente a venta
  const [customerModal, setCustomerModal] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const debouncedCustomerSearch = useDebounce(customerSearch, 300);
  const [customersLoading, setCustomersLoading] = useState(false);
  const [arcaConfig, setArcaConfig] = useState(null);
  const [facturarSale, setFacturarSale] = useState(null);
  const [facturaDocTipo, setFacturaDocTipo] = useState('consumidor_final');
  const [facturaDocNro, setFacturaDocNro] = useState('');
  const [facturaNombre, setFacturaNombre] = useState('');
  const [facturaCondicionId, setFacturaCondicionId] = useState(1);
  const [emitiendoFactura, setEmitiendoFactura] = useState(false);
  const [invoiceModal, setInvoiceModal] = useState(null);

  useEffect(() => {
    if (!customerModal) return;
    setCustomersLoading(true);
    api.get('/customers?all=true')
      .then(({ data }) => {
        const q = debouncedCustomerSearch.toLowerCase();
        setCustomers(q ? data.filter(c => c.nombre?.toLowerCase().includes(q) || c.telefono?.includes(q)) : data);
      })
      .catch(() => {})
      .finally(() => setCustomersLoading(false));
  }, [customerModal, debouncedCustomerSearch]);

  useEffect(() => {
    if (user?.rol !== 'admin') return;
    api.get('/invoices/config')
      .then(({ data }) => setArcaConfig(data))
      .catch(() => {});
  }, [user?.rol]);


  const fetchSales = useCallback(async () => {
    setLoading(true);
    try {
      let url = '/sales?';
      if (debouncedStartDate) url += `startDate=${debouncedStartDate}&`;
      if (debouncedEndDate) url += `endDate=${debouncedEndDate}`;
      
      const res = await api.get(url);
      setSales(res.data);
    } catch {
      toast.error('Error al obtener ventas');
    } finally {
      setLoading(false);
    }
  }, [debouncedStartDate, debouncedEndDate]);

  useEffect(() => {
    fetchSales();
  }, [fetchSales]);

  const handlePrint = useCallback((sale) => {
    setSelectedSale(sale);
    setTimeout(() => {
      window.print();
    }, 100);
  }, []);

  const handleAnular = useCallback(async (id) => {
    if (window.confirm('¿Está seguro de anular esta venta? Esto repondrá el stock original.')) {
      try {
        await api.patch(`/sales/${id}/anular`);
        toast.success('Venta anulada correctamente');
        fetchSales();
        if (selectedSale && selectedSale._id === id) {
          setSelectedSale(null);
        }
      } catch (error) {
        toast.error(error.response?.data?.message || 'Error al anular venta');
      }
    }
  }, [fetchSales, selectedSale]);

  const handleAssignCustomer = useCallback(async (saleId, clienteId) => {
    try {
      const { data } = await api.patch(`/sales/${saleId}/cliente`, { cliente: clienteId });
      setSales(prev => prev.map(s => s._id === saleId ? data : s));
      toast.success(clienteId ? 'Cliente asignado — puntos actualizados' : 'Cliente quitado de la venta');
      setCustomerModal(null);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al asignar cliente');
    }
  }, []);

  const openFacturar = useCallback((sale) => {
    const c = sale.cliente || {};
    const dt = String(c.documentoTipo || '').toLowerCase();
    const dn = String(c.documentoNumero || '').replace(/\D/g, '');
    if (dt === 'cuit' && dn.length === 11) {
      setFacturaDocTipo('cuit');
      setFacturaDocNro(dn);
      setFacturaNombre(c.nombre || '');
      const cond = Number(c.condicionIvaReceptorId);
      setFacturaCondicionId([1, 4, 6, 7].includes(cond) ? cond : 1);
    } else if (dt === 'dni' && dn.length >= 6) {
      setFacturaDocTipo('dni');
      setFacturaDocNro(dn);
      setFacturaNombre(c.nombre || '');
      setFacturaCondicionId(5);
    } else {
      setFacturaDocTipo('consumidor_final');
      setFacturaDocNro('');
      setFacturaNombre(c.nombre || '');
      setFacturaCondicionId(1);
    }
    setFacturarSale(sale);
  }, []);

  const handleEmitirFacturaVenta = async () => {
    if (!facturarSale || emitiendoFactura) return;
    let payload;
    if (facturaDocTipo === 'dni') {
      const digits = facturaDocNro.replace(/\D/g, '');
      if (digits.length < 6 || digits.length > 9) return toast.error('Ingresá un DNI válido (sin puntos)');
      if (!facturaNombre.trim()) return toast.error('Ingresá el nombre del cliente');
      payload = { docTipo: 'dni', docNro: digits, clienteNombre: facturaNombre.trim(), condicionIvaReceptorId: 5 };
    } else if (facturaDocTipo === 'cuit') {
      const digits = facturaDocNro.replace(/\D/g, '');
      if (digits.length !== 11) return toast.error('Ingresá un CUIT válido de 11 dígitos');
      if (!facturaNombre.trim()) return toast.error('Ingresá la razón social del cliente');
      payload = { docTipo: 'cuit', docNro: digits, clienteNombre: facturaNombre.trim(), condicionIvaReceptorId: facturaCondicionId };
    } else {
      payload = { docTipo: 'consumidor_final' };
    }
    setEmitiendoFactura(true);
    try {
      const { data } = await api.post(`/sales/${facturarSale._id}/facturar`, payload);
      toast.success(`Factura C ${data.invoice.numeroFormateado} emitida`);
      setFacturarSale(null);
      setInvoiceModal(data.invoice);
      fetchSales();
    } catch (error) {
      toast.error(error.response?.data?.message || 'No se pudo emitir la factura');
    } finally {
      setEmitiendoFactura(false);
    }
  };

  const handleViewInvoice = useCallback(async (sale) => {
    try {
      const facturaId = typeof sale.factura === 'string' ? sale.factura : sale.factura?._id;
      if (!facturaId) return;
      const { data } = await api.get(`/invoices/${facturaId}`);
      setInvoiceModal(data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'No se pudo cargar la factura');
    }
  }, []);

  const isAdmin = user?.rol === 'admin';

  const exportToCSV = () => {
     if (!sales || sales.length === 0) return toast.error('No hay ventas para exportar');
     
     let csvContent = "data:text/csv;charset=utf-8,";
     csvContent += "Ticket,Fecha,Hora,Empleado,Metodo Pago,Subtotal,Descuento (%),Total,Estado\n";
     
     sales.forEach(s => {
        const ticket = s.numeroTicket || '';
        const fecha = new Date(s.fecha).toLocaleDateString('es-AR');
        const hora = new Date(s.fecha).toLocaleTimeString('es-AR', {hour: '2-digit', minute:'2-digit'});
        const empleado = `"${(s.empleado?.nombre || 'Desconocido').replace(/"/g, '""')}"`;
        const metodo = s.metodoPago || '';
        const subtotal = s.subtotal || 0;
        const descuento = s.descuento || 0;
        const total = s.totalFinal || 0;
        const estado = s.estado || '';

        csvContent += `${ticket},${fecha},${hora},${empleado},${metodo},${subtotal},${descuento},${total},${estado}\n`;
     });

     const encodedUri = encodeURI(csvContent);
     const link = document.createElement("a");
     link.setAttribute("href", encodedUri);
     link.setAttribute("download", `historial_ventas.csv`);
     document.body.appendChild(link);
     link.click();
     document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 h-full flex flex-col">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shrink-0">
        <div>
          <h2 className="text-3xl font-bold text-textLight">Historial de Ventas</h2>
          <p className="text-textMuted text-sm mt-1">Consulta y anulación de tickets emitidos</p>
        </div>
        <div className="flex flex-wrap gap-3 bg-surface p-2 rounded-xl border border-stone-800 items-center">
           <input 
             type="date" 
             value={startDate}
             onChange={e => setStartDate(e.target.value)}
             className="flex-1 min-w-[140px] md:flex-none bg-background border border-stone-700 rounded-lg px-3 py-2 text-sm text-textLight focus:outline-none focus:border-primary"
           />
           <span className="text-textMuted flex items-center">-</span>
           <input 
             type="date" 
             value={endDate}
             onChange={e => setEndDate(e.target.value)}
             className="flex-1 min-w-[140px] md:flex-none bg-background border border-stone-700 rounded-lg px-3 py-2 text-sm text-textLight focus:outline-none focus:border-primary"
           />
           <button 
             onClick={exportToCSV}
             className="bg-stone-800 hover:bg-stone-700 text-textLight px-3 py-2 rounded-lg transition-colors flex items-center border border-stone-700 shadow-sm ml-auto md:ml-2"
             title="Exportar a Excel/CSV"
           >
             <Download size={18} className="md:mr-2 text-emerald-400" />
             <span className="hidden md:inline">Exportar</span>
           </button>
        </div>
      </div>

      <div className="flex-1 bg-surface border border-stone-800 rounded-xl overflow-hidden flex flex-col">
        <div className="hidden md:block overflow-x-auto flex-1 custom-scrollbar">
          <table className="w-full text-left text-sm text-textLight">
            <thead className="text-xs text-textMuted uppercase bg-stone-900 border-b border-stone-800 sticky top-0">
              <tr>
                <th className="px-6 py-4">Ticket</th>
                <th className="px-6 py-4">Fecha y Hora</th>
                <th className="px-6 py-4">Empleado</th>
                <th className="px-6 py-4">Cliente</th>
                <th className="px-6 py-4">Método Pago</th>
                <th className="px-6 py-4 text-right">Total</th>
                <th className="px-6 py-4 text-right">Ganancia</th>
                <th className="px-6 py-4 text-center">Estado</th>
                <th className="px-6 py-4 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-800">
              {loading ? (
                <tr><td colSpan="9" className="text-center py-10"><div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div></td></tr>
              ) : sales.length === 0 ? (
                <tr><td colSpan="9" className="text-center py-10 text-textMuted">No se encontraron ventas en este período.</td></tr>
              ) : (
                sales.map((sale) => (
                  <SalesTableRow
                    key={sale._id}
                    sale={sale}
                    isAdmin={isAdmin}
                    onAssign={setCustomerModal}
                    onEdit={setEditSale}
                    onPrint={handlePrint}
                    onFacturar={openFacturar}
                    onViewInvoice={handleViewInvoice}
                    onAnular={handleAnular}
                    onOpen={setSelectedSale}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile - Tarjetas de Venta */}
        <div className="md:hidden flex-1 overflow-y-auto custom-scrollbar divide-y divide-stone-800">
          {loading ? (
            <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div></div>
          ) : sales.length === 0 ? (
            <div className="px-4 py-12 text-center text-textMuted">No se encontraron ventas en este período.</div>
          ) : (
            sales.map((sale) => (
              <SalesCardRow
                key={sale._id}
                sale={sale}
                isAdmin={isAdmin}
                onAssign={setCustomerModal}
                onEdit={setEditSale}
                onPrint={handlePrint}
                onFacturar={openFacturar}
                onViewInvoice={handleViewInvoice}
                onAnular={handleAnular}
                onOpen={setSelectedSale}
              />
            ))
          )}
        </div>
      </div>

      {/* Modal Asignar Cliente a Venta */}
      {customerModal && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4 bg-black/60 backdrop-blur-sm" onClick={() => setCustomerModal(null)}>
          <div className="bg-surface rounded-t-2xl md:rounded-2xl border border-stone-800 w-full max-w-md max-h-[85vh] flex flex-col overflow-hidden shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="p-5 border-b border-stone-800 flex items-center justify-between shrink-0">
              <h3 className="text-lg font-bold text-textLight flex items-center gap-2">
                <User size={18} className="text-primary" /> Cliente — {customerModal.numeroTicket}
              </h3>
              <button onClick={() => setCustomerModal(null)} className="text-textMuted hover:text-textLight"><X size={20} /></button>
            </div>
            <div className="p-5 space-y-4 overflow-y-auto custom-scrollbar">
              {customerModal.cliente && (
                <div className="flex items-center justify-between bg-stone-800/50 border border-stone-700 rounded-lg px-3 py-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <User size={16} className="text-primary shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-textLight truncate">{customerModal.cliente.nombre}</p>
                      <p className="text-[11px] text-textMuted">+{customerModal.puntosGanados} puntos ganados</p>
                    </div>
                  </div>
                  <button onClick={() => handleAssignCustomer(customerModal._id, null)} className="text-xs text-danger hover:text-red-400 font-medium shrink-0">Quitar</button>
                </div>
              )}
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-textMuted" />
                <input type="text" placeholder="Buscar cliente..." value={customerSearch} onChange={e => setCustomerSearch(e.target.value)} className="w-full bg-background border border-stone-700 rounded-lg pl-9 pr-3 py-2 text-sm text-textLight focus:outline-none focus:border-primary" />
              </div>
              <div className="max-h-52 overflow-y-auto space-y-1.5 custom-scrollbar">
                {customersLoading && <p className="text-sm text-textMuted text-center py-4">Cargando...</p>}
                {!customersLoading && customers.length === 0 && <p className="text-sm text-textMuted text-center py-4">No hay clientes</p>}
                {customers.map(c => (
                  <button
                    key={c._id}
                    onClick={() => handleAssignCustomer(customerModal._id, c._id)}
                    className="w-full flex items-center justify-between gap-2 p-2.5 rounded-lg hover:bg-stone-800/50 transition-colors text-left"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-textLight truncate">{c.nombre}</p>
                      <p className="text-xs text-textMuted">{c.telefono || 'Sin teléfono'}</p>
                    </div>
                    {c.esAfiliado ? (
                      <span className="text-[11px] text-amber-400 flex items-center gap-1 shrink-0"><Award size={12} /> {c.puntos ?? 0} pts</span>
                    ) : (
                      <span className="text-[11px] text-textMuted shrink-0">No afiliado</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Ticket Details & Print */}
      {selectedSale && (
         <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/80 backdrop-blur-sm p-0 md:p-4 print:bg-white print:p-0 print:block">
            <div className="bg-white text-black w-full max-w-sm rounded-t-2xl md:rounded-xl overflow-hidden shadow-2xl flex flex-col max-h-[92dvh] md:max-h-none print:shadow-none print:w-[80mm] print:m-0 print:border-none">
               <button onClick={() => setSelectedSale(null)} className="absolute top-4 right-4 text-white hover:text-gray-300 no-print">
                  <X size={32} />
               </button>
               
               <div className="p-6 bg-white overflow-y-auto flex-1 print:p-0 print:w-[80mm] print:text-[12px] font-mono print:overflow-visible">
                  <div className="text-center mb-4">
                     {selectedSale.estado === 'anulada' && <div className="text-red-600 font-bold border-2 border-red-600 inline-block px-4 py-1 rounded-lg mb-4 text-lg transform -rotate-12">ANULADA</div>}
                     <h2 className="text-xl font-bold uppercase">POROTO PETSHOP</h2>
                     <p className="text-xs mt-2 font-bold bg-gray-200 inline-block px-2 py-1 rounded print:bg-transparent print:border-y print:border-black print:block print:w-full">TICKET NO: {selectedSale.numeroTicket}</p>
                  </div>
                  
                  <div className="border-t border-b border-gray-300 border-dashed py-2 mb-3 text-xs flex justify-between">
                     <span>{new Date(selectedSale.fecha).toLocaleDateString('es-AR')}</span>
                     <span>{new Date(selectedSale.fecha).toLocaleTimeString('es-AR', {hour: '2-digit', minute:'2-digit'})}</span>
                  </div>

                  {selectedSale.cliente && (
                     <div className="border-b border-gray-300 border-dashed py-2 mb-3 text-xs space-y-1">
                        <p>Cliente: <span className="font-bold">{selectedSale.cliente.nombre}</span></p>
                        {selectedSale.puntosGanados > 0 && <p>Puntos ganados: <span className="font-bold">+{selectedSale.puntosGanados}</span></p>}
                     </div>
                  )}

                  <table className="w-full text-xs text-left mb-3">
                     <thead>
                        <tr className="border-b border-gray-200">
                           <th className="pb-1 w-8">Cant</th>
                           <th className="pb-1">Desc</th>
                           <th className="pb-1 text-right">SubT</th>
                        </tr>
                     </thead>
                     <tbody>
                        {selectedSale.items.map((item, idx) => (
                           <tr key={idx} className="border-b border-gray-100 last:border-0 align-top">
                              <td className="py-1 font-bold">{item.cantidad}x</td>
                              <td className="py-1 pr-1">{item.nombre || item.producto.nombre}
                                    {item.esVentaSuelta && item.kilosVendidos > 0 && (
                                       <span className="text-gray-500"> · {formatCurrency(item.subtotal / item.kilosVendidos)}/kg</span>
                                    )}
                                 </td>
                              <td className="py-1 text-right whitespace-nowrap">{formatCurrency(item.subtotal)}</td>
                           </tr>
                        ))}
                     </tbody>
                  </table>

                  <div className="border-t border-gray-300 border-dashed pt-2 text-sm text-right space-y-1">
                     <p>Subtotal: {formatCurrency(selectedSale.subtotal)}</p>
                     {selectedSale.descuento > 0 && <p>Desc {selectedSale.descuento}%: -{formatCurrency(selectedSale.subtotal * selectedSale.descuento / 100)}</p>}
                     <p className="text-lg font-bold mt-2">TOTAL: {formatCurrency(selectedSale.totalFinal)}</p>
                  </div>

                  <div className="mt-4 text-xs space-y-1 text-right border-t border-gray-100 pt-2">
                     <p>Pago: <span className="uppercase font-bold">{selectedSale.metodoPago}</span></p>
                     {selectedSale.metodoPago === 'efectivo' && <p>Recibido: {formatCurrency(selectedSale.montoPagado)}</p>}
                     {selectedSale.metodoPago === 'efectivo' && <p>Vuelto: {formatCurrency(selectedSale.vuelto)}</p>}
                  </div>

                  <div className="mt-6 text-center text-xs">
                     <p>Cajero: {selectedSale.empleado?.nombre}</p>
                     <p className="mt-2 text-[10px] text-gray-500">Documento no válido como factura</p>
                  </div>
               </div>
               
<div className="p-4 bg-stone-100 no-print mt-auto shrink-0">
                   <button onClick={() => window.print()} className="w-full bg-stone-800 text-white font-bold py-3 rounded-lg flex justify-center items-center hover:bg-black transition-colors">
                      <Printer size={18} className="mr-2" /> RE-IMPRIMIR TICKET
                   </button>
                </div>
             </div>
</div>
        )}

      {/* Modal Facturar Venta */}
      {facturarSale && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/70 backdrop-blur-sm p-0 md:p-4" onClick={() => { if (!emitiendoFactura) setFacturarSale(null); }}>
          <div className="bg-surface w-full md:max-w-md rounded-t-2xl md:rounded-2xl border border-line shadow-card flex flex-col max-h-[92dvh]" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 md:p-5 border-b border-line/70 flex items-center justify-between shrink-0">
              <h3 className="text-lg font-bold text-textLight flex items-center gap-2">
                <Receipt size={18} className="text-primary" /> Facturar venta {facturarSale.numeroTicket}
              </h3>
              <button onClick={() => { if (!emitiendoFactura) setFacturarSale(null); }} className="text-textMuted hover:text-textLight"><X size={20} /></button>
            </div>

            <div className="p-4 md:p-5 space-y-3 overflow-y-auto custom-scrollbar flex-1 min-h-0">
              <div className="flex justify-between items-center bg-gradient-to-br from-primary/12 via-primary/[0.04] to-transparent rounded-xl border border-primary/20 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-[9px] uppercase tracking-[0.14em] text-primary/80 font-bold">Venta {facturarSale.numeroTicket}</p>
                  <p className="text-[11px] text-textMuted mt-0.5 truncate">
                    {new Date(facturarSale.fecha).toLocaleDateString('es-AR')} · {facturarSale.metodoPago}
                    {facturarSale.cliente?.nombre ? ` · ${facturarSale.cliente.nombre}` : ''}
                  </p>
                </div>
                <span className="text-xl font-extrabold text-primary tabular-nums shrink-0">{formatCurrency(facturarSale.totalFinal)}</span>
              </div>

              <div>
                <label className="text-xs font-bold text-textMuted uppercase block mb-1.5">Receptor de la factura</label>
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-white/[0.03] border border-line/60 p-1">
                  {[
                    { id: 'consumidor_final', label: 'Consum. Final' },
                    { id: 'dni', label: 'DNI' },
                    { id: 'cuit', label: 'CUIT' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFacturaDocTipo(opt.id)}
                      className={`py-1.5 rounded-md text-[11px] font-bold transition-all ${facturaDocTipo === opt.id ? 'bg-primary text-white' : 'text-textMuted hover:text-textLight'}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {facturaDocTipo !== 'consumidor_final' && (
                <div className="space-y-2.5 rounded-xl border border-line/60 bg-white/[0.02] p-3">
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.12em] text-stone-500 font-bold mb-1">
                      {facturaDocTipo === 'cuit' ? 'Razón social / Nombre' : 'Nombre del cliente'}
                    </label>
                    <input
                      type="text"
                      value={facturaNombre}
                      onChange={(e) => setFacturaNombre(e.target.value)}
                      placeholder="Nombre del cliente"
                      className="w-full bg-background border border-line rounded-lg px-3 py-2 text-[12px] text-textLight focus:outline-none focus:border-primary/60"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.12em] text-stone-500 font-bold mb-1">
                      {facturaDocTipo === 'cuit' ? 'CUIT' : 'DNI'}
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={facturaDocNro}
                      onChange={(e) => setFacturaDocNro(e.target.value)}
                      placeholder={facturaDocTipo === 'cuit' ? '20XXXXXXXXX' : '12345678'}
                      className="w-full bg-background border border-line rounded-lg px-3 py-2 text-[12px] text-textLight focus:outline-none focus:border-primary/60 tabular-nums"
                    />
                  </div>
                  {facturaDocTipo === 'cuit' && (
                    <div>
                      <label className="block text-[10px] uppercase tracking-[0.12em] text-stone-500 font-bold mb-1">Condición frente al IVA</label>
                      <select
                        value={facturaCondicionId}
                        onChange={(e) => setFacturaCondicionId(Number(e.target.value))}
                        className="w-full bg-background border border-line rounded-lg px-3 py-2 text-[12px] text-textLight focus:outline-none focus:border-primary/60"
                      >
                        {(arcaConfig?.condicionesIva || CONDICIONES_IVA_CUIT)
                          .filter((c) => [1, 4, 6, 7].includes(c.id))
                          .map((c) => (
                            <option key={c.id} value={c.id}>{c.label}</option>
                          ))}
                      </select>
                    </div>
                  )}
                </div>
              )}

              <p className="text-[10px] text-stone-500 bg-white/[0.02] border border-line/60 rounded-xl px-3 py-2.5 leading-relaxed">
                Se emite <b className="text-textMuted">Factura C</b> por {formatCurrency(facturarSale.totalFinal)} con fecha de hoy. Queda vinculada a la venta {facturarSale.numeroTicket}.
              </p>
            </div>

            <div className="p-4 md:p-5 border-t border-line/70 flex gap-2 shrink-0">
              <button
                onClick={() => setFacturarSale(null)}
                disabled={emitiendoFactura}
                className="flex-1 py-3 rounded-xl border border-line text-textMuted hover:text-textLight transition-colors text-sm font-medium disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleEmitirFacturaVenta}
                disabled={emitiendoFactura}
                className="flex-[2] bg-gradient-to-r from-primary to-primaryDark hover:brightness-110 disabled:opacity-50 text-white font-bold py-3 rounded-xl flex justify-center items-center gap-2 text-xs uppercase tracking-wide transition-all shadow-[0_14px_30px_-18px_rgba(249,115,22,0.9)]"
              >
                {emitiendoFactura && <Loader2 size={15} className="animate-spin" />}
                {emitiendoFactura ? 'Emitiendo en ARCA...' : 'Emitir Factura C'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Comprobante emitido */}
      {invoiceModal && (
        <InvoiceModal invoice={invoiceModal} config={arcaConfig} onClose={() => setInvoiceModal(null)} />
      )}

      {/* Modal Editar Venta */}
      {editSale && (
        <SalesEditor sale={editSale} onClose={() => setEditSale(null)} onSaved={() => { setEditSale(null); fetchSales(); }} />
      )}
    </div>
  );
};

export default Sales;
