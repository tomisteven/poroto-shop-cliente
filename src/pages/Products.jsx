import React, { useState, useEffect, useContext, useCallback, useMemo } from 'react';
import api from '../api/axios';
import { AuthContext } from '../context/AuthContext';
import { PlusCircle, Search, Edit2, Trash2, X, Package, PackagePlus, Plus, Minus, Download, CheckSquare, Square, ChevronDown, Sparkles, Loader, Puzzle, Trash, Eye, EyeOff, Printer } from 'lucide-react';
import toast from 'react-hot-toast';
import { exportProductsToExcel, exportPreciosVentaExcel } from '../utils/exportProductsExcel';
import { generarEtiquetasPrecios } from '../utils/etiquetas';

const arsFormat = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });
const formatCurrency = (val) => arsFormat.format(val);

const formatStock = (val) => {
  if (val === undefined || val === null) return '0';
  return Number.isInteger(val) ? val.toString() : Number(val).toFixed(2);
};

const calculateMargin = (compra, venta) => {
  if (compra === '*****' || venta === '*****') return null;
  const c = Number(compra);
  const v = Number(venta);
  if (!Number.isFinite(c) || !Number.isFinite(v)) return null;
  if (!c) return '0.00';
  return (((v - c) / c) * 100).toFixed(2);
};

const ProductTableRow = React.memo(function ProductTableRow({ p, isSelected, isAdmin, onToggleSelect, onQuickAdjust, onOpenStock, onOpenEdit, onDelete, onToggleCatalogo, onPrint }) {
  const margen = calculateMargin(p.precioCompra, p.precioVenta);
  const stockBajo = Number(p.stock) <= Number(p.stockMinimo);
  const stockOk = Number(p.stock) > 0;

  return (
    <tr className={`group transition-colors hover:bg-white/[0.025] ${isSelected ? 'bg-primary/[0.06]' : ''}`}>
      <td className="pl-4 pr-1 py-3">
        <button onClick={() => onToggleSelect(p._id)} className="text-stone-500 hover:text-primary transition-colors">
          {isSelected ? <CheckSquare size={15} className="text-primary" /> : <Square size={15} />}
        </button>
      </td>
      <td className="px-3 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {p.imagen ? (
            <img src={p.imagen} alt={p.nombre} className="w-9 h-9 rounded-lg object-cover shrink-0 ring-1 ring-white/10" />
          ) : (
            <div className="w-9 h-9 rounded-lg bg-white/[0.04] border border-line flex items-center justify-center shrink-0 text-stone-500">
              <Package size={15} />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-textLight truncate max-w-[280px]">{p.nombre}</p>
            <div className="flex flex-wrap items-center gap-1 mt-0.5">
              {p.esGenerico && <span className="text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-violet-500/12 text-violet-300">Genérico</span>}
              {p.esBolsaAlimento && <span className="text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-amber-500/12 text-amber-300">Bolsa</span>}
              {p.esCombo && <span className="text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-primary/12 text-primary">Combo</span>}
              {p.mostrarEnCatalogo === false && <span className="text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-red-500/12 text-red-400">Oculto web</span>}
            </div>
          </div>
        </div>
      </td>
      <td className="px-3 py-3">
        <span className="font-mono text-[10px] text-stone-500 bg-white/[0.03] border border-line/60 px-1.5 py-0.5 rounded">{p.sku || '—'}</span>
      </td>
      <td className="px-3 py-3">
        <span className="text-[11px] text-textMuted">{p.categoria?.nombre || '-'}</span>
      </td>
      <td className="px-3 py-3">
        <div className="flex items-center gap-1">
          <button onClick={() => onQuickAdjust(p, -1)} disabled={p.stock <= 0} className="w-5 h-5 flex items-center justify-center rounded-md bg-white/[0.04] text-stone-400 hover:bg-white/[0.09] hover:text-white transition-colors disabled:opacity-30"><Minus size={11} /></button>
          <div className="min-w-[54px] text-center">
            <p className={`text-xs font-bold tabular-nums ${!stockOk ? 'text-red-400' : stockBajo ? 'text-amber-400' : 'text-emerald-400'}`}>
              {formatStock(p.stock)}
            </p>
            <p className="text-[9px] text-stone-500 uppercase leading-none">{p.unidadMedida === 'unidad' ? 'u.' : (p.unidadMedida || 'u.')}</p>
          </div>
          <button onClick={() => onQuickAdjust(p, 1)} className="w-5 h-5 flex items-center justify-center rounded-md bg-white/[0.04] text-stone-400 hover:bg-white/[0.09] hover:text-white transition-colors"><Plus size={11} /></button>
        </div>
        {p.esBolsaAlimento && (
          <p className="mt-1 text-[9px] text-stone-500 flex items-center gap-1">
            <span className="w-1 h-1 rounded-full bg-primary shrink-0" />
            {Number(p.gramosBolsaAbierta) > 0
              ? `${(Number(p.gramosBolsaAbierta) / 1000).toLocaleString('es-AR')} kg abiertos`
              : 'Sin abrir'}
          </p>
        )}
      </td>
      <td className="px-3 py-3 text-right tabular-nums text-[11px] text-textMuted">{formatCurrency(p.precioCompra)}</td>
      <td className="px-3 py-3 text-right tabular-nums text-[13px] font-bold text-textLight">{formatCurrency(p.precioVenta)}</td>
      <td className="px-3 py-3 text-right">
        {p.precioKilo != null && p.precioKilo > 0 ? (
          <span className="text-[11px] font-semibold text-primary tabular-nums">{formatCurrency(p.precioKilo)}<span className="text-[9px] text-stone-500 font-normal">/kg</span></span>
        ) : (
          <span className="text-[11px] text-stone-600">—</span>
        )}
      </td>
      <td className="px-3 py-3 text-right">
        <span className={`inline-flex text-[10px] font-bold px-1.5 py-0.5 rounded tabular-nums ${margen === null ? 'bg-white/[0.04] text-stone-500' : Number(margen) >= 30 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'}`}>
          {margen !== null ? `${margen}%` : '*****'}
        </span>
      </td>
      <td className="px-3 py-3">
        <div className="flex items-center justify-end gap-0.5">
          <button onClick={() => onPrint(p)} className="w-7 h-7 flex items-center justify-center rounded-lg text-stone-500 hover:text-textLight hover:bg-white/[0.06] transition-colors" title="Imprimir etiqueta de precio"><Printer size={14} /></button>
          <button onClick={() => onOpenStock(p)} className="w-7 h-7 flex items-center justify-center rounded-lg text-emerald-400/80 hover:text-emerald-300 hover:bg-emerald-500/10 transition-colors" title="Ajustar Stock"><PackagePlus size={14} /></button>
          <button onClick={() => onOpenEdit(p)} className="w-7 h-7 flex items-center justify-center rounded-lg text-primary/80 hover:text-primary hover:bg-primary/10 transition-colors" title="Editar"><Edit2 size={14} /></button>
          {isAdmin && (
            <button onClick={() => onToggleCatalogo(p)} className={`w-7 h-7 flex items-center justify-center rounded-lg transition-colors ${p.mostrarEnCatalogo === false ? 'text-danger/80 hover:text-danger hover:bg-danger/10' : 'text-stone-500 hover:text-textLight hover:bg-white/[0.06]'}`} title={p.mostrarEnCatalogo === false ? 'Mostrar en el catálogo online' : 'Ocultar del catálogo online'}>
              {p.mostrarEnCatalogo === false ? <Eye size={14} /> : <EyeOff size={14} />}
            </button>
          )}
          {isAdmin && (
            <button onClick={() => onDelete(p._id)} className="w-7 h-7 flex items-center justify-center rounded-lg text-danger/70 hover:text-danger hover:bg-danger/10 transition-colors" title="Eliminar"><Trash2 size={14} /></button>
          )}
        </div>
      </td>
    </tr>
  );
});

const ProductCardRow = React.memo(function ProductCardRow({ p, isSelected, isAdmin, onToggleSelect, onQuickAdjust, onOpenStock, onOpenEdit, onDelete, onToggleCatalogo, onPrint }) {
  const margen = calculateMargin(p.precioCompra, p.precioVenta);
  const stockBajo = Number(p.stock) <= Number(p.stockMinimo);
  const stockOk = Number(p.stock) > 0;

  return (
    <div className={`p-3.5 transition-colors ${isSelected ? 'bg-primary/[0.06]' : ''}`}>
      <div className="flex items-start gap-2.5">
        <button onClick={() => onToggleSelect(p._id)} className="text-stone-500 hover:text-primary shrink-0 mt-1">
          {isSelected ? <CheckSquare size={16} className="text-primary" /> : <Square size={16} />}
        </button>
        {p.imagen ? (
          <img src={p.imagen} alt={p.nombre} className="w-10 h-10 rounded-lg object-cover shrink-0 ring-1 ring-white/10" />
        ) : (
          <div className="w-10 h-10 rounded-lg bg-white/[0.04] border border-line flex items-center justify-center shrink-0 text-stone-500">
            <Package size={16} />
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold text-[13px] text-textLight leading-snug">{p.nombre}</p>
            <p className="text-[13px] font-bold text-textLight tabular-nums shrink-0">{formatCurrency(p.precioVenta)}</p>
          </div>
          <p className="text-[10px] text-stone-500 font-mono mt-0.5 truncate">{p.sku} · {p.categoria?.nombre || '-'}</p>
          <div className="flex flex-wrap gap-1 mt-1.5">
            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${!stockOk ? 'bg-red-500/15 text-red-400' : stockBajo ? 'bg-amber-500/15 text-amber-400' : 'bg-emerald-500/12 text-emerald-400'}`}>
              {formatStock(p.stock)} {p.unidadMedida === 'unidad' ? 'u.' : p.unidadMedida}
            </span>
            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${margen === null ? 'bg-white/[0.04] text-stone-500' : Number(margen) >= 30 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'}`}>
              Margen {margen !== null ? `${margen}%` : '*****'}
            </span>
            {p.esGenerico && <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-violet-500/12 text-violet-300">Genérico</span>}
            {p.esBolsaAlimento && <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/12 text-amber-300">Bolsa</span>}
            {p.mostrarEnCatalogo === false && <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-red-500/12 text-red-400">Oculto web</span>}
          </div>
        </div>
      </div>

      <div className="mt-2.5 grid grid-cols-3 gap-1.5">
        <div className="bg-white/[0.02] rounded-lg border border-line/70 px-2 py-1.5">
          <p className="text-[9px] uppercase font-bold tracking-wide text-stone-500">Compra</p>
          <p className="text-[11px] font-semibold text-textMuted tabular-nums">{formatCurrency(p.precioCompra)}</p>
        </div>
        <div className="bg-white/[0.02] rounded-lg border border-line/70 px-2 py-1.5">
          <p className="text-[9px] uppercase font-bold tracking-wide text-stone-500">Venta</p>
          <p className="text-[11px] font-semibold text-textLight tabular-nums">{formatCurrency(p.precioVenta)}</p>
        </div>
        <div className="bg-white/[0.02] rounded-lg border border-line/70 px-2 py-1.5">
          <p className="text-[9px] uppercase font-bold tracking-wide text-stone-500">P. Kilo</p>
          <p className="text-[11px] font-semibold text-primary tabular-nums">{p.precioKilo != null && p.precioKilo > 0 ? formatCurrency(p.precioKilo) : '—'}</p>
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-0.5 bg-white/[0.04] rounded-lg p-0.5 border border-line/60">
          <button onClick={() => onQuickAdjust(p, -1)} disabled={p.stock <= 0} className="w-7 h-7 flex items-center justify-center rounded-md text-textMuted hover:bg-white/[0.08] hover:text-textLight transition-colors disabled:opacity-40"><Minus size={13} /></button>
          <span className="w-9 text-center text-[11px] font-bold text-textLight tabular-nums">{formatStock(p.stock)}</span>
          <button onClick={() => onQuickAdjust(p, 1)} className="w-7 h-7 flex items-center justify-center rounded-md text-textMuted hover:bg-white/[0.08] hover:text-textLight transition-colors"><Plus size={13} /></button>
        </div>
        <div className="flex items-center gap-0.5">
          <button onClick={() => onPrint(p)} className="w-8 h-8 flex items-center justify-center rounded-lg text-stone-500 hover:text-textLight hover:bg-white/[0.06] transition-colors" title="Imprimir etiqueta"><Printer size={15} /></button>
          <button onClick={() => onOpenStock(p)} className="w-8 h-8 flex items-center justify-center rounded-lg text-emerald-400/80 hover:text-emerald-300 hover:bg-emerald-500/10 transition-colors" title="Ajustar Stock"><PackagePlus size={15} /></button>
          <button onClick={() => onOpenEdit(p)} className="w-8 h-8 flex items-center justify-center rounded-lg text-primary/80 hover:text-primary hover:bg-primary/10 transition-colors" title="Editar"><Edit2 size={15} /></button>
          {isAdmin && (
            <button onClick={() => onToggleCatalogo(p)} className={`w-8 h-8 flex items-center justify-center rounded-lg transition-colors ${p.mostrarEnCatalogo === false ? 'text-danger/80 hover:text-danger hover:bg-danger/10' : 'text-stone-500 hover:text-textLight hover:bg-white/[0.06]'}`} title={p.mostrarEnCatalogo === false ? 'Mostrar en catálogo' : 'Ocultar del catálogo'}>
              {p.mostrarEnCatalogo === false ? <Eye size={15} /> : <EyeOff size={15} />}
            </button>
          )}
          {isAdmin && (
            <button onClick={() => onDelete(p._id)} className="w-8 h-8 flex items-center justify-center rounded-lg text-danger/70 hover:text-danger hover:bg-danger/10 transition-colors" title="Eliminar"><Trash2 size={15} /></button>
          )}
        </div>
      </div>

      {p.esBolsaAlimento && (
        <p className="mt-1.5 text-[9px] text-stone-500 flex items-center gap-1.5">
          <span className="w-1 h-1 rounded-full bg-primary shrink-0" />
          {Number(p.gramosBolsaAbierta) > 0
            ? `Bolsa abierta: ${(Number(p.gramosBolsaAbierta) / 1000).toLocaleString('es-AR')} kg restantes`
            : 'Sin bolsa abierta'}
        </p>
      )}
    </div>
  );
});

const Products = () => {
  const { user } = useContext(AuthContext);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [priceFilter, setPriceFilter] = useState('all'); // 'all' | 'con' | 'sin'
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [filterGenericos, setFilterGenericos] = useState(false);
  const [filterBolsas, setFilterBolsas] = useState(false);
  const [filterAgotados, setFilterAgotados] = useState(false);
  const [filterWithoutMovement, setFilterWithoutMovement] = useState(false);
  const [filterOnlyCombos, setFilterOnlyCombos] = useState(false);
  const [withoutMovementData, setWithoutMovementData] = useState(null);
  const [loadingWM, setLoadingWM] = useState(false);

  const withoutMovementIds = useMemo(
    () => withoutMovementData ? new Set(withoutMovementData.products.map(p => p._id)) : new Set(),
    [withoutMovementData]
  );

  // Búsqueda avanzada + filtros, todo en cliente (los productos se traen completos).
  // Busca por nombre, SKU, descripción, proveedor, categoría y envase; un término
  // numérico también coincide con precio venta/compra, kilo, stock o kilos por bolsa.
  const displayProducts = useMemo(() => {
    const terms = searchTerm.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const min = parseFloat(minPrice);
    const max = parseFloat(maxPrice);
    const hasPrice = (p) => (Number(p.precioCompra) || 0) > 0 || (Number(p.precioVenta) || 0) > 0;
    const textOf = (p) => [
      p.nombre, p.sku, p.descripcion, p.proveedor, p.aspectoBolsa, p.categoria?.nombre
    ].filter(Boolean).join(' ').toLowerCase();
    const termToNumber = (t) => {
      const raw = t.replace(/[^0-9.,-]/g, '');
      if (!raw) return null;
      const n = Number(raw.replace(/([.,])(?=\d{3}(?:[.,]|$))/g, '').replace(',', '.'));
      return Number.isFinite(n) ? n : null;
    };

    const filtered = products.filter((p) => {
      if (filterOnlyCombos && !p.esCombo) return false;
      if (filterWithoutMovement && !withoutMovementIds.has(p._id)) return false;
      if (selectedCategory !== 'all' && p.categoria?._id !== selectedCategory) return false;
      if (filterGenericos && !p.esGenerico) return false;
      if (filterBolsas && !p.esBolsaAlimento) return false;
      if (filterAgotados && Number(p.stock) > 0) return false;
      if (priceFilter === 'con' && !hasPrice(p)) return false;
      if (priceFilter === 'sin' && hasPrice(p)) return false;
      if (Number.isFinite(min) && Number(p.precioVenta) < min) return false;
      if (Number.isFinite(max) && Number(p.precioVenta) > max) return false;
      return true;
    });

    if (terms.length === 0) return filtered;

    const numericFields = ['precioVenta', 'precioCompra', 'precioKilo', 'stock', 'kilosPorBolsa'];
    const scored = filtered.map((p) => {
      const text = textOf(p);
      let score = 0;
      for (const t of terms) {
        if (text.includes(t)) { score += 1; continue; }
        const num = termToNumber(t);
        if (num !== null && numericFields.some((f) => Number(p[f]) === num)) score += 1;
      }
      return { p, score };
    });
    return scored
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || a.p.nombre.localeCompare(b.p.nombre, 'es'))
      .map((x) => x.p);
  }, [products, searchTerm, selectedCategory, priceFilter, minPrice, maxPrice,
      filterGenericos, filterBolsas, filterAgotados, filterWithoutMovement, filterOnlyCombos, withoutMovementIds]);

  // Paginación de la lista
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(24);
  const totalPages = pageSize > 0 ? Math.max(1, Math.ceil(displayProducts.length / pageSize)) : 1;
  const visibleProducts = useMemo(() =>
    pageSize > 0 ? displayProducts.slice((page - 1) * pageSize, page * pageSize) : displayProducts,
    [displayProducts, page, pageSize]
  );

  useEffect(() => {
    setPage(1);
  }, [searchTerm, selectedCategory, priceFilter, minPrice, maxPrice,
      filterGenericos, filterBolsas, filterAgotados, filterOnlyCombos, filterWithoutMovement, pageSize]);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    nombre: '', descripcion: '', sku: '', categoria: '', precioCompra: 0, precioVenta: 0, 
    stock: 0, stockMinimo: 5, unidadMedida: 'unidad', proveedor: '', imagen: '',
    esGenerico: false, esBolsaAlimento: false, kilosPorBolsa: '', precioKilo: '', margenSuelto: 42,
    notasIA: '', aspectoBolsa: '', mostrarEnCatalogo: true
  });

  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [stockFormData, setStockFormData] = useState({ tipo: 'entrada', cantidad: '', motivo: '' });
  const [stockProduct, setStockProduct] = useState(null);

  // Combo Manual
  const [isComboModalOpen, setIsComboModalOpen] = useState(false);
  const [comboForm, setComboForm] = useState({
    nombre: '',
    descripcion: '',
    sku: '',
    categoria: '',
    descuentoPorcentaje: 10,
    items: [], // [{productoId, cantidad}]
    imagen: ''
  });
  const [comboSearch, setComboSearch] = useState('');
  const [comboLoading, setComboLoading] = useState(false);

  // Selección masiva
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkAction, setBulkAction] = useState('');
  const [bulkValue, setBulkValue] = useState('');
  const [showBulkValueInput, setShowBulkValueInput] = useState(false);
  const [loadingBulk, setLoadingBulk] = useState(false);
  const [margenDefecto, setMargenDefecto] = useState(42);

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    api.get('/system-config')
      .then(res => {
        const c = res.data?.config;
        if (c && c.margenSueltoDefecto) setMargenDefecto(c.margenSueltoDefecto);
      })
      .catch(() => {});
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await api.get('/categories');
      setCategories(res.data);
      if (res.data.length > 0) {
        setFormData(prev => ({ ...prev, categoria: res.data[0]._id }));
      }
    } catch (error) {
      console.error(error);
    }
  };

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/products');
      setProducts(res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleMarginChange = (e) => {
    const margin = parseFloat(e.target.value) || 0;
    const compra = parseFloat(formData.precioCompra) || 0;
    const newVenta = compra * (1 + (margin / 100));
    setFormData({ ...formData, precioVenta: parseFloat(newVenta.toFixed(2)) });
  };

  const syncKiloFields = (fd, changed) => {
    const kilos = parseFloat(fd.kilosPorBolsa) || 0;
    const venta = parseFloat(fd.precioVenta) || 0;
    const margen = parseFloat(fd.margenSuelto) || 0;
    const pk = parseFloat(fd.precioKilo) || 0;
    const next = { ...fd };

    if (changed === 'margenSuelto' || changed === 'precioVenta' || changed === 'kilosPorBolsa') {
      if (kilos > 0 && venta > 0) {
        const derived = (venta / kilos) * (1 + margen / 100);
        next.precioKilo = parseFloat(derived.toFixed(2));
      }
    } else if (changed === 'precioKilo') {
      if (kilos > 0 && venta > 0 && pk > 0) {
        const derived = ((pk * kilos) / venta - 1) * 100;
        next.margenSuelto = Math.max(0, Math.round(derived));
      }
    }
    return next;
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    const next = { ...formData, [name]: type === 'checkbox' ? checked : value };
    if (name === 'margenSuelto' || name === 'precioKilo' || name === 'kilosPorBolsa' || name === 'precioVenta') {
      return setFormData(syncKiloFields(next, name));
    }
    setFormData(next);
  };

  const openNewModal = () => {
    setEditingId(null);
    setFormData({
      nombre: '', descripcion: '', sku: '', categoria: categories[0]?._id || '', 
      precioCompra: 0, precioVenta: 0, stock: 0, stockMinimo: 5, 
      unidadMedida: 'unidad', proveedor: '', imagen: '',
      esGenerico: false, esBolsaAlimento: false, kilosPorBolsa: '', precioKilo: '', margenSuelto: margenDefecto,
      notasIA: '', aspectoBolsa: '', mostrarEnCatalogo: true
    });
    setIsModalOpen(true);
  };

  const openEditModal = useCallback((p) => {
    setEditingId(p._id);
    setFormData({
      nombre: p.nombre, descripcion: p.descripcion || '', sku: p.sku, categoria: p.categoria._id, 
      precioCompra: p.precioCompra, precioVenta: p.precioVenta, 
      stock: p.stock, stockMinimo: p.stockMinimo, 
      unidadMedida: p.unidadMedida, proveedor: p.proveedor || '', imagen: p.imagen || '',
      esGenerico: p.esGenerico || false, esBolsaAlimento: p.esBolsaAlimento || false, 
      kilosPorBolsa: p.kilosPorBolsa || '', precioKilo: p.precioKilo || '', margenSuelto: p.margenSuelto || 42,
      notasIA: p.notasIA || '', aspectoBolsa: p.aspectoBolsa || '',
      mostrarEnCatalogo: p.mostrarEnCatalogo !== false
    });
    setIsModalOpen(true);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/products/${editingId}`, formData);
        toast.success('Producto actualizado');
      } else {
        await api.post('/products', formData);
        toast.success('Producto creado');
      }
      setIsModalOpen(false);
      fetchProducts();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al guardar producto');
    }
  };

  const [loadingDesc, setLoadingDesc] = useState(false);
  const [generandoEtiquetas, setGenerandoEtiquetas] = useState(false);

  const handleGenerarEtiquetas = async () => {
    try {
      setGenerandoEtiquetas(true);
      const { data } = await api.get('/products');
      const ok = generarEtiquetasPrecios(data);
      if (ok) toast.success('Etiquetas generadas');
      else toast.error('No hay productos con precio para generar etiquetas');
    } catch {
      toast.error('No se pudieron generar las etiquetas');
    } finally {
      setGenerandoEtiquetas(false);
    }
  };

  const handleImprimirEtiqueta = (p) => {
    const safe = String(p.sku || p.nombre || 'producto').replace(/[^a-zA-Z0-9-_]/g, '_').slice(0, 40);
    const ok = generarEtiquetasPrecios([p], `etiqueta-${safe}.pdf`);
    if (!ok) toast.error('El producto no tiene precio para generar la etiqueta');
  };

  const handleGenerateDescription = async () => {
    const nombre = formData.nombre.trim();
    if (!nombre) return toast.error('Escribí el nombre del producto primero');
    setLoadingDesc(true);
    try {
      const { data } = await api.post('/recommendations/generate-description', {
        nombre,
        notas: formData.notasIA,
      });
      setFormData((prev) => ({ ...prev, descripcion: data.descripcion }));
      toast.success('Descripción generada');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al generar descripción');
    } finally {
      setLoadingDesc(false);
    }
  };

  const handleDelete = useCallback(async (id) => {
    if (window.confirm('¿Estás seguro de eliminar este producto?')) {
      try {
        await api.delete(`/products/${id}`);
        toast.success('Producto eliminado');
        fetchProducts();
      } catch {
        toast.error('Error al eliminar');
      }
    }
  }, [fetchProducts]);

  const toggleCatalogo = useCallback(async (p) => {
    const nuevo = p.mostrarEnCatalogo === false;
    try {
      await api.put(`/products/${p._id}`, { mostrarEnCatalogo: nuevo });
      toast.success(nuevo ? 'Producto visible en el catálogo online' : 'Producto oculto del catálogo online');
      fetchProducts();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al cambiar visibilidad de catálogo');
    }
  }, [fetchProducts]);

  const openStockModal = useCallback((p) => {
    setStockProduct(p);
    setStockFormData({ tipo: 'entrada', cantidad: '', motivo: '' });
    setIsStockModalOpen(true);
  }, []);

  const handleStockSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/products/${stockProduct._id}/stock`, stockFormData);
      toast.success('Stock ajustado exitosamente');
      setIsStockModalOpen(false);
      fetchProducts();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al ajustar stock');
    }
  };

  const quickAdjustStock = useCallback(async (product, amount) => {
    if (product.stock + amount < 0) return toast.error('El stock no puede ser negativo');
    
    try {
      const tipo = amount > 0 ? 'entrada' : 'salida';
      await api.patch(`/products/${product._id}/stock`, {
        tipo,
        cantidad: Math.abs(amount),
        motivo: 'Ajuste rápido'
      });
      toast.success('Stock actualizado');
      fetchProducts();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al actualizar stock');
    }
  }, [fetchProducts]);

  const [exporting, setExporting] = useState(false);

  const exportToExcel = async (conPrecio = false) => {
    setExporting(true);
    try {
      const res = await exportProductsToExcel({ conPrecio });
      toast.success(`${res.conPrecio ? 'Excel con precios' : 'Excel completo'}: ${res.total} productos en ${res.grupos.length} categorías`);
    } catch (error) {
      toast.error(error?.response?.data?.message || error?.message || 'Error al exportar Excel');
    } finally {
      setExporting(false);
    }
  };

  const exportPreciosVenta = async () => {
    setExporting(true);
    try {
      const res = await exportPreciosVentaExcel();
      toast.success(`Precios de venta exportados: ${res.total} productos`);
    } catch (error) {
      toast.error(error?.response?.data?.message || error?.message || 'Error al exportar precios de venta');
    } finally {
      setExporting(false);
    }
  };

  // ── Selección masiva ──────────────────────────────────────────
  const toggleSelect = useCallback((id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }, []);

  const toggleSelectAll = useCallback(() => {
    if (selectedIds.length === displayProducts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(displayProducts.map(p => p._id));
    }
  }, [selectedIds, displayProducts]);

  const BULK_ACTIONS = [
    { value: 'eliminar',           label: '🗑️  Eliminar seleccionados',         needsValue: false },
    { value: 'limpiar_stock',      label: '📦  Limpiar stock (poner en 0)',     needsValue: false },
    { value: 'agregar_stock',      label: '➕  Agregar unidades de stock',    needsValue: true, placeholder: 'Cantidad a agregar', type: 'number' },
    { value: 'aplicar_margen_venta', label: '📈  Subir precio venta en %',     needsValue: true, placeholder: 'Ej: 5 (para +5%)', type: 'number' },
    { value: 'aplicar_margen_costo', label: '🔄  Recalcular precio desde costo en %', needsValue: true, placeholder: 'Ej: 42 (costo + 42%)', type: 'number' },
    { value: 'mostrar_en_catalogo', label: '👁️  Mostrar en catálogo online',  needsValue: false },
    { value: 'ocultar_del_catalogo', label: '🚫  Ocultar del catálogo online', needsValue: false },
  ];

  const handleBulkActionChange = (e) => {
    const a = e.target.value;
    setBulkAction(a);
    setBulkValue('');
    const found = BULK_ACTIONS.find(x => x.value === a);
    setShowBulkValueInput(found?.needsValue || false);
  };

  const handleBulkExecute = async () => {
    if (!bulkAction) return toast.error('Seleccioná una acción');
    if (selectedIds.length === 0) return toast.error('No hay productos seleccionados');

    const accionInfo = BULK_ACTIONS.find(x => x.value === bulkAction);
    if (accionInfo?.needsValue && !bulkValue) return toast.error('Ingresá un valor para esta acción');

    const confirmMsg = `¿Ejecutar "${accionInfo?.label}" sobre ${selectedIds.length} productos?`;
    if (!window.confirm(confirmMsg)) return;

    setLoadingBulk(true);
    try {
      const res = await api.post('/products/bulk-action', {
        ids: selectedIds,
        accion: bulkAction,
        valor: bulkValue
      });
      toast.success(res.data.message);
      setSelectedIds([]);
      setBulkAction('');
      setBulkValue('');
      setShowBulkValueInput(false);
      fetchProducts();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al ejecutar acción masiva');
    } finally {
      setLoadingBulk(false);
    setLoadingBulk(false);
    }
  };

  // ── Combo Manual ────────────────────────────────────────────────
  const openComboModal = () => {
    setComboForm({
      nombre: '',
      descripcion: '',
      sku: '',
      categoria: '', // Se auto-asigna al crear (categoría del primer item)
      descuentoPorcentaje: 10,
      items: [],
      imagen: ''
    });
    setComboSearch('');
    setIsComboModalOpen(true);
  };

  const addComboItem = (product) => {
    setComboForm(prev => {
      const exist = prev.items.find(i => i.productoId === product._id);
      if (exist) {
        return {
          ...prev,
          items: prev.items.map(i => i.productoId === product._id ? { ...i, cantidad: i.cantidad + 1 } : i)
        };
      }
      return { ...prev, items: [...prev.items, { productoId: product._id, cantidad: 1 }] };
    });
  };

  const changeComboCantidad = (productoId, delta) => {
    setComboForm(prev => ({
      ...prev,
      items: prev.items
        .map(i => i.productoId === productoId ? { ...i, cantidad: Math.max(0, i.cantidad + delta) } : i)
        .filter(i => i.cantidad > 0)
    }));
  };

  const removeComboItem = (index) => {
    setComboForm(prev => ({ ...prev, items: prev.items.filter((_, i) => i !== index) }));
  };

  const handleComboSubmit = async (e) => {
    e.preventDefault();
    if (comboForm.items.reduce((s, i) => s + i.cantidad, 0) < 2) return toast.error('Mínimo 2 unidades para un combo');
    if (!comboForm.nombre.trim()) return toast.error('Nombre requerido');

    setComboLoading(true);
    try {
      const items = comboForm.items.map(i => ({
        producto: i.productoId,
        cantidad: i.cantidad
      }));
      const res = await api.post('/ai-features/crear-combo', {
        nombre: comboForm.nombre,
        descripcion: comboForm.descripcion,
        items,
        descuentoPorcentaje: comboForm.descuentoPorcentaje,
      });
      toast.success(`✅ ${res.data.combo.nombre} creado - Margen: ${res.data.stats.margenPorcentaje}%`);
      setIsComboModalOpen(false);
      fetchProducts();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al crear combo');
    } finally {
      setComboLoading(false);
    }
  };

  const filteredComboProducts = products.filter(p =>
    p.nombre.toLowerCase().includes(comboSearch.toLowerCase()) ||
    p.sku.toLowerCase().includes(comboSearch.toLowerCase())
  );

  return (
    <div className="space-y-4 h-full flex flex-col">
      {/* Header */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
            <Package size={18} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-bold text-textLight tracking-tight">Productos</h2>
              {!loading && (
                <span className="text-[10px] font-bold text-primary bg-primary/10 border border-primary/20 px-1.5 py-0.5 rounded-full tabular-nums">
                  {displayProducts.length}
                </span>
              )}
            </div>
            <p className="text-textMuted text-xs mt-0.5">Gestión de inventario, precios y catálogo</p>
          </div>
          <button
            onClick={async () => {
              if (filterWithoutMovement) { setFilterWithoutMovement(false); return; }
              if (!withoutMovementData) {
                setLoadingWM(true);
                try {
                  const { data } = await api.get('/products/without-movement?months=3');
                  setWithoutMovementData(data);
                } catch {
                  toast.error('Error al cargar');
                  return;
                } finally {
                  setLoadingWM(false);
                }
              }
              setFilterWithoutMovement(true);
            }}
            className={`ml-1 self-center px-2.5 py-1.5 rounded-lg text-[10px] font-bold tracking-wide whitespace-nowrap transition-all border ${
              filterWithoutMovement
                ? 'bg-red-500/20 border-red-500/50 text-red-300'
                : 'bg-white/[0.03] border-line text-stone-500 hover:text-red-400 hover:border-red-500/40'
            }`}
            title="Ver productos sin ventas en los últimos 3 meses"
          >
            {loadingWM ? (
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 border-2 border-red-400/30 border-t-red-400 rounded-full animate-spin" /> CARGANDO</span>
            ) : (
              'Sin ventas'
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 w-full xl:w-auto">
          <button
            onClick={() => exportToExcel(false)}
            disabled={exporting}
            className="bg-white/[0.03] hover:bg-white/[0.06] text-textMuted hover:text-textLight px-2.5 py-2 rounded-lg transition-colors flex items-center gap-1.5 border border-line text-[11px] font-semibold whitespace-nowrap disabled:opacity-50"
            title="Exportar todos los productos a Excel (una hoja por categoría)"
          >
            <Download size={14} className="text-emerald-400" />
            <span className="hidden md:inline">{exporting ? 'Generando...' : 'Excel completo'}</span>
          </button>
          <button
            onClick={() => exportToExcel(true)}
            disabled={exporting}
            className="bg-white/[0.03] hover:bg-white/[0.06] text-textMuted hover:text-textLight px-2.5 py-2 rounded-lg transition-colors flex items-center gap-1.5 border border-line text-[11px] font-semibold whitespace-nowrap disabled:opacity-50"
            title="Exportar solo productos con precio"
          >
            <Download size={14} className="text-emerald-400/70" />
            <span className="hidden md:inline">{exporting ? 'Generando...' : 'Con precios'}</span>
          </button>
          <button
            onClick={exportPreciosVenta}
            disabled={exporting}
            className="bg-white/[0.03] hover:bg-white/[0.06] text-textMuted hover:text-textLight px-2.5 py-2 rounded-lg transition-colors flex items-center gap-1.5 border border-line text-[11px] font-semibold whitespace-nowrap disabled:opacity-50"
            title="Exportar lista plana de precios de venta"
          >
            <Download size={14} className="text-sky-400/80" />
            <span className="hidden md:inline">{exporting ? 'Generando...' : 'Precios'}</span>
          </button>
          <button
            onClick={() => setFilterOnlyCombos(!filterOnlyCombos)}
            className={`px-2.5 py-2 rounded-lg text-[11px] font-semibold transition-colors flex items-center gap-1.5 border whitespace-nowrap ${
              filterOnlyCombos
                ? 'bg-purple-500/15 text-purple-300 border-purple-500/40'
                : 'bg-white/[0.03] text-textMuted border-line hover:text-textLight hover:bg-white/[0.06]'
            }`}
            title="Filtrar solo combos"
          >
            <Puzzle size={14} />
            <span className="hidden md:inline">Combos</span>
          </button>
          <button
            onClick={handleGenerarEtiquetas}
            disabled={generandoEtiquetas || products.length === 0}
            className="bg-white/[0.03] hover:bg-white/[0.06] text-textMuted hover:text-textLight px-2.5 py-2 rounded-lg transition-colors flex items-center gap-1.5 border border-line text-[11px] font-semibold whitespace-nowrap disabled:opacity-50"
            title="Generar PDF con etiquetas de precios"
          >
            {generandoEtiquetas ? <Loader size={14} className="animate-spin" /> : <Printer size={14} className="text-primary/80" />}
            <span className="hidden md:inline">Etiquetas</span>
          </button>

          {user?.rol === 'admin' && (
            <>
              <button
                onClick={openComboModal}
                className="bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 px-2.5 py-2 rounded-lg transition-colors flex items-center gap-1.5 border border-purple-500/30 text-[11px] font-semibold whitespace-nowrap"
              >
                <Puzzle size={14} />
                <span className="hidden sm:inline">Crear combo</span>
              </button>
              <button
                onClick={openNewModal}
                className="bg-gradient-to-r from-primary to-primaryDark hover:brightness-110 text-white px-3 py-2 rounded-lg transition-all flex items-center gap-1.5 shadow-[0_10px_24px_-14px_rgba(249,115,22,0.8)] text-[11px] font-bold whitespace-nowrap"
              >
                <PlusCircle size={15} />
                Nuevo producto
              </button>
            </>
          )}
        </div>
      </div>

      {/* Buscador y filtros */}
      <div className="bg-surface p-3 rounded-2xl border border-line/80 shadow-card shrink-0 space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center">
          <div className="relative flex-1 w-full max-w-lg">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" size={16} />
            <input
              type="text"
              placeholder="Buscar por nombre, SKU, descripción, proveedor o precio..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-background/70 border border-line rounded-xl pl-9 pr-4 py-2 text-textLight placeholder:text-stone-500 focus:ring-2 focus:ring-primary/20 focus:border-primary/60 focus:outline-none transition-all"
            />
          </div>

          {/* Acciones Masivas - visible cuando hay selección */}
          {selectedIds.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-bold text-primary bg-primary/10 border border-primary/20 px-2 py-1 rounded-lg">{selectedIds.length} sel.</span>
              <select
                value={bulkAction}
                onChange={handleBulkActionChange}
                className="bg-background/70 border border-line rounded-lg px-2.5 py-1.5 text-[11px] text-textLight focus:outline-none focus:border-primary/60"
              >
                <option value="">-- Acción masiva --</option>
                {BULK_ACTIONS.map(a => (
                  <option key={a.value} value={a.value}>{a.label}</option>
                ))}
              </select>
              {showBulkValueInput && (
                <input
                  type="number"
                  value={bulkValue}
                  onChange={(e) => setBulkValue(e.target.value)}
                  placeholder={BULK_ACTIONS.find(x => x.value === bulkAction)?.placeholder || 'Valor'}
                  className="w-28 bg-background/70 border border-line rounded-lg px-2.5 py-1.5 text-[11px] text-textLight focus:outline-none focus:border-primary/60"
                />
              )}
              <button
                onClick={handleBulkExecute}
                disabled={!bulkAction || loadingBulk}
                className="bg-primary hover:bg-primaryDark disabled:opacity-40 text-white px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all flex items-center"
              >
                {loadingBulk ? (
                  <>
                    <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin mr-1.5"></div>
                    Aplicando...
                  </>
                ) : 'Aplicar'}
              </button>
              <button
                onClick={() => { setSelectedIds([]); setBulkAction(''); setBulkValue(''); setShowBulkValueInput(false); }}
                className="text-stone-500 hover:text-textLight p-1"
              ><X size={15}/></button>
            </div>
          )}
        </div>

        {/* Filtros de Categoría */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 custom-scrollbar">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-all border ${
              selectedCategory === 'all'
                ? 'bg-primary border-primary text-white shadow-[0_6px_16px_-8px_rgba(249,115,22,0.8)]'
                : 'bg-white/[0.03] border-line text-textMuted hover:border-stone-600 hover:text-textLight'
            }`}
          >
            Todas
          </button>
          {categories.map(cat => (
            <button
              key={cat._id}
              onClick={() => setSelectedCategory(cat._id)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-all border ${
                selectedCategory === cat._id
                  ? 'text-white'
                  : 'bg-white/[0.03] border-line text-textMuted hover:border-stone-600 hover:text-textLight'
              }`}
              style={selectedCategory === cat._id ? { backgroundColor: cat.color, borderColor: cat.color } : {}}
            >
              {cat.nombre}
            </button>
          ))}
        </div>

        {/* Filtros avanzados */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[9px] uppercase font-bold text-stone-500 tracking-[0.14em] mr-0.5">Precio</span>
          {[
            { v: 'all', label: 'Todos' },
            { v: 'con', label: 'Con precio' },
            { v: 'sin', label: 'Sin precio' },
          ].map((o) => (
            <button
              key={o.v}
              onClick={() => setPriceFilter(o.v)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-all ${
                priceFilter === o.v
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                  : 'bg-white/[0.03] border-line text-textMuted hover:border-stone-600 hover:text-textLight'
              }`}
            >
              {o.label}
            </button>
          ))}
          <div className="flex items-center gap-1 bg-white/[0.03] border border-line rounded-lg px-2 py-1">
            <span className="text-[10px] font-bold text-stone-500">$</span>
            <input
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="Min"
              inputMode="decimal"
              className="w-14 bg-transparent text-[11px] text-textLight focus:outline-none placeholder:text-stone-600"
            />
            <span className="text-stone-600 text-[10px]">–</span>
            <input
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Max"
              inputMode="decimal"
              className="w-14 bg-transparent text-[11px] text-textLight focus:outline-none placeholder:text-stone-600"
            />
          </div>
          <span className="w-px h-4 bg-line mx-1 hidden sm:block" />
          {[
            { key: 'gen', on: filterGenericos, set: setFilterGenericos, label: 'Genéricos' },
            { key: 'bolsa', on: filterBolsas, set: setFilterBolsas, label: 'Bolsas' },
            { key: 'agotado', on: filterAgotados, set: setFilterAgotados, label: 'Agotados' },
          ].map((f) => (
            <button
              key={f.key}
              onClick={() => f.set(!f.on)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-all ${
                f.on
                  ? 'bg-primary/15 text-primary border-primary/40'
                  : 'bg-white/[0.03] border-line text-textMuted hover:border-stone-600 hover:text-textLight'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {filterWithoutMovement && (
          <div className="flex items-center gap-2 px-1 text-[11px] text-red-400">
            <span>Mostrando solo productos sin movimiento ({withoutMovementData?.total || displayProducts.length})</span>
            <button onClick={() => setFilterWithoutMovement(false)} className="hover:text-white transition-colors"><X size={13} /></button>
          </div>
        )}
      </div>

      <div className="flex-1 bg-surface border border-line/80 rounded-2xl overflow-hidden flex flex-col shadow-card min-h-0">
        <div className="hidden md:block overflow-x-auto flex-1 custom-scrollbar">
          <table className="w-full text-left text-[13px] text-textLight">
            <thead className="text-[9px] text-stone-500 uppercase bg-surface border-b border-line sticky top-0 z-10">
              <tr>
                <th className="pl-4 pr-1 py-2.5 w-8">
                  <button onClick={toggleSelectAll} className="text-stone-500 hover:text-primary transition-colors">
                    {selectedIds.length === displayProducts.length && displayProducts.length > 0
                      ? <CheckSquare size={15} className="text-primary" />
                      : <Square size={15} />}
                  </button>
                </th>
                <th className="px-3 py-2.5 font-semibold tracking-[0.12em]">Producto</th>
                <th className="px-3 py-2.5 font-semibold tracking-[0.12em]">SKU</th>
                <th className="px-3 py-2.5 font-semibold tracking-[0.12em]">Categoría</th>
                <th className="px-3 py-2.5 font-semibold tracking-[0.12em]">Stock</th>
                <th className="px-3 py-2.5 font-semibold tracking-[0.12em] text-right">Compra</th>
                <th className="px-3 py-2.5 font-semibold tracking-[0.12em] text-right">Venta</th>
                <th className="px-3 py-2.5 font-semibold tracking-[0.12em] text-right">P. kilo</th>
                <th className="px-3 py-2.5 font-semibold tracking-[0.12em] text-right">Margen</th>
                <th className="px-3 py-2.5 font-semibold tracking-[0.12em] text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60">
              {loading ? (
                <tr><td colSpan="10" className="text-center py-10"><div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div></td></tr>
              ) : displayProducts.length === 0 ? (
                <tr><td colSpan="10" className="text-center py-10 text-textMuted">{filterWithoutMovement ? 'No hay productos sin movimiento en esta categoría.' : 'No se encontraron productos.'}</td></tr>
) : (
                visibleProducts.map((p) => (
                   <ProductTableRow
                     key={p._id}
                     p={p}
                     isSelected={selectedIds.includes(p._id)}
                     isAdmin={user?.rol === 'admin'}
                     onToggleSelect={toggleSelect}
                     onQuickAdjust={quickAdjustStock}
                     onOpenStock={openStockModal}
onOpenEdit={openEditModal}
                      onDelete={handleDelete}
                      onToggleCatalogo={toggleCatalogo}
                      onPrint={handleImprimirEtiqueta}
                    />
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile - Tarjetas de Producto */}
        <div className="md:hidden flex-1 overflow-y-auto custom-scrollbar divide-y divide-line/60">
          {loading ? (
            <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div></div>
          ) : displayProducts.length === 0 ? (
            <div className="px-4 py-12 text-center text-textMuted">
              {filterWithoutMovement ? 'No hay productos sin movimiento en esta categoría.' : 'No se encontraron productos.'}
            </div>
          ) : (
            visibleProducts.map((p) => (
              <ProductCardRow
                key={p._id}
                p={p}
                isSelected={selectedIds.includes(p._id)}
                isAdmin={user?.rol === 'admin'}
                onToggleSelect={toggleSelect}
                onQuickAdjust={quickAdjustStock}
                onOpenStock={openStockModal}
                onOpenEdit={openEditModal}
                onDelete={handleDelete}
                onToggleCatalogo={toggleCatalogo}
                onPrint={handleImprimirEtiqueta}
              />
            ))
          )}
        </div>

        {/* Paginación */}
        {displayProducts.length > 0 && (
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-t border-line/70 bg-white/[0.02]">
            <p className="text-[10px] text-stone-500 tabular-nums">
              {pageSize > 0
                ? `${Math.min((page - 1) * pageSize + 1, displayProducts.length)}–${Math.min(page * pageSize, displayProducts.length)} de ${displayProducts.length}`
                : `${displayProducts.length} productos`}
            </p>
            <div className="flex items-center gap-1.5">
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="bg-background/70 border border-line rounded-lg px-2 py-1 text-[10px] text-textMuted focus:ring-1 focus:ring-primary/40 focus:outline-none"
              >
                <option value="12">12 por página</option>
                <option value="24">24 por página</option>
                <option value="48">48 por página</option>
                <option value="0">Ver todos</option>
              </select>
              {totalPages > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1}
                    className="w-7 h-7 flex items-center justify-center rounded-lg border border-line bg-white/[0.03] text-stone-500 hover:text-textLight hover:border-stone-600 transition-colors disabled:opacity-40"
                  ><ChevronDown size={13} className="rotate-90" /></button>
                  <span className="text-[10px] text-stone-500 min-w-[2.5rem] text-center tabular-nums">{page} / {totalPages}</span>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page >= totalPages}
                    className="w-7 h-7 flex items-center justify-center rounded-lg border border-line bg-white/[0.03] text-stone-500 hover:text-textLight hover:border-stone-600 transition-colors disabled:opacity-40"
                  ><ChevronDown size={13} className="-rotate-90" /></button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-surface w-full max-w-2xl rounded-t-2xl md:rounded-2xl border border-line shadow-2xl flex flex-col max-h-[92dvh] md:max-h-[90vh]">
            <div className="flex justify-between items-center p-6 border-b border-line/70">
              <h3 className="text-xl font-bold text-textLight">{editingId ? 'Editar Producto' : 'Nuevo Producto'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-textMuted hover:text-textLight"><X size={24} /></button>
            </div>
            
            <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
               <form id="productForm" onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-textMuted mb-2">Nombre del Producto</label>
                    <input required name="nombre" value={formData.nombre} onChange={handleInputChange} type="text" className="w-full bg-background border border-line rounded-lg px-4 py-2 text-textLight focus:ring-1 focus:ring-primary focus:outline-none" />
                 </div>
                 
<div>
                     <label className="block text-sm font-medium text-textMuted mb-2">SKU / Código</label>
                     <input name="sku" value={formData.sku} onChange={handleInputChange} type="text" placeholder="Auto si vacío" className="w-full bg-background border border-line rounded-lg px-4 py-2 text-textLight focus:ring-1 focus:ring-primary focus:outline-none" />
                     <p className="text-[10px] text-textMuted mt-1">Si lo dejás vacío, se genera automáticamente</p>
                  </div>

                 <div>
                    <label className="block text-sm font-medium text-textMuted mb-2">Categoría</label>
                    <select required name="categoria" value={formData.categoria} onChange={handleInputChange} className="w-full bg-background border border-line rounded-lg px-4 py-2 text-textLight focus:ring-1 focus:ring-primary focus:outline-none">
                       {categories.map(c => <option key={c._id} value={c._id}>{c.nombre}</option>)}
                    </select>
                 </div>

                 <div className="md:col-span-2 border border-line p-4 rounded-xl space-y-4">
                    <h4 className="text-sm font-bold text-textLight">Configuración de Tienda de Mascotas</h4>
                    <div className="flex flex-col gap-3">
                       <label className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" name="esGenerico" checked={formData.esGenerico} onChange={handleInputChange} className="w-4 h-4 text-primary bg-stone-800 border-stone-600 rounded focus:ring-primary" />
                          <span className="text-sm text-textMuted">Es un producto genérico (Preguntar precio en el momento de la venta)</span>
                       </label>

                       <label className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" name="esBolsaAlimento" checked={formData.esBolsaAlimento} onChange={handleInputChange} className="w-4 h-4 text-primary bg-stone-800 border-stone-600 rounded focus:ring-primary" />
                          <span className="text-sm text-textMuted">Es bolsa de alimento fraccionable (Se puede vender suelto)</span>
                       </label>

                       <label className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" name="mostrarEnCatalogo" checked={formData.mostrarEnCatalogo !== false} onChange={handleInputChange} className="w-4 h-4 text-primary bg-stone-800 border-stone-600 rounded focus:ring-primary" />
                          <span className="text-sm text-textMuted">Mostrar en el catálogo online <span className="text-textMuted/60">(desmarcar para ocultarlo a los clientes web)</span></span>
                       </label>
                    </div>

                    <div>
                       <label className="block text-xs font-medium text-textMuted mb-1">Aspecto / Referencia del envase (para identificación en el punto de venta)</label>
                       <input type="text" name="aspectoBolsa" value={formData.aspectoBolsa} onChange={handleInputChange} placeholder="Ej: Bolsa ROJA con perro Golden, lata azul, sobre NARANJA..." className="w-full bg-background border border-line rounded-lg px-3 py-2 text-textLight focus:ring-1 focus:ring-primary focus:outline-none text-sm" />
                       <p className="text-[10px] text-textMuted mt-1">Se muestra en el POS al seleccionar el producto para reconocer qué envase vendiste.</p>
                    </div>

                    {formData.esBolsaAlimento && (
                       <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4 bg-stone-800/30 p-3 rounded-lg border border-line/70">
                          <div>
                             <label className="block text-xs font-medium text-textMuted mb-1">Kilos totales de la bolsa</label>
                             <input required type="number" step="0.1" min="0.1" name="kilosPorBolsa" value={formData.kilosPorBolsa} onChange={handleInputChange} className="w-full bg-background border border-line rounded-lg px-3 py-1.5 text-textLight focus:ring-1 focus:ring-primary focus:outline-none text-sm" />
                          </div>
                          <div>
                             <label className="block text-xs font-medium text-primary mb-1">Precio por Kilo ($) <span className="text-textMuted">· exacto</span></label>
                             <input type="number" min="0" step="0.01" name="precioKilo" value={formData.precioKilo} onChange={handleInputChange} placeholder="Ej: 8500" className="w-full bg-background border border-line rounded-lg px-3 py-1.5 text-textLight focus:ring-1 focus:ring-primary focus:outline-none text-sm" />
                             {formData.precioKilo && formData.kilosPorBolsa && (
                                <p className="text-[10px] text-textMuted mt-1">Bolsa ≈ {formatCurrency(Number(formData.precioKilo) * Number(formData.kilosPorBolsa))}</p>
                              )}
                          </div>
                          <div>
                             <label className="block text-xs font-medium text-textMuted mb-1">Margen Venta Suelta (+%)</label>
                             <input required type="number" step="1" name="margenSuelto" value={formData.margenSuelto} onChange={handleInputChange} className="w-full bg-background border border-line rounded-lg px-3 py-1.5 text-textLight focus:ring-1 focus:ring-primary focus:outline-none text-sm" />
                          </div>
                       </div>
                    )}
                 </div>

                 <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-6 bg-stone-800/30 p-4 rounded-xl border border-line/70">
                     <div>
                        <label className="block text-sm font-medium text-textMuted mb-2">Costo (Precio Compra)</label>
                        <input required min="0" step="0.01" name="precioCompra" value={formData.precioCompra} onChange={handleInputChange} type="number" className="w-full bg-background border border-line rounded-lg px-4 py-2 text-textLight focus:ring-1 focus:ring-primary focus:outline-none" />
                     </div>

                     <div>
                        <label className="block text-sm font-medium text-emerald-400 mb-2">Margen Ganancia (%)</label>
                        <div className="relative">
                           <input 
                              type="number" 
                              step="0.1" 
                              value={calculateMargin(formData.precioCompra, formData.precioVenta) ?? ''}
                              onChange={handleMarginChange} 
                              className="w-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-bold rounded-lg px-4 py-2 focus:ring-1 focus:ring-emerald-500 focus:outline-none" 
                           />
                           <span className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500/50 font-bold">%</span>
                        </div>
                     </div>

                     <div>
                        <label className="block text-sm font-medium text-textMuted mb-2">Precio Venta Final</label>
                        <input required min="0" step="0.01" name="precioVenta" value={formData.precioVenta} onChange={handleInputChange} type="number" className="w-full bg-background border border-line rounded-lg px-4 py-2 text-textLight focus:ring-1 focus:ring-primary focus:outline-none" />
                     </div>
                 </div>

                  <div>
                    <label className="block text-sm font-medium text-textMuted mb-2">
                       {editingId ? 'Stock Actual' : 'Stock Inicial'}
                    </label>
                    <input required min="0" name="stock" value={formData.stock} onChange={handleInputChange} type="number" className="w-full bg-background border border-line rounded-lg px-4 py-2 text-textLight focus:ring-1 focus:ring-primary focus:outline-none" />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-textMuted mb-2">Stock Mínimo</label>
                    <input required min="0" name="stockMinimo" value={formData.stockMinimo} onChange={handleInputChange} type="number" className="w-full bg-background border border-line rounded-lg px-4 py-2 text-textLight focus:ring-1 focus:ring-primary focus:outline-none" />
                  </div>

                  <div className="md:col-span-2 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="block text-sm font-medium text-textMuted">Descripción del producto</label>
                      <button
                        type="button"
                        onClick={handleGenerateDescription}
                        disabled={loadingDesc || !formData.nombre.trim()}
                        className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg bg-gradient-to-r from-primary to-primaryDark hover:from-orange-400 hover:to-primaryDark disabled:opacity-40 text-white transition-all"
                      >
                        {loadingDesc ? <Loader size={12} className="animate-spin" /> : <Sparkles size={12} />}
                        {loadingDesc ? 'Generando...' : 'Generar con IA'}
                      </button>
                    </div>
                    <textarea
                      name="descripcion"
                      value={formData.descripcion}
                      onChange={handleInputChange}
                      rows={3}
                      placeholder="Descripción del producto (se genera con IA o se carga manualmente)..."
                      className="w-full bg-background border border-line rounded-lg px-4 py-2 text-textLight focus:ring-1 focus:ring-primary focus:outline-none resize-none text-sm"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-textMuted mb-2">Notas para IA (opcional)</label>
                    <input
                      name="notasIA"
                      value={formData.notasIA}
                      onChange={handleInputChange}
                      type="text"
                      placeholder="Ej: marca Royal Canin, raza golden, para cachorros..."
                      className="w-full bg-background border border-line rounded-lg px-4 py-2 text-textLight focus:ring-1 focus:ring-primary focus:outline-none text-sm"
                    />
                    <p className="text-[10px] text-textMuted mt-1">Aclaraciones que la IA tendrá en cuenta al generar la descripción</p>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-textMuted mb-2">Imagen del producto (URL)</label>
                    <div className="flex items-start gap-3">
                      <input
                        name="imagen"
                        value={formData.imagen || ''}
                        onChange={handleInputChange}
                        type="text"
                        placeholder="https://ejemplo.com/imagen.jpg"
                        className="flex-1 bg-background border border-line rounded-lg px-4 py-2 text-textLight focus:ring-1 focus:ring-primary focus:outline-none text-sm"
                      />
                      {(formData.imagen || '').trim() !== '' && (
                        <img
                          key={formData.imagen}
                          src={formData.imagen}
                          alt="Vista previa"
                          className="w-16 h-16 rounded-lg object-cover bg-background border border-line shrink-0"
                          onError={(e) => { e.currentTarget.style.display = 'none'; }}
                        />
                      )}
                    </div>
                    <p className="text-[10px] text-textMuted mt-1">Pegá el enlace directo de la imagen (o base64). Si está vacío o falla, el catálogo no muestra nada. El POS no muestra imágenes.</p>
                  </div>

                  {/* Espacio reservado para centrar */}
                </form>
            </div>

            <div className="p-6 border-t border-line/70 flex justify-end gap-3 rounded-b-2xl shrink-0">
               <button onClick={() => setIsModalOpen(false)} className="px-6 py-2 rounded-lg border border-line text-textLight hover:bg-stone-800 transition-colors">Cancelar</button>
               <button type="submit" form="productForm" className="px-6 py-2 rounded-lg bg-primary hover:bg-primaryDark text-white font-semibold transition-colors shadow-lg shadow-primary/20">Guardar</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Ajuste Stock */}
      {isStockModalOpen && stockProduct && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-surface w-full max-w-sm rounded-t-2xl md:rounded-2xl border border-line shadow-2xl flex flex-col">
            <div className="flex justify-between items-center p-6 border-b border-line/70">
              <div>
                 <h3 className="text-xl font-bold text-textLight">Ajustar Stock</h3>
                 <p className="text-xs text-textMuted">{stockProduct.nombre}</p>
              </div>
              <button onClick={() => setIsStockModalOpen(false)} className="text-textMuted hover:text-textLight"><X size={24} /></button>
            </div>
            
            <form onSubmit={handleStockSubmit} className="p-6 space-y-4">
               <div>
                  <label className="block text-sm font-medium text-textMuted mb-2">Tipo de Movimiento</label>
                  <select required value={stockFormData.tipo} onChange={(e) => setStockFormData({...stockFormData, tipo: e.target.value})} className="w-full bg-background border border-line rounded-lg px-4 py-3 text-textLight focus:ring-1 focus:ring-primary focus:outline-none">
                     <option value="entrada">Entrada (+)</option>
                     <option value="salida">Salida (-)</option>
                     <option value="ajuste">Ajuste (Reemplazo directo)</option>
                  </select>
               </div>
               
               <div>
                  <label className="block text-sm font-medium text-textMuted mb-2">{stockFormData.tipo === 'ajuste' ? 'Nuevo Stock Total' : 'Cantidad a mover'}</label>
                  <input required min="1" value={stockFormData.cantidad} onChange={(e) => setStockFormData({...stockFormData, cantidad: e.target.value})} type="number" className="w-full bg-background border border-line rounded-lg px-4 py-3 text-textLight focus:ring-1 focus:ring-primary focus:outline-none" />
               </div>

               <div>
                  <label className="block text-sm font-medium text-textMuted mb-2">Motivo (Opcional)</label>
                  <input value={stockFormData.motivo} onChange={(e) => setStockFormData({...stockFormData, motivo: e.target.value})} type="text" placeholder="Ej: Mercadería recibida, Vencimiento..." className="w-full bg-background border border-line rounded-lg px-4 py-3 text-textLight focus:ring-1 focus:ring-primary focus:outline-none" />
               </div>

               <div className="pt-4 flex gap-3">
                  <button type="button" onClick={() => setIsStockModalOpen(false)} className="flex-1 py-3 rounded-lg border border-line text-textLight hover:bg-stone-800 transition-colors">Cancelar</button>
                  <button type="submit" className="flex-1 py-3 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-semibold transition-colors shadow-lg shadow-emerald-500/20">Confirmar</button>
               </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Crear Combo Manual */}
      {isComboModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-surface w-full max-w-3xl rounded-t-2xl md:rounded-2xl border border-line shadow-2xl flex flex-col max-h-[92dvh] md:max-h-[90vh]">
            <div className="flex justify-between items-center p-6 border-b border-line/70">
              <h3 className="text-xl font-bold text-textLight">Crear Combo Manual</h3>
              <button onClick={() => setIsComboModalOpen(false)} className="text-textMuted hover:text-textLight"><X size={24} /></button>
            </div>
            
            <form onSubmit={handleComboSubmit} className="p-6 overflow-y-auto custom-scrollbar flex-1 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-textMuted mb-2">Nombre del Combo</label>
                  <input required name="nombre" value={comboForm.nombre} onChange={e => setComboForm({...comboForm, nombre: e.target.value})} type="text" placeholder="Ej: Combo Perro Activo" className="w-full bg-background border border-line rounded-lg px-4 py-2 text-textLight focus:ring-1 focus:ring-primary focus:outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-textMuted mb-2">SKU</label>
                  <input name="sku" value={comboForm.sku} onChange={e => setComboForm({...comboForm, sku: e.target.value})} type="text" placeholder="Auto si vacío" className="w-full bg-background border border-line rounded-lg px-4 py-2 text-textLight focus:ring-1 focus:ring-primary focus:outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-textMuted mb-2">Categoría</label>
                  <select name="categoria" value={comboForm.categoria} onChange={e => setComboForm({...comboForm, categoria: e.target.value})} className="w-full bg-background border border-line rounded-lg px-4 py-2 text-textLight focus:ring-1 focus:ring-primary focus:outline-none">
                    <option value="">Auto (categoría del primer item)</option>
                    {categories.map(c => <option key={c._id} value={c._id}>{c.nombre}</option>)}
                  </select>
                  <p className="text-[10px] text-textMuted mt-1">Si vacío, usa la categoría del primer producto agregado</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-textMuted mb-2">Descuento (%)</label>
                  <input type="number" min="0" max="50" step="1" name="descuentoPorcentaje" value={comboForm.descuentoPorcentaje} onChange={e => setComboForm({...comboForm, descuentoPorcentaje: parseInt(e.target.value) || 0})} className="w-full bg-background border border-line rounded-lg px-4 py-2 text-textLight focus:ring-1 focus:ring-primary focus:outline-none" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-textMuted mb-2">Descripción</label>
                <textarea name="descripcion" value={comboForm.descripcion} onChange={e => setComboForm({...comboForm, descripcion: e.target.value})} rows={2} className="w-full bg-background border border-line rounded-lg px-4 py-2 text-textLight focus:ring-1 focus:ring-primary focus:outline-none" />
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-sm font-medium text-textMuted">Productos del Combo (mín. 2 unidades)</label>
                  <span className="text-xs text-textMuted">{comboForm.items.reduce((s, i) => s + i.cantidad, 0)} unidades</span>
                </div>
                <div className="mb-3">
                  <input 
                    type="text" 
                    placeholder="Buscar producto por nombre o SKU..." 
                    value={comboSearch}
                    onChange={e => setComboSearch(e.target.value)}
                    className="w-full bg-background border border-line rounded-lg px-4 py-2 text-textLight focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </div>
                <div className="max-h-60 overflow-y-auto space-y-2 border border-line/70 rounded-lg p-3 bg-background">
                  {filteredComboProducts.length === 0 ? (
                    <p className="text-textMuted text-sm text-center py-4">Sin coincidencias</p>
                  ) : (
                    filteredComboProducts.map(p => {
                      const cant = comboForm.items.find(i => i.productoId === p._id)?.cantidad || 0;
                      const inCombo = cant > 0;
                      return (
                        <div key={p._id} className={`flex items-center gap-3 p-2 rounded-lg border transition-colors ${inCombo ? 'bg-purple-500/10 border-purple-500/30' : 'bg-stone-800/30 border-line hover:border-stone-600'}`}>
                          {p.imagen && <img src={p.imagen} alt={p.nombre} className="w-10 h-10 rounded object-cover" />}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-textLight truncate">{p.nombre}</p>
                            <p className="text-xs text-textMuted">{p.categoria?.nombre} · Stock: {p.stock} {p.unidadMedida}</p>
                          </div>
                          <span className="text-xs text-emerald-400 font-bold">{formatCurrency(p.precioVenta)}</span>
                          <div className="flex items-center gap-1.5">
                            {inCombo && (
                              <span className="text-xs font-bold bg-purple-500/20 text-purple-300 rounded-full px-2 py-0.5">x{cant}</span>
                            )}
                            <button type="button" onClick={() => addComboItem(p)} className="text-primary hover:text-primary/80 font-bold px-2.5 py-1 rounded bg-primary/10" title={inCombo ? 'Sumar otra unidad' : 'Agregar'}>+</button>
                            {inCombo && (
                              <button type="button" onClick={() => changeComboCantidad(p._id, -1)} className="text-red-400 hover:text-red-300 font-bold px-2.5 py-1 rounded bg-primary/10" title="Quitar una unidad">−</button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {comboForm.items.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-medium text-textLight">Ítems del combo</h4>
                    <span className="text-xs text-textMuted">{comboForm.items.reduce((s, i) => s + i.cantidad, 0)} unidades en total</span>
                  </div>
                  {comboForm.items.map((item, idx) => {
                    const prod = products.find(p => p._id === item.productoId);
                    return (
                      <div key={item.productoId} className="flex items-center gap-3 bg-stone-800/40 border border-line rounded-lg px-3 py-2">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-textLight truncate">{prod?.nombre}</p>
                          <p className="text-xs text-textMuted">{formatCurrency(prod?.precioVenta || 0)} c/u · subtotal {formatCurrency((prod?.precioVenta || 0) * item.cantidad)}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button type="button" onClick={() => changeComboCantidad(item.productoId, -1)} className="w-7 h-7 rounded-lg bg-stone-800 hover:bg-stone-700 text-textLight font-bold" disabled={item.cantidad <= 1} title="Restar unidad">−</button>
                          <span className="text-sm font-bold text-textLight w-7 text-center">x{item.cantidad}</span>
                          <button type="button" onClick={() => prod && addComboItem(prod)} className="w-7 h-7 rounded-lg bg-primary/15 hover:bg-primary/25 text-primary font-bold" title="Sumar unidad">+</button>
                          <button type="button" onClick={() => removeComboItem(idx)} className="text-red-400 hover:text-red-300 ml-1" title="Quitar línea"><Trash size={16} /></button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {comboForm.items.length > 0 && (() => {
      const precioLista = comboForm.items.reduce((s, i) => s + (products.find(p => p._id === i.productoId)?.precioVenta || 0) * i.cantidad, 0);
      const costoTotal = comboForm.items.reduce((s, i) => s + (products.find(p => p._id === i.productoId)?.precioCompra || 0) * i.cantidad, 0);
      const precioConDesc = precioLista * (1 - comboForm.descuentoPorcentaje / 100);
      const gananciaNeta = precioConDesc - costoTotal;
      const margenPct = precioConDesc > 0 ? ((gananciaNeta / precioConDesc) * 100).toFixed(1) : 0;

      return (
        <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4 space-y-2">
          <h4 className="text-textLight font-medium">Resumen del Combo</h4>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="flex justify-between"><span className="text-textMuted">Unidades</span><span className="text-textLight font-bold">{comboForm.items.reduce((s, i) => s + i.cantidad, 0)} ({comboForm.items.length} productos)</span></div>
            <div className="flex justify-between"><span className="text-textMuted">Descuento</span><span className="text-pink-400 font-bold">{comboForm.descuentoPorcentaje}%</span></div>
            <div className="flex justify-between"><span className="text-textMuted">Precio lista</span><span className="text-textLight font-bold">{precioLista.toLocaleString('es-AR', {style:'currency', currency:'ARS'})}</span></div>
            <div className="flex justify-between"><span className="text-textMuted">Con descuento</span><span className="text-pink-400 font-bold">{precioConDesc.toLocaleString('es-AR', {style:'currency', currency:'ARS'})}</span></div>
            <div className="flex justify-between"><span className="text-textMuted">Costo total</span><span className="text-textLight font-bold">{costoTotal.toLocaleString('es-AR', {style:'currency', currency:'ARS'})}</span></div>
            <div className="flex justify-between"><span className="text-textMuted">Ganancia neta</span><span className="text-emerald-400 font-bold">{gananciaNeta.toLocaleString('es-AR', {style:'currency', currency:'ARS'})}</span></div>
            <div className="flex justify-between"><span className="text-textMuted">Margen %</span><span className="text-emerald-400 font-bold">{margenPct}%</span></div>
          </div>
        </div>
      );
    })()}

              <div className="pt-4 flex gap-3 border-t border-line/70">
                <button type="button" onClick={() => setIsComboModalOpen(false)} className="flex-1 py-3 rounded-lg border border-line text-textLight hover:bg-stone-800 transition-colors">Cancelar</button>
                <button type="submit" disabled={comboLoading || comboForm.items.reduce((s, i) => s + i.cantidad, 0) < 2} className="flex-1 py-3 rounded-lg bg-purple-600 hover:bg-purple-700 disabled:bg-purple-600/50 text-white font-semibold transition-colors shadow-lg shadow-purple-500/20">
                  {comboLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2 inline-block"></div>
                      Creando...
                    </>
                  ) : (
                    'Crear Combo'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Products;
