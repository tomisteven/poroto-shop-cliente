import React, { useState, useEffect, useContext, useMemo, useCallback } from 'react';
import api from '../api/axios';
import { useDebounce } from '../hooks/useDebounce';
import { CartContext } from '../context/CartContext';
import { AuthContext } from '../context/AuthContext';
import {
   Search, Plus, Minus, Trash2, Tag, ShoppingCart, XCircle, FileText, Sparkles, User, UserPlus, Award, X, Pencil, PackagePlus, Package, Scale, Banknote, Check, Receipt, Loader2, AlertTriangle
} from 'lucide-react';
import toast from 'react-hot-toast';
import { calcularDeduccionesPago, getPaymentMethodLabel } from '../utils/paymentFees';
import { DEMO_MASK } from '../utils/demoMode';
import InvoiceModal from '../components/InvoiceModal';

const CONDICIONES_IVA_CUIT = [
   { id: 1, label: 'IVA Responsable Inscripto' },
   { id: 4, label: 'IVA Sujeto Exento' },
   { id: 6, label: 'Responsable Monotributo' },
   { id: 7, label: 'Sujeto No Categorizado' },
];

const arsFormat = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });
const formatCurrency = (val) => arsFormat.format(val);

const formatStockNumber = (val) => {
   const n = Number(val) || 0;
   return Number.isInteger(n) ? String(n) : n.toFixed(2);
};

const pad2 = (n) => String(n).padStart(2, '0');
const toLocalDateTimeInput = (d) => {
   if (!d || isNaN(d.getTime())) return '';
   return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};
const fechaLocalHoy = () => toLocalDateTimeInput(new Date()).slice(0, 10);

const ProductCard = React.memo(function ProductCard({ p, qty, onOpenCustom, onAdd, onQuickAdd }) {
   const sinStock = (Number(p.stock) || 0) <= 0 && !((Number(p.gramosBolsaAbierta) || 0) > 0);
   const categoria = p.categoria?.nombre || 'Sin categoría';
   const esFraccionable = Boolean(p.esBolsaAlimento) && (Number(p.kilosPorBolsa) || 0) > 0;

   const costoEnmascarado = p.precioCompra === DEMO_MASK;
   let gananciaKilo = 0;
   if (esFraccionable && !costoEnmascarado) {
      const kilos = Number(p.kilosPorBolsa) || 0;
      const costoKilo = (Number(p.precioCompra) || 0) / kilos;
      const precioKilo = (Number(p.precioKilo) || 0) > 0
         ? Number(p.precioKilo)
         : ((Number(p.precioVenta) || 0) / kilos) * (1 + ((p.margenSuelto ?? 42) / 100));
      gananciaKilo = precioKilo - costoKilo;
   }

   const stockLabel = sinStock
      ? 'Sin stock'
      : `${formatStockNumber(p.stock)} ${p.unidadMedida === 'unidad' ? 'u.' : (p.unidadMedida || 'u.')}`;

   const abrir = () => {
      if (p.esGenerico) return onOpenCustom(p, 'generic');
      if (p.esBolsaAlimento) return onOpenCustom(p, 'food');
      onAdd(p);
   };

   return (
      <div
         onClick={abrir}
         className="group relative bg-surface rounded-2xl border border-line/80 flex flex-col cursor-pointer overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-[0_20px_40px_-24px_rgba(0,0,0,0.95)]"
      >
         <div className="p-3.5 flex flex-col flex-1">
            <div className="flex items-center justify-between gap-2">
               <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-stone-500 truncate">{categoria}</span>
               <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md shrink-0 ${sinStock ? 'bg-red-500/15 text-red-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                  {stockLabel}
               </span>
            </div>

            <h4 className="font-semibold text-textLight text-sm leading-snug line-clamp-2 mt-2">{p.nombre}</h4>

            <div className="flex flex-wrap items-center gap-1.5 mt-1.5 min-h-[16px]">
               {p.esGenerico && (
                  <span className="text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-violet-500/15 text-violet-300">Precio manual</span>
               )}
               {esFraccionable && (
                  <span className="text-[10px] text-textMuted">Bolsa {p.kilosPorBolsa} kg</span>
               )}
               {esFraccionable && (
                  <span className={`text-[10px] font-semibold ${costoEnmascarado ? 'text-stone-500' : gananciaKilo >= 0 ? 'text-emerald-400' : 'text-red-400'}`} title="Ganancia por kilo de alimento fraccionado">
                     {costoEnmascarado ? DEMO_MASK : formatCurrency(gananciaKilo)}/kg
                  </span>
               )}
            </div>

            <div className="mt-auto pt-3 flex items-end justify-between gap-2">
               <div className="min-w-0">
                  <p className="text-[9px] uppercase tracking-[0.14em] text-stone-500 font-semibold">Precio</p>
                  <p className="text-[17px] leading-6 font-extrabold text-textLight tabular-nums truncate">{formatCurrency(p.precioVenta)}</p>
               </div>
               <button
                  onClick={(e) => { e.stopPropagation(); if (sinStock) onQuickAdd(p); else abrir(); }}
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-all ${sinStock ? 'bg-amber-500/15 text-amber-400 hover:bg-amber-500 hover:text-white' : 'bg-white/[0.05] text-stone-400 group-hover:bg-primary group-hover:text-white group-hover:shadow-glow'}`}
                  title={sinStock ? 'Sumar stock +1' : 'Agregar al carrito'}
               >
                  {sinStock ? <PackagePlus size={15} /> : <Plus size={16} />}
               </button>
            </div>
         </div>

         {qty > 0 && (
            <span className="absolute top-0 left-0 bg-primary text-white text-[9px] font-extrabold px-2 py-0.5 rounded-br-lg">
               {qty} en carrito
            </span>
         )}
      </div>
   );
});

const PromoCard = React.memo(function PromoCard({ promo, qty, onAdd }) {
   return (
      <div
         onClick={() => onAdd(promo)}
         className="group relative bg-surface rounded-2xl border border-primary/30 cursor-pointer overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:border-primary hover:shadow-glow"
      >
         <div className="p-3.5 flex flex-col h-full">
            <div className="flex items-center justify-between gap-2">
               <span className="text-[9px] uppercase font-bold tracking-[0.14em] px-1.5 py-0.5 rounded-md bg-primary/15 text-primary">Promo</span>
               <span className="text-[9px] text-stone-500 font-mono">{promo.numero}</span>
            </div>
            <h4 className="font-semibold text-textLight text-sm leading-snug mt-2 line-clamp-2">{promo.nombre}</h4>
            <p className="text-[10px] text-textMuted mt-1">{promo.items?.length} productos · {promo.descuento}% OFF</p>
            <div className="mt-auto pt-3 flex items-end justify-between gap-2">
               <div className="min-w-0">
                  <p className="text-[9px] uppercase tracking-[0.14em] text-stone-500 font-semibold">Precio final</p>
                  <p className="text-[17px] leading-6 font-extrabold text-textLight tabular-nums truncate">{formatCurrency(promo.precioFinal)}</p>
               </div>
               <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-1 rounded-lg shrink-0">
                  +{formatCurrency(promo.ganancia)}
               </span>
            </div>
         </div>
         {qty > 0 && (
            <span className="absolute top-0 left-0 bg-primary text-white text-[9px] font-extrabold px-2 py-0.5 rounded-br-lg">
               {qty} en carrito
            </span>
         )}
      </div>
   );
});

const POS = () => {
   const {
      cartItems, addToCart, updateQuantity, clearCart, updateItemPrice,
      discount, setDiscount, cartSubtotal, cartTotal
   } = useContext(CartContext);
   const { user } = useContext(AuthContext);
   const esAdmin = user?.rol === 'admin';

   const [products, setProducts] = useState([]);
   const [categories, setCategories] = useState([]);
   const [promotions, setPromotions] = useState([]);
   const [showPromos, setShowPromos] = useState(false);
   const [loading, setLoading] = useState(true);

   // Filters
   const [searchTerm, setSearchTerm] = useState('');
   const debouncedSearch = useDebounce(searchTerm, 300);
   const [activeCategory, setActiveCategory] = useState('');

   // Payment
   const [metodoPago, setMetodoPago] = useState('efectivo');
   const [montoRecibido, setMontoRecibido] = useState('');
   const [notas, setNotas] = useState('');
   const [fechaVenta, setFechaVenta] = useState(() => toLocalDateTimeInput(new Date()));
  const [budgetName, setBudgetName] = useState('');
   const [budgetPhone, setBudgetPhone] = useState('');
   const [budgetNotas, setBudgetNotas] = useState('');
   const [showBudgetModal, setShowBudgetModal] = useState(false);
   const [showCartSheet, setShowCartSheet] = useState(false);
   const [showCheckout, setShowCheckout] = useState(false);
   const [demoSaleMessage, setDemoSaleMessage] = useState('');
   const [facturarVenta, setFacturarVenta] = useState(false);
   const [facturaDocTipo, setFacturaDocTipo] = useState('consumidor_final');
   const [facturaDocNro, setFacturaDocNro] = useState('');
   const [facturaNombre, setFacturaNombre] = useState('');
   const [facturaCondicionId, setFacturaCondicionId] = useState(1);
   const [arcaConfig, setArcaConfig] = useState(null);
   const [submittingSale, setSubmittingSale] = useState(false);
   const [invoiceEmitida, setInvoiceEmitida] = useState(null);
   const [facturaErrorMsg, setFacturaErrorMsg] = useState('');

   // Edición de precio puntual de una línea del carrito (sin tocar el precio del producto)
   const [editingPriceItem, setEditingPriceItem] = useState(null);
   const [priceEditValue, setPriceEditValue] = useState('');

   // Modals Interactivo Productos
   const [activeCustomProduct, setActiveCustomProduct] = useState(null); // { product, type: 'generic' | 'food' }
   const [customPriceInput, setCustomPriceInput] = useState('');
   const [customCostInput, setCustomCostInput] = useState('');

   // Edición rápida de costos y precios del producto desde el modal de venta suelta
   const [editingCosts, setEditingCosts] = useState(false);
   const [costBagInput, setCostBagInput] = useState('');
   const [costKgInput, setCostKgInput] = useState('');
   const [saleBagInput, setSaleBagInput] = useState('');
   const [saleKgInput, setSaleKgInput] = useState('');
   const [savingCosts, setSavingCosts] = useState(false);

   const [foodSaleType, setFoodSaleType] = useState('kilos'); // 'kilos', 'money'
   const [foodInputValue, setFoodInputValue] = useState('');
   const [modalMargin, setModalMargin] = useState(42);

   // Cliente de la venta
   const [selectedCustomer, setSelectedCustomer] = useState(null);
   const [showCustomerModal, setShowCustomerModal] = useState(false);
   const [customers, setCustomers] = useState([]);
   const [customerSearch, setCustomerSearch] = useState('');
   const debouncedCustomerSearch = useDebounce(customerSearch, 300);
   const [newCustomerName, setNewCustomerName] = useState('');
   const [newCustomerPhone, setNewCustomerPhone] = useState('');
   const [customersLoading, setCustomersLoading] = useState(false);

   useEffect(() => {
      fetchCategories();
   }, []);

   useEffect(() => {
      api.get('/promotions?estado=activa')
         .then(({ data }) => setPromotions(data))
         .catch(() => {});
   }, []);

   useEffect(() => {
      if (!showCustomerModal) return;
      setCustomersLoading(true);
      api.get('/customers?all=true')
         .then(({ data }) => {
            const q = debouncedCustomerSearch.toLowerCase();
            setCustomers(q ? data.filter(c => c.nombre?.toLowerCase().includes(q) || c.telefono?.includes(q)) : data);
         })
         .catch(() => {})
         .finally(() => setCustomersLoading(false));
   }, [showCustomerModal, debouncedCustomerSearch]);

   useEffect(() => {
      if (!esAdmin) return;
      api.get('/invoices/config')
         .then(({ data }) => setArcaConfig(data))
         .catch(() => {});
   }, [esAdmin]);

   useEffect(() => {
      if (!facturarVenta) return;
      const docTipoCli = String(selectedCustomer?.documentoTipo || '').toLowerCase();
      const docNroCli = String(selectedCustomer?.documentoNumero || '').replace(/\D/g, '');
      if (docTipoCli === 'cuit' && docNroCli.length === 11) {
         setFacturaDocTipo('cuit');
         setFacturaDocNro(docNroCli);
         setFacturaNombre(selectedCustomer?.nombre || '');
         const cond = Number(selectedCustomer?.condicionIvaReceptorId);
         setFacturaCondicionId([1, 4, 6, 7].includes(cond) ? cond : 1);
      } else if (docTipoCli === 'dni' && docNroCli.length >= 6) {
         setFacturaDocTipo('dni');
         setFacturaDocNro(docNroCli);
         setFacturaNombre(selectedCustomer?.nombre || '');
         setFacturaCondicionId(5);
      } else {
         setFacturaDocTipo('consumidor_final');
         setFacturaDocNro('');
         setFacturaNombre(selectedCustomer?.nombre || '');
         setFacturaCondicionId(1);
      }
   }, [facturarVenta, selectedCustomer]);

   const fetchCategories = async () => {
      try {
         const res = await api.get('/categories');
         setCategories(res.data);
      } catch (error) {
         console.error(error);
      }
   };

   const fetchProducts = useCallback(async () => {
      setLoading(true);
      try {
         let url = '/products?sort=masVendidos&';
         if (debouncedSearch) url += `search=${debouncedSearch}&`;
         if (activeCategory) url += `category=${activeCategory}`;

         const res = await api.get(url);
         setProducts(res.data);
      } catch (error) {
         console.error(error);
      } finally {
         setLoading(false);
      }
   }, [debouncedSearch, activeCategory]);

   useEffect(() => {
      fetchProducts();
   }, [fetchProducts]);

   const quickAddStock = useCallback(async (p) => {
      try {
         await api.patch(`/products/${p._id}/stock`, {
            tipo: 'entrada',
            cantidad: 1,
            motivo: 'Desde POS'
         });
         toast.success(`+1 stock: ${p.nombre}`);
         fetchProducts();
      } catch (error) {
         toast.error(error.response?.data?.message || 'Error al sumar stock');
      }
   }, [fetchProducts]);

   const handleMontoChange = (e) => {
      setMontoRecibido(e.target.value);
   };

   const vueltoCalculado = montoRecibido ? (parseFloat(montoRecibido) - cartTotal) : 0;

   const productCartMap = useMemo(() => {
      const map = new Map();
      cartItems.forEach((i) => {
         if (!i.promocion && i.producto) map.set(i.producto, (map.get(i.producto) || 0) + i.cantidad);
      });
      return map;
   }, [cartItems]);

   const promoCartMap = useMemo(() => {
      const map = new Map();
      cartItems.forEach((i) => {
         if (i.promocion) map.set(i.promocion, (map.get(i.promocion) || 0) + i.cantidad);
      });
      return map;
   }, [cartItems]);

   const openCustomProduct = useCallback((p, type) => {
      setEditingCosts(false);
      if (type === 'generic') {
         setActiveCustomProduct({ product: p, type: 'generic' });
         setCustomPriceInput('');
         setCustomCostInput(p.precioCompra > 0 ? String(p.precioCompra) : '');
         return;
      }
      setActiveCustomProduct({ product: p, type: 'food' });
      setFoodSaleType('kilos');
      setFoodInputValue('');
      setModalMargin((p.precioKilo && p.precioKilo > 0) ? 0 : (p.margenSuelto || 42));
   }, []);

   const openCostEditor = useCallback((p) => {
      const kilos = Number(p.kilosPorBolsa) || 0;
      const costoBolsa = Number(p.precioCompra) || 0;
      const ventaBolsa = Number(p.precioVenta) || 0;
      const baseKilo = Number(p.precioKilo) > 0
         ? Number(p.precioKilo)
         : (kilos > 0 ? ventaBolsa / kilos : 0);
      const margenActual = Number(modalMargin) || 0;
      const ventaKilo = baseKilo * (1 + (margenActual / 100));
      setCostBagInput(String(costoBolsa));
      setCostKgInput(kilos > 0 ? (costoBolsa / kilos).toFixed(2) : '0');
      setSaleBagInput(String(ventaBolsa));
      setSaleKgInput(ventaKilo > 0 ? ventaKilo.toFixed(2) : '0');
      setEditingCosts(true);
   }, [modalMargin]);

   const handleCostBagChange = (value) => {
      setCostBagInput(value);
      const kilos = Number(activeCustomProduct?.product?.kilosPorBolsa) || 0;
      const num = parseFloat(value);
      if (kilos > 0 && Number.isFinite(num) && num >= 0) {
         setCostKgInput((num / kilos).toFixed(2));
      }
   };

   const handleCostKgChange = (value) => {
      setCostKgInput(value);
      const kilos = Number(activeCustomProduct?.product?.kilosPorBolsa) || 0;
      const num = parseFloat(value);
      if (kilos > 0 && Number.isFinite(num) && num >= 0) {
         setCostBagInput((num * kilos).toFixed(2));
      }
   };

   const saveProductChanges = async () => {
      if (!activeCustomProduct?.product?._id) return;
      const costoBolsa = parseFloat(costBagInput);
      const ventaBolsa = parseFloat(saleBagInput);
      const ventaKilo = parseFloat(saleKgInput);
      if (!Number.isFinite(costoBolsa) || costoBolsa < 0) {
         return toast.error('Ingresá un costo de bolsa válido');
      }
      if (!Number.isFinite(ventaBolsa) || ventaBolsa < 0) {
         return toast.error('Ingresá un precio de venta de bolsa válido');
      }
      if (!Number.isFinite(ventaKilo) || ventaKilo < 0) {
         return toast.error('Ingresá un precio de venta por kilo válido');
      }
      setSavingCosts(true);
      try {
         await api.put(`/products/${activeCustomProduct.product._id}`, {
            precioCompra: costoBolsa,
            precioVenta: ventaBolsa,
            precioKilo: ventaKilo
         });
         const cambios = { precioCompra: costoBolsa, precioVenta: ventaBolsa, precioKilo: ventaKilo };
         setProducts((prev) => prev.map((p) => (
            p._id === activeCustomProduct.product._id ? { ...p, ...cambios } : p
         )));
         setActiveCustomProduct((prev) => (
            prev ? { ...prev, product: { ...prev.product, ...cambios } } : prev
         ));
         if (ventaKilo > 0) setModalMargin(0);
         setEditingCosts(false);
         toast.success('Costos y precios actualizados');
      } catch (error) {
         toast.error(error.response?.data?.message || 'No se pudieron actualizar los datos');
      } finally {
         setSavingCosts(false);
      }
   };

   const addPromo = useCallback((promo) => {
      const added = addToCart(promo, {
         esPromocion: true,
         promocion: promo._id,
         nombre: promo.nombre,
         precioVenta: promo.precioFinal,
         precioCompra: promo.subtotalCosto,
      });
      if (added) toast.success('Promoción agregada al carrito');
   }, [addToCart]);

   const handleCheckout = async () => {
      if (cartItems.length === 0) return toast.error('El carrito está vacío');
      if (submittingSale) return;
      if (metodoPago === 'efectivo' && montoRecibido && parseFloat(montoRecibido) < cartTotal) {
         return toast.error('El monto recibido es menor al total');
      }

      let facturaPayload = null;
      if (facturarVenta) {
         if (facturaDocTipo === 'dni') {
            const digits = facturaDocNro.replace(/\D/g, '');
            if (digits.length < 6 || digits.length > 9) return toast.error('Ingresá un DNI válido (sin puntos) para facturar');
            if (!facturaNombre.trim()) return toast.error('Ingresá el nombre del cliente para facturar');
            facturaPayload = { docTipo: 'dni', docNro: digits, clienteNombre: facturaNombre.trim(), condicionIvaReceptorId: 5 };
         } else if (facturaDocTipo === 'cuit') {
            const digits = facturaDocNro.replace(/\D/g, '');
            if (digits.length !== 11) return toast.error('Ingresá un CUIT válido de 11 dígitos para facturar');
            if (!facturaNombre.trim()) return toast.error('Ingresá la razón social del cliente para facturar');
            facturaPayload = { docTipo: 'cuit', docNro: digits, clienteNombre: facturaNombre.trim(), condicionIvaReceptorId: facturaCondicionId };
         } else {
            facturaPayload = { docTipo: 'consumidor_final' };
         }
      }

      setSubmittingSale(true);
      try {
         const payload = {
            items: cartItems.map(i => ({
               producto: i.producto,
               cantidad: i.cantidad,
               promocion: i.promocion,
               precioUnitario: i.precioUnitario,
               precioCompra: i.precioCompra,
               esVentaSuelta: i.esVentaSuelta,
               kilosVendidos: i.kilosVendidos,
               subtotal: i.subtotal
            })),
            descuento: discount,
            metodoPago,
            notas: notas.trim() || undefined,
            montoPagado: metodoPago === 'efectivo' && montoRecibido ? parseFloat(montoRecibido) : cartTotal,
            cliente: selectedCustomer?._id,
            fecha: fechaVenta ? new Date(fechaVenta).toISOString() : undefined,
            ...(facturarVenta ? { facturar: true, factura: facturaPayload } : {}),
         };

         const { data } = await api.post('/sales', payload);
         clearCart();
         setMetodoPago('efectivo');
         setMontoRecibido('');
         setNotas('');
         setFechaVenta(toLocalDateTimeInput(new Date()));
         setFacturarVenta(false);
         setFacturaDocTipo('consumidor_final');
         setFacturaDocNro('');
         setFacturaNombre('');
         setFacturaCondicionId(1);
         setShowCartSheet(false);
         setShowCheckout(false);
         fetchProducts();
         const esOtroDia = (fechaVenta || '').slice(0, 10) !== fechaLocalHoy();
         if (data?.facturaEmitida) {
            toast.success(`Venta registrada · Factura C ${data.facturaEmitida.numeroFormateado} emitida`);
            setInvoiceEmitida(data.facturaEmitida);
         } else if (data?.facturaError) {
            toast.error('Venta registrada, pero no se pudo emitir la factura');
            setFacturaErrorMsg(data.facturaError);
         } else {
            toast.success(esOtroDia ? 'Venta registrada en la fecha seleccionada' : 'Venta registrada con éxito');
         }
      } catch (error) {
         const data = error.response?.data;
         if (data?.code === 'DEMO_SALE_BLOCKED') {
            setShowCheckout(false);
            setDemoSaleMessage(data.message || 'Con el usuario de demostración no se puede generar la venta. La venta se realizaría correctamente con un usuario autorizado.');
            return;
         }
         toast.error(data?.message || 'Error al procesar la venta');
      } finally {
         setSubmittingSale(false);
      }
   };

   const handleBudget = async () => {
      if (cartItems.length === 0) return toast.error('El carrito está vacío');

      try {
         const payload = {
            items: cartItems.map(i => ({
               producto: i.producto,
               cantidad: i.cantidad,
               precioUnitario: i.precioVenta,
               subtotal: i.subtotal
            })),
            descuento: discount,
            notas: budgetNotas.trim() || undefined,
            clienteNombre: budgetName.trim() || undefined,
            clienteTelefono: budgetPhone.trim() || undefined
         };

         await api.post('/budgets', payload);
         toast.success('Presupuesto creado');
         clearCart();
         setShowCartSheet(false);
         setBudgetName('');
         setBudgetPhone('');
         setBudgetNotas('');
      } catch {
         toast.error('Error al crear presupuesto');
      }
   };

   const createQuickCustomer = async () => {
      if (!newCustomerName.trim()) return toast.error('Ingresá el nombre del cliente');
      try {
         const { data } = await api.post('/customers', {
            nombre: newCustomerName.trim(),
            telefono: newCustomerPhone.trim() || undefined
         });
         setCustomers(prev => [data, ...prev]);
         setSelectedCustomer(data);
         setNewCustomerName('');
         setNewCustomerPhone('');
         setShowCustomerModal(false);
         toast.success('Cliente creado y asignado a la venta');
      } catch {
         toast.error('Error al crear cliente');
      }
   };

const fmtMoneda = formatCurrency;

   const deduccionesPago = calcularDeduccionesPago(metodoPago, cartTotal);

   const getPricePerKg = (p, margin) => {
      const base = (p.precioKilo && p.precioKilo > 0) ? Number(p.precioKilo) : (p.precioVenta / p.kilosPorBolsa);
      return base * (1 + ((margin ?? 0) / 100));
   };

   const canEditItemPrice = (item) => !item.esPromocion && !item.esVentaSuelta && !item.esGenerico;

   const openPriceEditor = (item) => {
      setEditingPriceItem(item);
      setPriceEditValue(String(item.precioVenta ?? ''));
   };

   const savePriceEdit = () => {
      if (!editingPriceItem) return;
      const val = parseFloat(priceEditValue);
      if (!Number.isFinite(val) || val < 0) return toast.error('Ingresá un precio válido');
      updateItemPrice(editingPriceItem.cartItemId, val);
      setEditingPriceItem(null);
      setPriceEditValue('');
   };

   const cartPanel = (onMobileClose) => (
      <>
         <div className="px-4 py-3.5 border-b border-line/70 flex justify-between items-center shrink-0">
            <div className="flex items-center gap-2">
               <ShoppingCart className="text-primary" size={16} />
               <h3 className="font-bold text-sm text-textLight">Venta actual</h3>
               <span className="text-[10px] font-bold bg-primary/15 text-primary px-1.5 py-0.5 rounded-full">
                  {cartItems.reduce((a, i) => a + i.cantidad, 0)}
               </span>
            </div>
            <div className="flex items-center gap-2">
               {cartItems.length > 0 && (
                  <button onClick={clearCart} className="text-[10px] text-stone-500 hover:text-danger transition-colors flex items-center gap-1" title="Vaciar carrito">
                     <Trash2 size={11} /> Vaciar
                  </button>
               )}
               {onMobileClose && (
                  <button onClick={onMobileClose} className="md:hidden p-1.5 text-textMuted hover:text-textLight rounded-lg"><X size={18} /></button>
               )}
            </div>
         </div>

         {/* Items del Carrito */}
         <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar min-h-0">
            {cartItems.length === 0 ? (
               <div className="h-full flex flex-col items-center justify-center text-textMuted">
                  <div className="w-12 h-12 rounded-2xl bg-white/[0.04] border border-line/60 flex items-center justify-center mb-3">
                     <ShoppingCart size={22} className="text-stone-500" />
                  </div>
                  <p className="text-xs">Carrito vacío</p>
                  <p className="text-[10px] text-stone-500 mt-0.5">Tocá un producto para agregarlo</p>
               </div>
            ) : (
               cartItems.map((item) => (
                  <div key={item.cartItemId} className="rounded-xl border border-line/70 bg-background/50 p-2.5">
                     <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                           <p className="font-medium text-textLight text-xs leading-snug truncate">{item.nombre}</p>
                           <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="text-[10px] text-stone-500 tabular-nums">{fmtMoneda(item.precioVenta)} c/u</span>
                              {item.esPromocion && (
                                 <span className="text-[9px] uppercase font-bold px-1 py-0.5 rounded bg-primary/15 text-primary">Promo</span>
                              )}
                              {canEditItemPrice(item) && (
                                 <button onClick={() => openPriceEditor(item)} className="text-stone-500 hover:text-primary p-0.5 shrink-0" title="Cambiar precio de esta venta">
                                    <Pencil size={11} />
                                 </button>
                              )}
                           </div>
                        </div>
                        <p className="text-xs font-bold text-textLight tabular-nums shrink-0">{fmtMoneda(item.subtotal)}</p>
                     </div>
                     <div className="mt-2 flex items-center justify-between">
                        <span className="text-[9px] uppercase tracking-[0.12em] text-stone-500 font-semibold">Cantidad</span>
                        <div className="flex items-center gap-0.5 bg-white/[0.04] rounded-lg p-0.5 border border-line/60">
                           <button onClick={() => updateQuantity(item.cartItemId, item.cantidad - 1)} className="w-6 h-6 flex items-center justify-center rounded-md text-textMuted hover:bg-white/[0.08] hover:text-textLight transition-colors">
                              <Minus size={12} />
                           </button>
                           <span className="w-6 text-center text-xs font-bold text-textLight tabular-nums">{item.cantidad}</span>
                           <button onClick={() => updateQuantity(item.cartItemId, item.cantidad + 1)} disabled={item.stockMaximo > 0 && item.cantidad >= item.stockMaximo} className="w-6 h-6 flex items-center justify-center rounded-md text-textMuted hover:bg-white/[0.08] hover:text-textLight transition-colors disabled:opacity-40">
                              <Plus size={12} />
                           </button>
                        </div>
                     </div>
                  </div>
               ))
            )}
         </div>

         {/* Totales y Cobro */}
         <div className="px-4 py-3.5 border-t border-line/70 shrink-0 space-y-2">
            <div className="flex justify-between items-center">
               <span className="text-[11px] text-textMuted">Subtotal</span>
               <span className="text-[11px] text-textLight font-medium tabular-nums">{fmtMoneda(cartSubtotal)}</span>
            </div>
            <div className="flex justify-between items-center">
               <span className="text-[11px] text-textMuted">Descuento</span>
               <div className="flex items-center gap-1">
                  <input
                     type="number"
                     min="0" max="100"
                     value={discount}
                     onChange={(e) => setDiscount(Number(e.target.value))}
                     className="w-14 bg-background border border-line rounded-lg text-right px-2 py-1 text-[11px] text-textLight focus:outline-none focus:border-primary/60 tabular-nums"
                  />
                  <span className="text-[11px] text-stone-500">%</span>
               </div>
            </div>
            <div className="flex items-end justify-between pt-1 pb-1.5">
               <span className="text-[10px] uppercase tracking-[0.14em] text-stone-500 font-bold">Total</span>
               <span className="text-[23px] leading-7 text-primary font-extrabold tabular-nums">{fmtMoneda(cartTotal)}</span>
            </div>
            <div className="flex gap-2">
               <button
                  onClick={() => setShowBudgetModal(true)}
                  disabled={cartItems.length === 0}
                  className="flex-1 border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 disabled:opacity-40 text-amber-300 font-semibold py-2.5 rounded-xl flex justify-center items-center gap-1.5 text-xs transition-colors"
               >
                  <FileText size={14} />
                  Presupuestar
               </button>
               <button
                  onClick={() => setShowCheckout(true)}
                  disabled={cartItems.length === 0 || loading}
                  className="flex-[2] bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-white font-bold py-2.5 rounded-xl flex justify-center items-center gap-2 text-xs uppercase tracking-wide transition-all shadow-[0_12px_26px_-14px_rgba(16,185,129,0.8)]"
               >
                  <ShoppingCart size={15} />
                  Cobrar
               </button>
            </div>
         </div>
      </>
   );

   return (
      <div className={`h-full grid grid-rows-1 md:grid-rows-1 gap-4 md:gap-6 overflow-hidden ${cartItems.length > 0 ? 'md:grid-cols-[1fr_360px] lg:grid-cols-[1fr_400px] xl:grid-cols-[1fr_420px]' : 'md:grid-cols-1'}`}>
         {/* Columna Izquierda - Catálogo */}
         <div className="flex flex-col gap-3 md:gap-4 overflow-hidden min-h-0">
            {/* Buscador y Filtros */}
            <div className="bg-surface rounded-2xl border border-line/80 shadow-card shrink-0 overflow-hidden">
               <div className="px-4 py-3 border-b border-line/60 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                     <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <Tag size={14} />
                     </div>
                     <div className="min-w-0">
                        <p className="text-xs font-bold text-textLight leading-tight">Catálogo</p>
                        <p className="text-[10px] text-stone-500 leading-tight">{products.length} productos · {promotions.length} promos</p>
                     </div>
                  </div>
                  <button
                     onClick={() => setShowPromos(!showPromos)}
                     className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 border transition-all shrink-0 ${
                        showPromos ? 'bg-primary text-white border-primary shadow-[0_8px_18px_-10px_rgba(249,115,22,0.8)]' : 'bg-white/[0.04] text-textMuted border-line hover:text-textLight hover:bg-white/[0.07]'
                     }`}
                  >
                     <Sparkles size={12} />
                     Promos ({promotions.length})
                  </button>
               </div>

               <div className="p-3 space-y-2.5">
                  <div className="relative">
                     <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" size={16} />
                     <input
                        type="text"
                        placeholder="Buscar producto por nombre, marca o categoría..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full bg-background/70 border border-line rounded-xl pl-9 pr-4 py-2 text-textLight placeholder:text-stone-500 focus:ring-2 focus:ring-primary/20 focus:border-primary/60 focus:outline-none transition-all"
                     />
                  </div>
                  <div className="flex gap-1.5 overflow-x-auto pb-0.5 custom-scrollbar">
                     <button
                        onClick={() => setActiveCategory('')}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-all border ${activeCategory === '' ? 'bg-primary text-white border-primary shadow-[0_6px_16px_-8px_rgba(249,115,22,0.8)]' : 'bg-white/[0.03] text-textMuted border-line hover:bg-white/[0.06] hover:text-textLight'}`}
                     >
                        Todas
                     </button>
                     {categories.map((c) => (
                        <button
                           key={c._id}
                           onClick={() => setActiveCategory(c._id)}
                           className="px-3 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-all border flex items-center gap-1.5"
                           style={{
                              backgroundColor: activeCategory === c._id ? `${c.color}1f` : 'rgba(255,255,255,0.03)',
                              color: activeCategory === c._id ? c.color : '#a89e8d',
                              borderColor: activeCategory === c._id ? `${c.color}66` : '#2a2521'
                           }}
                        >
                           <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                           {c.nombre}
                        </button>
                     ))}
                  </div>
               </div>
            </div>

            {/* Grid de Productos */}
            <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 auto-rows-min gap-3 md:gap-4 content-start pb-20 md:pb-0">
               {loading ? (
                  <div className="col-span-full flex justify-center py-10">
                     <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                  </div>
               ) : showPromos ? (
                  promotions.length === 0 ? (
                     <div className="col-span-full text-center py-10 text-textMuted text-sm">
                        No hay promociones activas.
                     </div>
) : (
                     promotions.map((promo) => (
                        <PromoCard key={promo._id} promo={promo} qty={promoCartMap.get(promo._id) || 0} onAdd={addPromo} />
                     ))
                  )
               ) : products.length === 0 ? (
                  <div className="col-span-full text-center py-10 text-textMuted text-sm">
                     No se encontraron productos.
                  </div>
               ) : (
                     products.map((p) => (
                        <ProductCard
                           key={p._id}
                           p={p}
                           qty={productCartMap.get(p._id) || 0}
                           onOpenCustom={openCustomProduct}
                           onAdd={addToCart}
                           onQuickAdd={quickAddStock}
                        />
                     ))
                  )}
            </div>
         </div>

         {/* Columna Derecha - Carrito (Solo Desktop, aparece al agregar productos) */}
         {cartItems.length > 0 && (
            <div className="hidden md:flex bg-surface border border-line/80 rounded-2xl flex-col shadow-card overflow-hidden min-h-0">
               {cartPanel(null)}
            </div>
         )}

         {/* FAB Mobile - Abrir Carrito (aparece al agregar productos) */}
         {cartItems.length > 0 && (
            <button
               onClick={() => setShowCartSheet(true)}
               className="md:hidden fixed bottom-5 right-4 left-4 z-40 bg-gradient-to-r from-primary to-primaryDark text-white rounded-2xl shadow-2xl shadow-primary/40 flex items-center justify-between px-5 py-3.5 active:scale-[0.98] transition-transform"
            >
               <span className="flex items-center gap-2">
                  <ShoppingCart size={20} className="text-white" />
                  <span className="text-sm font-bold">
                     Ver Carrito ({cartItems.reduce((a, i) => a + i.cantidad, 0)})
                  </span>
               </span>
               <span className="text-base font-extrabold">{fmtMoneda(cartTotal)}</span>
            </button>
         )}

         {/* Bottom Sheet Carrito Mobile */}
         {showCartSheet && (
            <div className="fixed inset-0 z-50 md:hidden">
               <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowCartSheet(false)} />
               <div className="absolute inset-x-0 bottom-0 bg-surface rounded-t-3xl border-t border-line shadow-2xl flex flex-col h-[92dvh] animate-slide-up">
                  <div className="shrink-0 w-full flex justify-center pt-3 pb-1">
                     <div className="w-10 h-1.5 bg-stone-700 rounded-full" />
                  </div>
                  <div className="flex-1 flex flex-col min-h-0">
                     {cartPanel(() => setShowCartSheet(false))}
                  </div>
               </div>
            </div>
         )}

         {/* Modal Cobrar - detalle de pago */}
         {showCheckout && (
            <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/70 backdrop-blur-sm p-0 md:p-4" onClick={() => setShowCheckout(false)}>
               <div className="bg-surface w-full md:max-w-lg rounded-t-2xl md:rounded-2xl border border-line shadow-card flex flex-col max-h-[92dvh]" onClick={(e) => e.stopPropagation()}>
                  <div className="p-4 md:p-5 border-b border-line/70 flex items-center justify-between shrink-0">
                     <h3 className="text-lg font-bold text-textLight flex items-center gap-2">
                        <ShoppingCart size={18} className="text-primary" /> Cobrar venta
                     </h3>
                     <button onClick={() => setShowCheckout(false)} className="text-textMuted hover:text-textLight"><X size={20} /></button>
                  </div>

                  <div className="p-4 md:p-5 space-y-3 overflow-y-auto custom-scrollbar flex-1 min-h-0">
                     {/* Total */}
                     <div className="flex justify-between items-center bg-gradient-to-br from-primary/12 via-primary/[0.04] to-transparent rounded-xl border border-primary/20 px-4 py-3.5">
                        <div>
                           <p className="text-[9px] uppercase tracking-[0.14em] text-primary/80 font-bold">Total a cobrar</p>
                           <p className="text-[11px] text-textMuted mt-0.5">{cartItems.reduce((a, i) => a + i.cantidad, 0)} ítems</p>
                        </div>
                        <span className="text-[26px] leading-8 text-primary font-extrabold tabular-nums">{fmtMoneda(cartTotal)}</span>
                     </div>

                     {/* Descuento */}
                     <div className="flex justify-between items-center">
                        <span className="text-sm text-textMuted">Descuento %</span>
                        <input
                           type="number"
                           min="0" max="100"
                           value={discount}
                           onChange={(e) => setDiscount(Number(e.target.value))}
                           className="w-24 bg-background border border-line rounded-lg text-right px-3 py-2 text-sm text-textLight focus:outline-none focus:border-primary"
                        />
                     </div>

                     {/* Método de pago */}
                     <div>
                        <label className="text-xs font-bold text-textMuted uppercase block mb-1.5">Método de pago</label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                           {['efectivo', 'tarjeta', 'tarjeta_debito', 'transferencia'].map(m => (
                              <button
                                 key={m}
                                 onClick={() => setMetodoPago(m)}
                                 className={`relative py-2.5 rounded-xl text-xs font-semibold transition-all border ${metodoPago === m ? 'bg-primary/12 border-primary/50 text-primary shadow-[0_6px_18px_-12px_rgba(249,115,22,0.8)]' : 'bg-white/[0.02] border-line text-textMuted hover:border-stone-600 hover:text-textLight'}`}
                              >
                                 {metodoPago === m && <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-primary" />}
                                 {getPaymentMethodLabel(m)}
                              </button>
                           ))}
                        </div>
                     </div>

                     {/* Efectivo: recibido y vuelto */}
                     {metodoPago === 'efectivo' && (
                        <div className="grid grid-cols-2 gap-2">
                           <div>
                              <label className="text-xs text-textMuted block mb-1">Recibido</label>
                              <div className="relative">
                                 <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 text-sm">$</span>
                                 <input
                                    type="number"
                                    value={montoRecibido}
                                    onChange={handleMontoChange}
                                    className="w-full bg-background border border-line rounded-lg pl-7 pr-3 py-2.5 text-textLight focus:outline-none focus:border-primary font-bold"
                                    placeholder="0.00"
                                 />
                              </div>
                           </div>
                           <div>
                              <label className="text-xs text-textMuted block mb-1">Vuelto</label>
                              <div className={`w-full bg-background px-3 py-2.5 rounded-lg border flex items-center h-[42px] ${vueltoCalculado < 0 ? 'border-danger/50 text-danger' : 'border-line/70 text-emerald-400'} font-bold`}>
                                 {vueltoCalculado < 0 ? 'Monto Inválido' : fmtMoneda(vueltoCalculado)}
                              </div>
                           </div>
                        </div>
                     )}

                     {/* Deducciones del medio de pago */}
                     {deduccionesPago.tieneDeducciones && (
                        <div className="bg-stone-900/60 border border-line/70 rounded-lg px-3 py-2 text-[11px] space-y-1">
                           <div className="flex justify-between text-textMuted">
                              <span>Comisión Mercado Pago ({deduccionesPago.porcentajeMP}%)</span>
                              <span className="text-textLight font-semibold">-{fmtMoneda(deduccionesPago.comisionMP)}</span>
                           </div>
                           <div className="flex justify-between text-textMuted">
                              <span>Retención IIBB ({deduccionesPago.porcentajeIIBB}%)</span>
                              <span className="text-textLight font-semibold">-{fmtMoneda(deduccionesPago.retencionIIBB)}</span>
                           </div>
                           <div className="flex justify-between border-t border-line/70 pt-1 text-amber-400 font-bold">
                              <span>Impuestos totales</span>
                              <span>-{fmtMoneda(deduccionesPago.impuestosPago)}</span>
                           </div>
                           <div className="flex justify-between text-emerald-400 font-bold">
                              <span>Neto a recibir</span>
                              <span>{fmtMoneda(deduccionesPago.totalNeto)}</span>
                           </div>
                        </div>
                     )}

                     {/* Cliente */}
                     <div>
                        <label className="text-xs font-bold text-textMuted uppercase block mb-1.5">Cliente (opcional)</label>
                        {selectedCustomer ? (
                           <div className="flex items-center justify-between bg-background border border-line rounded-lg px-3 py-2">
                              <div className="flex items-center gap-2 min-w-0">
                                 <User size={16} className="text-primary shrink-0" />
                                 <div className="min-w-0">
                                    <p className="text-sm font-medium text-textLight truncate">{selectedCustomer.nombre}</p>
                                    <p className="text-[11px] text-textMuted flex items-center gap-1">
                                       <Award size={11} className="text-amber-400" /> {selectedCustomer.puntos ?? 0} pts
                                    </p>
                                 </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                 <button onClick={() => setShowCustomerModal(true)} className="p-1.5 text-textMuted hover:text-textLight rounded-lg transition-colors"><Pencil size={14} /></button>
                                 <button onClick={() => setSelectedCustomer(null)} className="p-1.5 text-danger/70 hover:text-danger rounded-lg transition-colors"><X size={14} /></button>
                              </div>
                           </div>
                        ) : (
                           <button
                              onClick={() => setShowCustomerModal(true)}
                              className="w-full bg-background border border-line rounded-lg px-3 py-2 text-sm text-textMuted hover:border-primary hover:text-textLight transition-colors flex items-center gap-2"
                           >
                              <User size={15} /> Agregar cliente
                           </button>
                        )}
                     </div>

                     {/* Facturar esta venta (Factura C) */}
                     {esAdmin && (
                        <div className="rounded-xl border border-line bg-background/60 overflow-hidden">
                           <label className="flex items-center justify-between gap-3 px-3 py-2.5 cursor-pointer select-none">
                              <span className="flex items-center gap-2 text-sm text-textLight font-medium">
                                 <Receipt size={15} className="text-primary" />
                                 Facturar esta venta
                                 <span className="text-[10px] font-bold text-primary bg-primary/10 border border-primary/20 rounded px-1.5 py-0.5">Factura C</span>
                              </span>
                              <input
                                 type="checkbox"
                                 checked={facturarVenta}
                                 onChange={(e) => setFacturarVenta(e.target.checked)}
                                 className="w-4 h-4 accent-[#f97316]"
                              />
                           </label>
                           {facturarVenta && (
                              <div className="px-3 pb-3 pt-3 space-y-2.5 border-t border-line/60">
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

                                 {facturaDocTipo !== 'consumidor_final' && (
                                    <>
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
                                    </>
                                 )}

                                 <p className="text-[10px] text-stone-500 leading-relaxed">
                                    Se emite <b className="text-textMuted">Factura C</b> por {fmtMoneda(cartTotal)} a nombre de {facturaDocTipo === 'consumidor_final' ? 'Consumidor Final' : 'el cliente indicado'}. La factura se emite con fecha de hoy.
                                 </p>
                              </div>
                           )}
                        </div>
                     )}

                     {/* Fecha y hora */}
                     <div>
                        <label className="text-xs font-bold text-textMuted uppercase block mb-1.5">Fecha y hora de la venta</label>
                        <input
                           type="datetime-local"
                           value={fechaVenta}
                           max={toLocalDateTimeInput(new Date())}
                           onChange={(e) => setFechaVenta(e.target.value)}
                           className="w-full bg-background border border-line rounded-lg px-3 py-2 text-sm text-textLight focus:outline-none focus:border-primary"
                        />
                        <p className="text-[10px] text-textMuted mt-1">
                           Podés cargar ventas de días anteriores: se suman a ese día.
                        </p>
                     </div>

                     {/* Notas */}
                     <div>
                        <label className="text-xs font-bold text-textMuted uppercase block mb-1.5">Notas (opcional)</label>
                        <input
                           type="text"
                           value={notas}
                           onChange={(e) => setNotas(e.target.value)}
                           placeholder="Ej: pago parcial, aclaraciones..."
                           className="w-full bg-background border border-line rounded-lg px-3 py-2 text-sm text-textLight focus:outline-none focus:border-primary"
                        />
                     </div>
                  </div>

                  <div className="p-4 md:p-5 border-t border-line/70 flex gap-2 shrink-0 pb-5 md:pb-5">
                     <button
                        onClick={() => setShowCheckout(false)}
                        className="flex-1 py-3 rounded-xl border border-line text-textMuted hover:text-textLight transition-colors text-sm font-medium"
                     >
                        Cancelar
                     </button>
                     <button
                        onClick={handleCheckout}
                        disabled={cartItems.length === 0 || loading || submittingSale || (metodoPago === 'efectivo' && montoRecibido && parseFloat(montoRecibido) < cartTotal)}
                        className="flex-[2] bg-gradient-to-r from-emerald-500 to-emerald-600 hover:brightness-110 disabled:opacity-40 text-white font-bold py-3 rounded-xl flex justify-center items-center gap-2 text-xs uppercase tracking-wide transition-all shadow-[0_14px_30px_-18px_rgba(16,185,129,0.9)]"
                     >
                        {submittingSale && <Loader2 size={15} className="animate-spin" />}
                        {submittingSale ? (facturarVenta ? 'Emitiendo factura...' : 'Procesando...') : (facturarVenta ? 'Cobrar y facturar' : 'Confirmar venta')}
                     </button>
                  </div>
               </div>
            </div>
         )}

         {/* Modal Selección Cliente */}
         {showCustomerModal && (
            <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm p-0 md:p-4" onClick={() => setShowCustomerModal(false)}>
               <div className="bg-surface rounded-t-2xl md:rounded-2xl border border-line/70 w-full md:max-w-md max-h-[85vh] flex flex-col overflow-hidden shadow-2xl animate-slide-up md:animate-none" onClick={e => e.stopPropagation()}>
                  <div className="p-5 border-b border-line/70 flex items-center justify-between shrink-0">
                     <h3 className="text-lg font-bold text-textLight flex items-center gap-2">
                        <User size={18} className="text-primary" /> Seleccionar cliente
                     </h3>
                     <button onClick={() => setShowCustomerModal(false)} className="text-textMuted hover:text-textLight"><X size={20} /></button>
                  </div>
                  <div className="p-5 space-y-4 overflow-y-auto custom-scrollbar">
                     <div className="relative">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-textMuted" />
                        <input
                           type="text"
                           placeholder="Buscar por nombre o teléfono..."
                           value={customerSearch}
                           onChange={e => setCustomerSearch(e.target.value)}
                           className="w-full bg-background border border-line rounded-lg pl-9 pr-3 py-2 text-sm text-textLight focus:outline-none focus:border-primary"
                        />
                     </div>
                     <div className="border-b border-line/70 pb-4">
                        <p className="text-xs font-bold text-textMuted uppercase mb-2">Crear cliente rápido</p>
                        <div className="flex gap-2">
                           <input type="text" placeholder="Nombre" value={newCustomerName} onChange={e => setNewCustomerName(e.target.value)} className="flex-1 min-w-0 bg-background border border-line rounded-lg px-3 py-2 text-sm text-textLight focus:outline-none focus:border-primary" />
                           <input type="tel" placeholder="Tel" value={newCustomerPhone} onChange={e => setNewCustomerPhone(e.target.value)} className="w-24 bg-background border border-line rounded-lg px-3 py-2 text-sm text-textLight focus:outline-none focus:border-primary" />
                           <button onClick={createQuickCustomer} className="bg-primary hover:bg-primaryDark text-white px-3 py-2 rounded-lg transition-colors flex items-center gap-1 text-sm font-medium shrink-0">
                              <UserPlus size={16} /> Crear
                           </button>
                        </div>
                     </div>
                     <div className="max-h-52 overflow-y-auto space-y-1.5 custom-scrollbar">
                        {customersLoading && <p className="text-sm text-textMuted text-center py-4">Cargando...</p>}
                        {!customersLoading && customers.length === 0 && <p className="text-sm text-textMuted text-center py-4">No hay clientes</p>}
                        {customers.map(c => (
                           <button
                              key={c._id}
                              onClick={() => { setSelectedCustomer(c); setShowCustomerModal(false); }}
                              className="w-full flex items-center justify-between gap-2 p-2.5 rounded-lg hover:bg-stone-800/50 transition-colors text-left"
                           >
                              <div className="min-w-0">
                                 <p className="text-sm font-medium text-textLight truncate">{c.nombre}</p>
                                 <p className="text-xs text-textMuted">{c.telefono || 'Sin teléfono'}</p>
                              </div>
                              {c.esAfiliado ? (
                                 <span className="text-[11px] text-amber-400 flex items-center gap-1 shrink-0">
                                    <Award size={12} /> {c.puntos ?? 0} pts
                                 </span>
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

         {/* Modal Interactivo de Producto Custom */}
         {activeCustomProduct && (
            <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/80 backdrop-blur-md p-0 md:p-4 animate-fade-in">
               <div className="bg-surface w-full md:max-w-lg rounded-t-3xl md:rounded-3xl border border-line shadow-card flex flex-col max-h-[92dvh] overflow-hidden animate-slide-up md:animate-pop-in">
                  <div className="px-5 py-4 border-b border-line/70 flex items-start justify-between gap-3 shrink-0">
                     <div className="flex items-start gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
                           {activeCustomProduct.type === 'food' ? <Scale size={17} /> : <Tag size={16} />}
                        </div>
                        <div className="min-w-0">
                           <p className="text-[9px] uppercase tracking-[0.16em] text-stone-500 font-bold">
                              {activeCustomProduct.type === 'food' ? 'Venta suelta' : 'Precio manual'}
                           </p>
                           <h3 className="text-base font-bold text-textLight leading-snug line-clamp-2">{activeCustomProduct.product.nombre}</h3>
                           {activeCustomProduct.product.aspectoBolsa && (
                              <p className="text-[10px] text-amber-400/80 mt-0.5 line-clamp-1">{activeCustomProduct.product.aspectoBolsa}</p>
                           )}
                        </div>
                     </div>
                     <button
                        onClick={() => setActiveCustomProduct(null)}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-500 hover:text-textLight hover:bg-white/[0.06] transition-colors shrink-0"
                        title="Cerrar"
                     >
                        <X size={18} />
                     </button>
                  </div>

                  <div className="p-5 overflow-y-auto custom-scrollbar flex-1 space-y-4">

                  {activeCustomProduct.type === 'generic' && (
                     <div className="space-y-4">
                        <div>
                           <label className="block text-sm font-medium text-textMuted mb-1">Costo del artículo</label>
                           <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 font-bold">$</span>
                              <input
                                 type="number"
                                 min="0"
                                 step="0.01"
                                 value={customCostInput}
                                 onChange={(e) => setCustomCostInput(e.target.value)}
                                 className="w-full bg-background border border-line rounded-xl pl-8 pr-4 py-3 text-textLight focus:ring-2 focus:ring-primary focus:outline-none font-bold text-lg"
                                 placeholder="0.00"
                              />
                           </div>
                        </div>
                        <div>
                           <label className="block text-sm font-medium text-textMuted mb-1">Precio de venta</label>
                           <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 font-bold">$</span>
                              <input
                                 type="number"
                                 min="0"
                                 step="0.01"
                                 value={customPriceInput}
                                 onChange={(e) => setCustomPriceInput(e.target.value)}
                                 className="w-full bg-background border border-line rounded-xl pl-8 pr-4 py-3 text-textLight focus:ring-2 focus:ring-primary focus:outline-none font-bold text-lg"
                                 placeholder="0.00"
                                 autoFocus
                              />
                           </div>
                        </div>

                        {(() => {
                           const venta = parseFloat(customPriceInput) || 0;
                           const costo = parseFloat(customCostInput) || 0;
                           if (venta <= 0) return null;
                           const ganancia = venta - costo;
                           const margen = venta > 0 ? (ganancia / venta) * 100 : 0;
                           return (
                              <div className="bg-stone-900 border border-line/70 rounded-lg p-3 text-xs text-textMuted space-y-1">
                                 <div className="flex justify-between"><span>Costo</span><span className="text-textLight">{formatCurrency(costo)}</span></div>
                                 <div className="flex justify-between"><span>Precio de venta</span><span className="text-primary font-bold">{formatCurrency(venta)}</span></div>
                                 <div className="flex justify-between border-t border-line/70 pt-1">
                                    <span>Ganancia</span>
                                    <span className={ganancia >= 0 ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                                       {formatCurrency(ganancia)} ({margen.toFixed(1)}%)
                                    </span>
                                 </div>
                              </div>
                           );
                        })()}

                        <button
                           onClick={() => {
                              const val = parseFloat(customPriceInput);
                              if (!val || val <= 0) return toast.error('Ingrese un precio de venta válido');
                              const costo = customCostInput === '' ? 0 : parseFloat(customCostInput);
                              if (!Number.isFinite(costo) || costo < 0) return toast.error('Ingrese un costo válido');
                              const added = addToCart(activeCustomProduct.product, {
                                 esGenerico: true,
                                 precioVenta: val,
                                 precioCompra: costo
                              });
                              if (added) setActiveCustomProduct(null);
                           }}
                           className="w-full mt-4 bg-primary hover:bg-primaryDark text-white font-bold py-3 rounded-xl transition-colors shadow-lg shadow-primary/20"
                        >Agregar al Carrito</button>
                     </div>
                  )}

                  {activeCustomProduct.type === 'food' && (
                     <div className="space-y-4">
                        {/* Resumen de la bolsa + edición de costos */}
                        {(() => {
                           const p = activeCustomProduct.product;
                           const kilos = Number(p.kilosPorBolsa) || 0;
                           const costoEnmascarado = p.precioCompra === DEMO_MASK;
                           const costoBolsa = costoEnmascarado ? null : (Number(p.precioCompra) || 0);
                           const costoKilo = costoBolsa === null ? null : (kilos > 0 ? costoBolsa / kilos : 0);
                           const gananciaBolsa = costoBolsa === null ? null : (Number(p.precioVenta) || 0) - costoBolsa;
                           const ventaKiloPublico = Number(p.precioKilo) > 0
                              ? Number(p.precioKilo)
                              : (kilos > 0 ? (Number(p.precioVenta) || 0) / kilos : 0);
                           return (
                              <div className="space-y-2">
                                 <div className="grid grid-cols-2 gap-2">
                                    <div className="rounded-xl border border-line/70 bg-white/[0.02] px-3 py-2.5">
                                       <p className="text-[9px] uppercase tracking-[0.14em] text-stone-500 font-bold">Costo bolsa</p>
                                       <p className="text-[13px] font-semibold text-textMuted tabular-nums mt-0.5">{costoBolsa === null ? DEMO_MASK : formatCurrency(costoBolsa)}</p>
                                       <p className="text-[9px] text-stone-600 mt-0.5 tabular-nums">{costoKilo === null ? DEMO_MASK : `${formatCurrency(costoKilo)}/kg`}</p>
                                    </div>
                                    <div className="rounded-xl border border-primary/20 bg-primary/[0.06] px-3 py-2.5">
                                       <p className="text-[9px] uppercase tracking-[0.14em] text-primary/70 font-bold">Venta bolsa</p>
                                       <p className="text-[13px] font-bold text-primary tabular-nums mt-0.5">{formatCurrency(p.precioVenta)}</p>
                                       <p className="text-[9px] text-stone-500 mt-0.5 tabular-nums">{formatCurrency(ventaKiloPublico)}/kg venta</p>
                                    </div>
                                 </div>
                                 <div className="flex items-center justify-between text-[10px] text-stone-500 px-1 gap-2">
                                    <span className="truncate">Ganancia por bolsa: <span className="text-emerald-400 font-semibold">{gananciaBolsa === null ? DEMO_MASK : formatCurrency(gananciaBolsa)}</span></span>
                                    <div className="flex items-center gap-2 shrink-0">
                                       <span>{kilos} kg por bolsa</span>
                                       {esAdmin && !editingCosts && (
                                          <button
                                             onClick={() => openCostEditor(p)}
                                             className="flex items-center gap-1 text-primary/80 hover:text-primary font-semibold transition-colors"
                                             title="Editar costos y precios de venta"
                                          >
                                             <Pencil size={10} /> Editar precios
                                          </button>
                                       )}
                                    </div>
                                 </div>

                                 {editingCosts && (
                                    <div className="rounded-xl border border-primary/25 bg-primary/[0.04] p-3 space-y-3 animate-fade-in">
                                       <div className="flex items-center justify-between gap-2">
                                          <div>
                                             <p className="text-[9px] uppercase tracking-[0.14em] text-primary/80 font-bold">Editar costos y precios</p>
                                             <p className="text-[10px] text-stone-500 mt-0.5">Se guarda en el producto para futuras ventas</p>
                                          </div>
                                          <button
                                             onClick={() => setEditingCosts(false)}
                                             className="w-6 h-6 rounded-md flex items-center justify-center text-stone-500 hover:text-textLight hover:bg-white/[0.06] transition-colors shrink-0"
                                             title="Cerrar edición"
                                          >
                                             <X size={14} />
                                          </button>
                                       </div>

                                       <div className="grid grid-cols-2 gap-2">
                                          <div>
                                             <label className="text-[9px] uppercase tracking-[0.12em] text-stone-500 font-bold">Costo bolsa</label>
                                             <div className="relative mt-1">
                                                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-500 text-[11px]">$</span>
                                                <input
                                                   type="number"
                                                   min="0"
                                                   step="0.01"
                                                   value={costBagInput}
                                                   onChange={(e) => handleCostBagChange(e.target.value)}
                                                   className="w-full bg-background/70 border border-line rounded-lg pl-6 pr-2 h-9 text-xs font-semibold text-textLight focus:ring-2 focus:ring-primary/20 focus:border-primary/60 focus:outline-none tabular-nums"
                                                />
                                             </div>
                                          </div>
                                          <div>
                                             <label className="text-[9px] uppercase tracking-[0.12em] text-stone-500 font-bold">Costo por kilo</label>
                                             <div className="relative mt-1">
                                                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-500 text-[11px]">$</span>
                                                <input
                                                   type="number"
                                                   min="0"
                                                   step="0.01"
                                                   value={costKgInput}
                                                   onChange={(e) => handleCostKgChange(e.target.value)}
                                                   className="w-full bg-background/70 border border-line rounded-lg pl-6 pr-8 h-9 text-xs font-semibold text-textLight focus:ring-2 focus:ring-primary/20 focus:border-primary/60 focus:outline-none tabular-nums"
                                                />
                                                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-stone-500">/kg</span>
                                             </div>
                                          </div>
                                       </div>

                                       <p className="text-[9px] text-stone-500">El costo por kilo se calcula sobre los {kilos} kg de la bolsa.</p>

                                       <div className="pt-2 border-t border-primary/15">
                                          <p className="text-[9px] uppercase tracking-[0.14em] text-emerald-400/80 font-bold mb-2">Venta al público</p>
                                          <div className="grid grid-cols-2 gap-2">
                                             <div>
                                                <label className="text-[9px] uppercase tracking-[0.12em] text-stone-500 font-bold">Venta bolsa</label>
                                                <div className="relative mt-1">
                                                   <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-500 text-[11px]">$</span>
                                                   <input
                                                      type="number"
                                                      min="0"
                                                      step="0.01"
                                                      value={saleBagInput}
                                                      onChange={(e) => setSaleBagInput(e.target.value)}
                                                      className="w-full bg-background/70 border border-line rounded-lg pl-6 pr-2 h-9 text-xs font-semibold text-textLight focus:ring-2 focus:ring-primary/20 focus:border-primary/60 focus:outline-none tabular-nums"
                                                   />
                                                </div>
                                             </div>
                                             <div>
                                                <label className="text-[9px] uppercase tracking-[0.12em] text-stone-500 font-bold">Venta por kilo</label>
                                                <div className="relative mt-1">
                                                   <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-500 text-[11px]">$</span>
                                                   <input
                                                      type="number"
                                                      min="0"
                                                      step="0.01"
                                                      value={saleKgInput}
                                                      onChange={(e) => setSaleKgInput(e.target.value)}
                                                      className="w-full bg-background/70 border border-line rounded-lg pl-6 pr-8 h-9 text-xs font-semibold text-textLight focus:ring-2 focus:ring-primary/20 focus:border-primary/60 focus:outline-none tabular-nums"
                                                   />
                                                   <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-stone-500">/kg</span>
                                                </div>
                                             </div>
                                          </div>
                                          <p className="text-[9px] text-stone-500 mt-1.5">El precio por kilo es el que se cobra en la venta suelta al público.</p>
                                       </div>

                                       <div className="flex gap-2">
                                          <button
                                             onClick={() => setEditingCosts(false)}
                                             className="flex-1 border border-line text-textMuted hover:text-textLight hover:border-stone-600 py-2 rounded-lg text-[11px] font-semibold transition-colors"
                                          >
                                             Cancelar
                                          </button>
                                          <button
                                             onClick={saveProductChanges}
                                             disabled={savingCosts}
                                             className="flex-1 bg-primary hover:bg-primaryDark disabled:opacity-50 text-white py-2 rounded-lg text-[11px] font-bold transition-colors flex items-center justify-center gap-1.5"
                                          >
                                             {savingCosts ? <span className="w-3 h-3 border-2 border-white/40 border-t-white rounded-full animate-spin" /> : <Check size={13} />}
                                             Guardar cambios
                                          </button>
                                       </div>
                                    </div>
                                 )}
                              </div>
                           );
                        })()}

                        {/* Margen de venta suelta */}
                        {(() => {
                           const p = activeCustomProduct.product;
                           const hasKilo = p.precioKilo && p.precioKilo > 0;
                           const base = hasKilo ? Number(p.precioKilo) : (p.precioVenta / p.kilosPorBolsa);
                           return (
                              <div className="rounded-xl border border-line/70 bg-white/[0.02] p-3.5 space-y-3">
                                 <div className="flex items-center justify-between gap-3">
                                    <div>
                                       <p className="text-[9px] uppercase tracking-[0.14em] text-stone-500 font-bold">Margen de venta suelta</p>
                                       <p className="text-[10px] text-stone-500 mt-0.5">Ajustá la ganancia por kilo</p>
                                    </div>
                                    <span className="text-xs font-bold text-primary bg-primary/10 border border-primary/20 px-2 py-1 rounded-lg tabular-nums shrink-0">{modalMargin}%</span>
                                 </div>
                                 <input
                                    type="range"
                                    min="-50" max="100" step="1"
                                    value={modalMargin}
                                    onChange={(e) => setModalMargin(Number(e.target.value))}
                                    className="range-primary w-full"
                                    style={{ '--fill': `${((modalMargin + 50) / 150) * 100}%` }}
                                 />
                                 <div className="flex gap-1.5">
                                    {[0, 20, 42, 60].map((v) => (
                                       <button
                                          key={v}
                                          onClick={() => setModalMargin(v)}
                                          className={`flex-1 py-1 rounded-lg text-[10px] font-bold border transition-colors ${modalMargin === v ? 'bg-primary/15 border-primary/40 text-primary' : 'border-line text-stone-500 hover:text-textLight hover:border-stone-600'}`}
                                       >
                                          {v}%
                                       </button>
                                    ))}
                                 </div>
                                 <div className="flex items-center justify-between pt-2 border-t border-line/60">
                                    <span className="text-[10px] text-stone-500">{hasKilo ? 'Base fija' : 'Base de bolsa'}: <span className="text-textMuted">{formatCurrency(base)}/kg</span></span>
                                    <span className="text-[15px] font-extrabold text-primary tabular-nums">{formatCurrency(getPricePerKg(p, modalMargin))}<span className="text-[10px] text-stone-500 font-medium ml-0.5">/kg</span></span>
                                 </div>
                              </div>
                           );
                        })()}

                        {/* Tipo de fraccionamiento */}
                        <div className="space-y-2">
                           <p className="text-[9px] uppercase tracking-[0.14em] text-stone-500 font-bold">Tipo de fraccionamiento</p>
                           <div className="grid grid-cols-2 gap-1 rounded-xl bg-white/[0.03] border border-line/60 p-1">
                              <button
                                 onClick={() => setFoodSaleType('kilos')}
                                 className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-[11px] font-bold transition-all ${foodSaleType === 'kilos' ? 'bg-primary text-white shadow-[0_6px_16px_-10px_rgba(249,115,22,0.9)]' : 'text-textMuted hover:text-textLight'}`}
                              >
                                 <Scale size={13} /> Por kilos
                              </button>
                              <button
                                 onClick={() => setFoodSaleType('money')}
                                 className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-[11px] font-bold transition-all ${foodSaleType === 'money' ? 'bg-primary text-white shadow-[0_6px_16px_-10px_rgba(249,115,22,0.9)]' : 'text-textMuted hover:text-textLight'}`}
                              >
                                 <Banknote size={13} /> Por importe
                              </button>
                           </div>
                        </div>

                        {/* Cantidad / importe */}
                        <div className="space-y-2">
                           <label className="text-[9px] uppercase tracking-[0.14em] text-stone-500 font-bold">
                              {foodSaleType === 'kilos' ? 'Kilos a vender' : 'Importe a cobrar'}
                           </label>
                           <div className="relative">
                              {foodSaleType === 'money' && <span className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-500 font-bold">$</span>}
                              <input
                                 type="number"
                                 min="0.01" step="0.01"
                                 value={foodInputValue}
                                 onChange={(e) => setFoodInputValue(e.target.value)}
                                 className={`w-full bg-background/70 border border-line rounded-xl ${foodSaleType === 'money' ? 'pl-9' : 'pl-4'} pr-14 h-12 text-textLight focus:ring-2 focus:ring-primary/25 focus:border-primary/60 focus:outline-none font-extrabold text-xl tabular-nums transition-all`}
                                 placeholder="0.000"
                                 autoFocus
                              />
                              {foodSaleType === 'kilos' && <span className="absolute right-4 top-1/2 -translate-y-1/2 text-stone-500 text-xs font-bold">Kg</span>}
                           </div>

                           {foodSaleType === 'kilos' && (
                              <div className="flex gap-1.5">
                                 {[0.25, 0.5, 1, 2].map((kg) => (
                                    <button
                                       key={kg}
                                       onClick={() => setFoodInputValue(String(kg))}
                                       className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${parseFloat(foodInputValue) === kg ? 'bg-primary/15 border-primary/40 text-primary' : 'border-line text-stone-500 hover:text-textLight hover:border-stone-600'}`}
                                    >
                                       {kg} kg
                                    </button>
                                 ))}
                              </div>
                           )}
                        </div>

                        {/* Resultado */}
                        {(() => {
                           const val = parseFloat(foodInputValue) || 0;
                           const p = activeCustomProduct.product;
                           const pricePerKg = getPricePerKg(p, modalMargin);
                           if (val <= 0) {
                              return (
                                 <div className="rounded-xl border border-dashed border-line/70 bg-white/[0.01] px-4 py-3.5 text-center">
                                    <p className="text-[11px] text-stone-500">Ingresá kilos o importe para ver el total</p>
                                 </div>
                              );
                           }
                           if (foodSaleType === 'kilos') {
                              return (
                                 <div className="rounded-xl border border-emerald-500/25 bg-gradient-to-br from-emerald-500/[0.10] to-transparent px-4 py-3.5 flex items-center justify-between gap-3">
                                    <div>
                                       <p className="text-[9px] uppercase tracking-[0.14em] text-emerald-400/80 font-bold">Total a cobrar</p>
                                       <p className="text-[10px] text-stone-500 mt-0.5 tabular-nums">{val} kg × {formatCurrency(pricePerKg)}/kg</p>
                                    </div>
                                    <p className="text-xl font-extrabold text-emerald-400 tabular-nums shrink-0">{formatCurrency(val * pricePerKg)}</p>
                                 </div>
                              );
                           }
                           return (
                              <div className="rounded-xl border border-primary/25 bg-gradient-to-br from-primary/[0.10] to-transparent px-4 py-3.5 flex items-center justify-between gap-3">
                                 <div>
                                    <p className="text-[9px] uppercase tracking-[0.14em] text-primary/80 font-bold">Equivale a</p>
                                    <p className="text-[10px] text-stone-500 mt-0.5 tabular-nums">a {formatCurrency(pricePerKg)}/kg</p>
                                 </div>
                                 <p className="text-xl font-extrabold text-primary tabular-nums shrink-0">{(val / pricePerKg).toFixed(3)} <span className="text-xs font-semibold">kg</span></p>
                              </div>
                           );
                        })()}

                        {/* Acciones */}
                        <div className="grid grid-cols-[1fr_1.4fr] gap-2 pt-1">
                           <button
                              onClick={() => {
                                 const added = addToCart(activeCustomProduct.product);
                                 if (added) setActiveCustomProduct(null);
                              }}
                              className="border border-line text-textMuted hover:text-textLight hover:border-stone-600 font-semibold py-2.5 rounded-xl transition-colors text-[11px] flex items-center justify-center gap-1.5"
                           >
                              <Package size={14} /> Normal (bolsa)
                           </button>

                           <button
                              onClick={() => {
                                 const val = parseFloat(foodInputValue);
                                 if (!val || val <= 0) return toast.error('Ingrese un valor válido');
                                 const p = activeCustomProduct.product;
                                 const pricePerKg = getPricePerKg(p, modalMargin);

                                 let kilos = 0;
                                 let subtotal = 0;
                                 if (foodSaleType === 'kilos') {
                                    kilos = val;
                                    subtotal = val * pricePerKg;
                                 } else {
                                    subtotal = val;
                                    kilos = val / pricePerKg;
                                 }

                                 const added = addToCart(p, {
                                    esVentaSuelta: true,
                                    kilosVendidos: kilos,
                                    subtotal: subtotal,
                                    precioVenta: subtotal,
                                    nombrePersonalizado: `${p.nombre} (${kilos.toFixed(3)} Kg)`
                                 });
                                 if (added) setActiveCustomProduct(null);
                              }}
                              disabled={!(parseFloat(foodInputValue) > 0)}
                              className="bg-gradient-to-r from-emerald-500 to-emerald-600 hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold py-2.5 rounded-xl transition-all text-[11px] flex items-center justify-center gap-1.5 shadow-[0_12px_26px_-16px_rgba(16,185,129,0.9)]"
                           >
                              <ShoppingCart size={14} /> Vender suelto
                           </button>
                        </div>
                        <p className="text-center text-[9px] text-stone-600">El stock se descuenta automáticamente de la bolsa</p>
                     </div>
                  )}
                  </div>
               </div>
            </div>
         )}

         {/* Modal Presupuesto */}
         {showBudgetModal && (
            <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/70 backdrop-blur-sm p-0 md:p-4" onClick={() => setShowBudgetModal(false)}>
               <div className="bg-surface rounded-t-2xl md:rounded-2xl border border-line w-full md:max-w-sm shadow-2xl animate-slide-up md:animate-none" onClick={e => e.stopPropagation()}>
                  <div className="p-5 border-b border-line/70">
                     <div className="flex justify-between items-center">
                        <h3 className="text-lg font-bold text-amber-400 flex items-center gap-2">
                           <FileText size={18} /> Presupuestar
                        </h3>
                        <button onClick={() => setShowBudgetModal(false)} className="text-textMuted hover:text-textLight md:hidden"><X size={20} /></button>
                     </div>
                  </div>
                  <div className="p-5 space-y-3">
                     <input type="text" placeholder="Nombre del cliente" value={budgetName}
                        onChange={e => setBudgetName(e.target.value)}
                        className="w-full bg-background border border-line rounded-lg px-3 py-2 text-sm text-textLight focus:outline-none focus:border-amber-500" />
                     <input type="tel" placeholder="Teléfono (para WhatsApp)" value={budgetPhone}
                        onChange={e => setBudgetPhone(e.target.value)}
                        className="w-full bg-background border border-line rounded-lg px-3 py-2 text-sm text-textLight focus:outline-none focus:border-amber-500" />
                     <textarea placeholder="Notas (opcional)" value={budgetNotas}
                        onChange={e => setBudgetNotas(e.target.value)} rows={2}
                        className="w-full bg-background border border-line rounded-lg px-3 py-2 text-sm text-textLight focus:outline-none focus:border-amber-500 resize-none" />
                  </div>
                  <div className="flex gap-3 p-5 border-t border-line/70 pb-6 md:pb-5">
                     <button onClick={() => setShowBudgetModal(false)}
                        className="flex-1 py-2.5 rounded-lg border border-line text-textMuted hover:text-textLight transition-colors text-sm font-medium">
                        Cancelar
                     </button>
                     <button onClick={() => { handleBudget(); setShowBudgetModal(false); }}
                        className="flex-1 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm transition-colors shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2">
                        <FileText size={16} /> Crear
                     </button>
                  </div>
               </div>
            </div>
         )}

         {/* Modal: cambiar precio puntual de una línea */}
         {editingPriceItem && (
            <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/80 backdrop-blur-sm p-0 md:p-4" onClick={() => setEditingPriceItem(null)}>
               <div className="bg-surface w-full md:max-w-sm rounded-t-2xl md:rounded-2xl border border-line shadow-2xl p-5 md:p-6 animate-slide-up md:animate-none" onClick={(e) => e.stopPropagation()}>
                  <div className="flex justify-between items-center mb-1">
                     <h3 className="text-lg font-bold text-textLight flex items-center gap-2"><Pencil size={16} className="text-primary" /> Cambiar precio</h3>
                     <button onClick={() => setEditingPriceItem(null)} className="text-textMuted hover:text-textLight"><X size={20} /></button>
                  </div>
                  <p className="text-sm text-textMuted truncate mb-4">{editingPriceItem.nombre}</p>

                  <label className="block text-xs font-bold text-textMuted uppercase mb-1">Precio unitario a cobrar</label>
                  <div className="relative">
                     <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 font-bold">$</span>
                     <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={priceEditValue}
                        onChange={(e) => setPriceEditValue(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') savePriceEdit(); }}
                        className="w-full bg-background border border-line rounded-xl pl-8 pr-4 py-3 text-textLight focus:ring-2 focus:ring-primary focus:outline-none font-bold text-lg"
                        placeholder="0.00"
                        autoFocus
                     />
                  </div>

                  {(() => {
                     const val = parseFloat(priceEditValue) || 0;
                     const cantidad = editingPriceItem.cantidad || 1;
                     const costo = Number(editingPriceItem.precioCompra) || 0;
                     const gananciaU = val - costo;
                     const gananciaTotal = gananciaU * cantidad;
                     return (
                        <div className="mt-3 bg-stone-900 border border-line/70 rounded-lg p-3 text-xs text-textMuted space-y-1">
                           <div className="flex justify-between"><span>Precio actual</span><span className="text-textLight">{formatCurrency(editingPriceItem.precioVenta)}</span></div>
                           <div className="flex justify-between"><span>Costo</span><span className="text-textLight">{formatCurrency(costo)}</span></div>
                           <div className="flex justify-between"><span>Ganancia por unidad</span><span className={gananciaU >= 0 ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>{formatCurrency(gananciaU)}</span></div>
                           {cantidad > 1 && (
                              <div className="flex justify-between"><span>Ganancia total ({cantidad} u.)</span><span className={gananciaTotal >= 0 ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>{formatCurrency(gananciaTotal)}</span></div>
                           )}
                           <div className="flex justify-between pt-1 border-t border-line/70"><span>Subtotal</span><span className="text-primary font-bold">{formatCurrency(val * cantidad)}</span></div>
                        </div>
                     );
                  })()}

                  <div className="flex gap-3 mt-4">
                     <button onClick={() => setEditingPriceItem(null)} className="flex-1 py-2.5 rounded-lg border border-line text-textMuted hover:text-textLight transition-colors text-sm font-medium">Cancelar</button>
                     <button onClick={savePriceEdit} className="flex-1 py-2.5 rounded-lg bg-primary hover:bg-primaryDark text-white font-bold text-sm transition-colors shadow-lg shadow-primary/20">Guardar</button>
                  </div>
               </div>
            </div>
         )}

         {/* Factura emitida desde el POS */}
         {invoiceEmitida && (
            <InvoiceModal
               invoice={invoiceEmitida}
               config={arcaConfig}
               onClose={() => setInvoiceEmitida(null)}
            />
         )}

         {/* Venta guardada pero ARCA rechazó la factura */}
         {facturaErrorMsg && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in" onClick={() => setFacturaErrorMsg('')}>
               <div className="bg-surface w-full max-w-sm rounded-3xl border border-line shadow-card p-5 animate-pop-in" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                     <AlertTriangle size={17} /> Venta registrada sin factura
                  </div>
                  <p className="text-xs text-textMuted leading-relaxed mt-2">
                     La venta se guardó correctamente, pero ARCA rechazó la factura:
                  </p>
                  <p className="text-[11px] text-red-400 mt-2 bg-red-500/5 border border-red-500/20 rounded-lg px-3 py-2 break-words">
                     {facturaErrorMsg}
                  </p>
                  <p className="text-[10px] text-stone-500 mt-2">
                     Podés emitir la factura manualmente desde la sección Facturación.
                  </p>
                  <button
                     onClick={() => setFacturaErrorMsg('')}
                     className="mt-4 w-full py-2.5 rounded-xl bg-gradient-to-r from-primary to-primaryDark hover:brightness-110 text-white text-xs font-bold transition-all"
                  >
                     Entendido
                  </button>
               </div>
            </div>
         )}

         {/* Aviso: usuario demo no puede generar ventas */}
         {demoSaleMessage && (
            <div
               className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in"
               onClick={() => setDemoSaleMessage('')}
            >
               <div
                  className="bg-surface w-full max-w-sm rounded-3xl border border-line shadow-card p-6 text-center animate-pop-in"
                  onClick={(e) => e.stopPropagation()}
               >
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shadow-glow">
                     <Sparkles size={22} />
                  </div>
                  <p className="mt-4 text-[9px] uppercase tracking-[0.16em] text-stone-500 font-bold">Usuario de demostración</p>
                  <h3 className="mt-1 font-display text-lg font-bold text-textLight">Venta no registrada</h3>
                  <p className="mt-2 text-xs text-textMuted leading-relaxed">{demoSaleMessage}</p>
                  <p className="mt-3 text-[10px] text-stone-500 bg-white/[0.03] border border-line/60 rounded-lg px-3 py-2">
                     No se modificó el stock ni se guardó ningún registro.
                  </p>
                  <button
                     onClick={() => setDemoSaleMessage('')}
                     className="mt-5 w-full py-2.5 rounded-xl bg-gradient-to-r from-primary to-primaryDark hover:brightness-110 text-white text-xs font-bold transition-all shadow-[0_12px_26px_-16px_rgba(249,115,22,0.9)]"
                  >
                     Entendido
                  </button>
               </div>
            </div>
         )}
      </div>
   );
};

export default POS;
