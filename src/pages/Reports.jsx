import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Legend } from 'recharts';
import { Filter, DollarSign, TrendingUp, Receipt, Percent, Download, BarChart3 } from 'lucide-react';
import toast from 'react-hot-toast';
import { DEMO_MASK, isDemoMode } from '../utils/demoMode';

const formatCurrency = (val) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(val);

const Reports = () => {
  const esDemo = isDemoMode();
  const [activeView, setActiveView] = useState('reports');
  const [period, setPeriod] = useState('daily');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [data, setData] = useState(null);
  const [topProducts, setTopProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [cashFlowMonth, setCashFlowMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [cashFlow, setCashFlow] = useState(null);
  const [loadingCashFlow, setLoadingCashFlow] = useState(false);

  useEffect(() => {
    if (activeView === 'reports') fetchReport();
  }, [period, date, activeView]);

  useEffect(() => {
    if (activeView === 'cashflow') fetchCashFlow();
  }, [cashFlowMonth, activeView]);

  const fetchReport = async () => {
    setLoading(true);
    try {
      let d = date;
      if (!d) d = new Date().toISOString().split('T')[0];
      
      const [resReport, resTop] = await Promise.all([
        api.get(`/reports/${period}?date=${d}`),
        api.get(`/reports/top-products?period=${period}&date=${d}`)
      ]);
      
      setData(resReport.data);
      setTopProducts(resTop.data);
    } catch (error) {
      toast.error('Error al generar reportes');
    } finally {
      setLoading(false);
    }
  };

  const fetchCashFlow = async () => {
    setLoadingCashFlow(true);
    try {
      const [year, month] = cashFlowMonth.split('-');
      const { data } = await api.get(`/reports/cash-flow?year=${year}&month=${month}`);
      setCashFlow(data);
    } catch {
      toast.error('Error al cargar flujo de caja');
    } finally {
      setLoadingCashFlow(false);
    }
  };

  const exportToCSV = () => {
     if (esDemo) return toast.error('La exportación no está disponible en el usuario de demostración');
     if (!data || !data.timeline || data.timeline.length === 0) return toast.error('No hay datos para exportar');
     
     let csvContent = "data:text/csv;charset=utf-8,";
     csvContent += "Fecha/Hora,Total Ventas,Monto Total,Costo Total,Ganancia Neta\n";
     
     data.timeline.forEach(row => {
        const fechaHora = period === 'daily' ? `${row._id}:00` : row._id;
        const totalV = row.totalVentas || 0;
        const monto = row.montoTotal || 0;
        const costo = row.costoTotal || 0;
        const ganancia = row.gananciaNeta || 0;
        csvContent += `${fechaHora},${totalV},${monto},${costo},${ganancia}\n`;
     });

     const encodedUri = encodeURI(csvContent);
     const link = document.createElement("a");
     link.setAttribute("href", encodedUri);
     link.setAttribute("download", `reporte_${period}_${date}.csv`);
     document.body.appendChild(link);
     link.click();
     document.body.removeChild(link);
  };

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold text-textLight">Reportes</h2>
          <p className="text-textMuted text-sm mt-1">Análisis de rendimiento y ventas</p>
        </div>
        
        <div className="flex gap-2">
          <button
            onClick={() => setActiveView('reports')}
            className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-colors ${activeView === 'reports' ? 'bg-primary text-white' : 'bg-surface border border-stone-700 text-textMuted hover:text-textLight'}`}
          >
            <Filter size={16} /> Reportes
          </button>
          <button
            onClick={() => setActiveView('cashflow')}
            className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-colors ${activeView === 'cashflow' ? 'bg-primary text-white' : 'bg-surface border border-stone-700 text-textMuted hover:text-textLight'}`}
          >
            <BarChart3 size={16} /> Flujo de Caja
          </button>
        </div>
        
        {activeView === 'reports' && (
          <div className="bg-surface p-2 rounded-xl border border-stone-800 flex flex-wrap gap-2 items-center">
              <Filter size={18} className="text-stone-400 mx-2" />
              <select 
                 value={period} 
                 onChange={(e) => setPeriod(e.target.value)}
                 className="bg-background border border-stone-700 rounded-lg px-3 py-2 text-sm text-textLight focus:outline-none focus:border-primary"
              >
                 <option value="daily">Diario</option>
                 <option value="weekly">Semanal</option>
                 <option value="monthly">Mensual</option>
                 <option value="annual">Anual</option>
              </select>
              {(period === 'daily' || period === 'weekly') && (
                 <input 
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="bg-background border border-stone-700 rounded-lg px-3 py-2 text-sm text-textLight focus:outline-none focus:border-primary"
                 />
              )}
              <button 
                 onClick={exportToCSV}
                 disabled={loading || !data}
                 className="bg-primary hover:bg-primaryDark text-white px-3 py-2 rounded-lg transition-colors flex items-center ml-2 shadow-lg disabled:opacity-50"
                 title="Exportar a CSV"
              >
                 <Download size={18} />
              </button>
          </div>
        )}

        {activeView === 'cashflow' && (
          <div className="bg-surface p-2 rounded-xl border border-stone-800 flex gap-2 items-center">
            <span className="text-textMuted text-sm ml-2">Mes:</span>
            <input
              type="month"
              value={cashFlowMonth}
              onChange={(e) => setCashFlowMonth(e.target.value)}
              className="bg-background border border-stone-700 rounded-lg px-3 py-2 text-sm text-textLight focus:outline-none focus:border-primary"
            />
          </div>
        )}
      </div>

      {activeView === 'reports' ? (
        loading || !data ? (
          <div className="flex justify-center py-20"><div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div></div>
        ) : (
        <>
          {/* Tarjetas de Metricas */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
             <div className="bg-surface p-6 rounded-xl border border-stone-800">
               <p className="text-textMuted text-sm mb-1">Total Facturado</p>
               <p className="text-2xl font-bold text-textLight flex items-center">
                 <DollarSign size={20} className="text-primary mr-1" />
                 {formatCurrency(data.totales.montoTotal)}
               </p>
             </div>
             <div className="bg-surface p-6 rounded-xl border border-stone-800">
               <p className="text-textMuted text-sm mb-1">Costo Mercadería</p>
               <p className="text-2xl font-bold text-textLight flex items-center text-stone-400">
                 {formatCurrency(data.totales.costoTotal)}
               </p>
             </div>
             <div className="bg-surface p-6 rounded-xl border border-stone-800 relative overflow-hidden">
               <div className="absolute -right-4 -bottom-4 opacity-10"><TrendingUp size={100} /></div>
               <p className="text-textMuted text-sm mb-1 relative z-10">Ganancia Neta</p>
               <p className="text-2xl font-bold text-emerald-400 relative z-10">
                 {formatCurrency(data.totales.gananciaNeta)}
               </p>
             </div>
             <div className="bg-surface p-6 rounded-xl border border-stone-800 grid grid-cols-2 gap-4">
               <div>
                  <p className="text-textMuted text-sm mb-1">Tickets</p>
                  <p className="text-xl font-bold text-textLight">{data.totales.totalVentas}</p>
               </div>
               <div>
                  <p className="text-textMuted text-sm mb-1">Promedio</p>
                  <p className="text-xl font-bold text-textLight">{formatCurrency(data.totales.ticketPromedio)}</p>
               </div>
             </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Grafico Evolucion */}
            <div className="lg:col-span-2 bg-surface p-6 rounded-xl border border-stone-800 shadow-sm flex flex-col">
              <h3 className="text-lg font-semibold text-textLight mb-6">Evolución de Ventas y Ganancias</h3>
              <div className="h-72 w-full flex-1">
                {esDemo ? (
                  <div className="h-full rounded-xl border border-dashed border-line/70 bg-white/[0.01] flex flex-col items-center justify-center gap-2 text-stone-500">
                    <span className="text-2xl font-extrabold tracking-[0.3em]">{DEMO_MASK}</span>
                    <span className="text-[10px] uppercase tracking-[0.14em]">Datos ocultos en modo demo</span>
                  </div>
                ) : data.timeline.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%" minHeight={200}>
                    <LineChart data={data.timeline.map(t => ({...t, displayDate: period === 'daily' ? `${t._id}:00` : t._id}))}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2a2521" vertical={false} />
                      <XAxis dataKey="displayDate" stroke="#a89e8d" fontSize={12} />
                      <YAxis stroke="#a89e8d" fontSize={12} tickFormatter={(val) => `$${val/1000}k`} />
                      <RechartsTooltip 
                        contentStyle={{ backgroundColor: '#1c1916', borderColor: '#2a2521', borderRadius: '0.5rem', color: '#f6f1e7' }}
                        formatter={(value) => formatCurrency(value)} 
                      />
                      <Legend />
                      <Line type="monotone" name="Facturación" dataKey="montoTotal" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                      <Line type="monotone" name="Ganancia" dataKey="gananciaNeta" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                   <div className="h-full flex items-center justify-center text-textMuted">No hay datos para graficar</div>
                )}
              </div>
            </div>

            {/* Metodos de Pago */}
            <div className="bg-surface p-6 rounded-xl border border-stone-800 shadow-sm flex flex-col">
               <h3 className="text-lg font-semibold text-textLight mb-4 flex items-center">Métodos de Pago</h3>
               <div className="h-64 w-full relative">
                  {esDemo ? (
                    <div className="h-full rounded-xl border border-dashed border-line/70 bg-white/[0.01] flex flex-col items-center justify-center gap-2 text-stone-500">
                      <span className="text-2xl font-extrabold tracking-[0.3em]">{DEMO_MASK}</span>
                      <span className="text-[10px] uppercase tracking-[0.14em]">Datos ocultos en modo demo</span>
                    </div>
                  ) : data.ventasPorMetodoPago.length > 0 ? (
                     <>
                       <ResponsiveContainer width="100%" height="100%" minHeight={200}>
                          <PieChart>
                             <Pie
                                data={data.ventasPorMetodoPago}
                                innerRadius={60}
                                outerRadius={80}
                                paddingAngle={5}
                                dataKey="total"
                                nameKey="_id"
                             >
                                {data.ventasPorMetodoPago.map((entry, index) => (
                                   <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                             </Pie>
                             <RechartsTooltip 
                                contentStyle={{ backgroundColor: '#1c1916', borderColor: '#2a2521', borderRadius: '0.5rem', color: '#f6f1e7' }}
                                formatter={(value) => formatCurrency(value)} 
                             />
                          </PieChart>
                       </ResponsiveContainer>
                       <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                          <span className="text-textMuted text-xs">Total</span>
                          <span className="text-lg font-bold text-textLight">{formatCurrency(data.totales.montoTotal)}</span>
                       </div>
                     </>
                  ) : <div className="h-full flex items-center justify-center text-textMuted">No hay datos</div>}
               </div>
               <div className="mt-4 grid grid-cols-2 gap-2">
                  {data.ventasPorMetodoPago.map((p, idx) => (
                     <div key={p._id} className="flex items-center text-sm capitalize">
                        <div className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></div>
                        <span className="text-textLight">{p._id}</span>
                        <span className="text-textMuted ml-auto text-xs">{esDemo ? DEMO_MASK : ((p.total / data.totales.montoTotal) * 100).toFixed(1) + '%'}</span>
                     </div>
                  ))}
               </div>
            </div>
          </div>

          {/* Top Products */}
          <div className="bg-surface rounded-xl border border-stone-800 shadow-sm overflow-hidden">
            <h3 className="text-lg font-semibold text-textLight p-6 border-b border-stone-800">Top 10 Productos Más Vendidos</h3>
            <div className="overflow-x-auto">
               <table className="w-full text-left text-sm text-textLight">
                  <thead className="bg-stone-900 text-xs text-textMuted uppercase border-b border-stone-800">
                     <tr>
                        <th className="px-6 py-4">Ranking</th>
                        <th className="px-6 py-4">Producto</th>
                        <th className="px-6 py-4 text-center">Unidades</th>
                        <th className="px-6 py-4 text-right">Ingresos</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-800">
                     {topProducts.map((p, i) => (
                        <tr key={p._id} className="hover:bg-stone-800/50">
                           <td className="px-6 py-3 font-bold text-stone-500">#{i + 1}</td>
                           <td className="px-6 py-3 font-medium">{p.nombre} <span className="text-xs text-textMuted block">{p.sku}</span></td>
                           <td className="px-6 py-3 text-center">
                              <span className="bg-primary/20 text-primary px-2 py-1 rounded font-bold">{p.cantidadVendida}</span>
                           </td>
                           <td className="px-6 py-3 text-right font-bold text-emerald-400">{formatCurrency(p.ingresosGenerados)}</td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>
          </div>
        </>
        )
      ) : (
        /* Flujo de Caja Mensual */
        loadingCashFlow ? (
          <div className="flex justify-center py-20"><div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div></div>
        ) : cashFlow ? (
          <>
            {/* Totales */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-surface p-6 rounded-xl border border-stone-800">
                <p className="text-textMuted text-sm mb-1">Ingresos Totales</p>
                <p className="text-2xl font-bold text-emerald-400 flex items-center">
                  <DollarSign size={20} className="mr-1" />
                  {formatCurrency(cashFlow.totales.ingresos)}
                </p>
              </div>
              <div className="bg-surface p-6 rounded-xl border border-stone-800">
                <p className="text-textMuted text-sm mb-1">Gastos Totales</p>
                <p className="text-2xl font-bold text-danger flex items-center">
                  {formatCurrency(cashFlow.totales.gastos)}
                </p>
              </div>
              <div className="bg-surface p-6 rounded-xl border border-stone-800">
                <p className="text-textMuted text-sm mb-1">Ganancia Neta</p>
                <p className={`text-2xl font-bold ${typeof cashFlow.totales.ganancia === 'number' ? (cashFlow.totales.ganancia >= 0 ? 'text-emerald-400' : 'text-danger') : 'text-stone-500'}`}>
                  {formatCurrency(cashFlow.totales.ganancia)}
                </p>
              </div>
              <div className="bg-surface p-6 rounded-xl border border-stone-800">
                <p className="text-textMuted text-sm mb-1">Total Tickets</p>
                <p className="text-2xl font-bold text-textLight">{cashFlow.totales.ventas}</p>
              </div>
            </div>

            {/* Gráfico */}
            <div className="bg-surface p-6 rounded-xl border border-stone-800 shadow-sm">
              <h3 className="text-lg font-semibold text-textLight mb-6">Flujo de Caja Diario — {cashFlow.periodo.month}/{cashFlow.periodo.year}</h3>
              <div className="h-80 w-full">
                {esDemo ? (
                  <div className="h-full rounded-xl border border-dashed border-line/70 bg-white/[0.01] flex flex-col items-center justify-center gap-2 text-stone-500">
                    <span className="text-2xl font-extrabold tracking-[0.3em]">{DEMO_MASK}</span>
                    <span className="text-[10px] uppercase tracking-[0.14em]">Datos ocultos en modo demo</span>
                  </div>
                ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={cashFlow.dias}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2a2521" vertical={false} />
                    <XAxis dataKey="fecha" stroke="#a89e8d" fontSize={11} tickFormatter={(v) => v.split('-')[2]} />
                    <YAxis stroke="#a89e8d" fontSize={12} tickFormatter={(val) => `$${val / 1000}k`} />
                    <RechartsTooltip
                      contentStyle={{ backgroundColor: '#1c1916', borderColor: '#2a2521', borderRadius: '0.5rem', color: '#f6f1e7' }}
                      formatter={(value, name) => [formatCurrency(name === 'ventas' ? 0 : value), name]}
                      labelFormatter={(label) => {
                        const d = cashFlow.dias.find(x => x.fecha === label);
                        return d ? `${label} (${d.ventas} ventas)` : label;
                      }}
                    />
                    <Legend />
                    <Line type="monotone" name="Ingresos" dataKey="ingresos" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" name="Gastos" dataKey="gastos" stroke="#ef4444" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" name="Balance" dataKey="balance" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} strokeDasharray="5 5" />
                  </LineChart>
                </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Tabla detallada */}
            <div className="bg-surface rounded-xl border border-stone-800 shadow-sm overflow-hidden">
              <h3 className="text-lg font-semibold text-textLight p-6 border-b border-stone-800">Detalle por Día</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-textLight">
                  <thead className="bg-stone-900 text-xs text-textMuted uppercase border-b border-stone-800">
                    <tr>
                      <th className="px-4 py-3">Fecha</th>
                      <th className="px-4 py-3 text-center">Ventas</th>
                      <th className="px-4 py-3 text-right">Ingresos</th>
                      <th className="px-4 py-3 text-right">Gastos</th>
                      <th className="px-4 py-3 text-right">Ganancia</th>
                      <th className="px-4 py-3 text-right">Balance</th>
                      <th className="px-4 py-3 text-right">Efectivo</th>
                      <th className="px-4 py-3 text-right">Tarjeta</th>
                      <th className="px-4 py-3 text-right">Débito</th>
                      <th className="px-4 py-3 text-right">Transf.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-800">
                    {cashFlow.dias.filter(d => d.ventas > 0 || d.gastos > 0 || d.gastos === DEMO_MASK).map((d) => (
                      <tr key={d.fecha} className="hover:bg-stone-800/50">
                        <td className="px-4 py-3 font-mono text-xs">{d.fecha}</td>
                        <td className="px-4 py-3 text-center">
                          <span className="bg-primary/20 text-primary px-2 py-0.5 rounded text-xs font-bold">{d.ventas}</span>
                        </td>
                        <td className="px-4 py-3 text-right text-emerald-400 font-bold">{formatCurrency(d.ingresos)}</td>
                        <td className="px-4 py-3 text-right text-danger font-bold">{formatCurrency(d.gastos)}</td>
                        <td className="px-4 py-3 text-right font-bold">{formatCurrency(d.ganancia)}</td>
                        <td className={`px-4 py-3 text-right font-extrabold ${typeof d.balance === 'number' ? (d.balance >= 0 ? 'text-emerald-400' : 'text-danger') : 'text-stone-500'}`}>
                          {formatCurrency(d.balance)}
                        </td>
                        <td className="px-4 py-3 text-right text-textMuted text-xs">{formatCurrency(d.efectivo)}</td>
                        <td className="px-4 py-3 text-right text-textMuted text-xs">{formatCurrency(d.tarjeta)}</td>
                        <td className="px-4 py-3 text-right text-textMuted text-xs">{formatCurrency(d.tarjeta_debito || 0)}</td>
                        <td className="px-4 py-3 text-right text-textMuted text-xs">{formatCurrency(d.transferencia)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          <div className="text-center py-20 text-textMuted">No hay datos para este mes</div>
        )
      )}
    </div>
  );
};

export default Reports;
