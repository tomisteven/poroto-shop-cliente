import React, { useRef } from 'react';
import toast from 'react-hot-toast';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, X } from 'lucide-react';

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

export const docClienteLabel = (inv) => {
  if (Number(inv.docTipo) === 99) return 'Consumidor Final';
  const label = Number(inv.docTipo) === 80 ? 'CUIT' : 'DNI';
  return `${label} ${inv.docNro}`;
};

const buildPrintHtml = (inv, config, qrSvg) => {
  const condiciones = config?.condicionesIva || [];
  const condReceptor = inv.condicionIvaReceptorLabel || condiciones.find((c) => c.id === Number(inv.condicionIvaReceptorId))?.label || '-';
  const tipoDoc = Number(inv.docTipo) === 99 ? 'Consumidor Final' : Number(inv.docTipo) === 80 ? 'CUIT' : 'DNI';
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${inv.tipoLabel} ${inv.numeroFormateado}</title>
<style>
  *{box-sizing:border-box} body{font-family:Inter,Arial,sans-serif;margin:0;padding:24px;color:#111;background:#fff}
  .factura{max-width:720px;margin:0 auto;border:1.5px solid #111;padding:24px;position:relative}
  .top{display:flex;justify-content:space-between;gap:20px;border-bottom:2px solid #111;padding-bottom:16px}
  .negocio h1{margin:0;font-size:24px;letter-spacing:.5px}.negocio p{margin:3px 0 0;font-size:12px;color:#333}
  .letra{width:86px;text-align:center;border:2px solid #111;align-self:flex-start}
  .letra .tipo{font-size:11px;font-weight:700;border-bottom:1.5px solid #111;padding:2px}
  .letra .codigo{font-size:38px;font-weight:900;line-height:1.1;padding:4px 0}
  .letra .cod{font-size:10px;border-top:1.5px solid #111;padding:2px}
  .meta{display:flex;justify-content:space-between;margin-top:14px;font-size:13px;gap:10px;flex-wrap:wrap}
  .meta b{font-size:15px}
  .bloque{border:1px solid #bbb;border-radius:6px;padding:10px 12px;margin-top:14px;font-size:12px}
  .bloque h3{margin:0 0 6px;font-size:10px;text-transform:uppercase;letter-spacing:.08em;color:#555}
  .grid{display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap}
  .total{margin-top:14px;border:2px solid #111;padding:14px 16px;display:flex;justify-content:space-between;align-items:center}
  .total span{font-size:13px;font-weight:700;text-transform:uppercase}.total strong{font-size:26px}
  .cae{margin-top:16px;display:flex;gap:18px;align-items:center;justify-content:space-between;border-top:1px dashed #999;padding-top:14px}
  .cae p{margin:2px 0;font-size:12px}.cae .qr{width:140px;height:140px;flex-shrink:0}
  .cae .qr svg{width:140px;height:140px;display:block}
  .pie{margin-top:12px;font-size:10px;color:#555;text-align:center}
  @media print{body{padding:0}.factura{border-color:#000;max-width:none}}
</style></head><body>
<div class="factura">
  <div class="top">
    <div class="negocio">
      <h1>POROTO PETSHOP</h1>
      <p><b>${config?.razonSocial || ''}</b></p>
      <p>${config?.domicilio || ''}</p>
      <p>CUIT: ${formatCuit(config?.cuit)} · Condición: Monotributo</p>
    </div>
    <div class="letra">
      <div class="tipo">${String(inv.tipoLabel || 'FACTURA C').toUpperCase()}</div>
      <div class="codigo">C</div>
      <div class="cod">Cód. ${inv.tipoCodigo || '011'}</div>
    </div>
  </div>
  <div class="meta">
    <div><span>Punto de Venta:</span> <b>${String(inv.puntoVenta).padStart(5, '0')}</b></div>
    <div><span>Comprobante N°:</span> <b>${String(inv.numero).padStart(8, '0')}</b></div>
    <div><span>Fecha de Emisión:</span> <b>${formatFecha(inv.fecha)}</b></div>
  </div>
  <div class="bloque">
    <h3>Cliente</h3>
    <div class="grid">
      <div><b>${inv.clienteNombre || 'Consumidor Final'}</b><br>${tipoDoc} ${Number(inv.docTipo) === 99 ? '' : inv.docNro}</div>
      <div><b>Condición frente al IVA:</b> ${condReceptor}</div>
    </div>
  </div>
  ${inv.descripcion ? `<div class="bloque"><h3>Detalle</h3>${inv.descripcion}</div>` : ''}
  <div class="total"><span>Importe Total</span><strong>${formatCurrency(inv.importeTotal)}</strong></div>
  <div class="cae">
    <div>
      <p><b>CAE:</b> ${inv.cae}</p>
      <p><b>Vencimiento CAE:</b> ${inv.caeVencimientoFormateado || inv.caeVencimiento}</p>
      <p><b>Comprobante:</b> ${inv.tipoLabel} ${inv.numeroFormateado}</p>
      <p style="margin-top:8px;color:#555">Comprobante autorizado por ARCA conforme a la RG 4291.</p>
    </div>
    <div class="qr">${qrSvg}</div>
  </div>
  <div class="pie">Este comprobante no discrimina IVA por corresponder a un Responsable Monotributo.</div>
</div>
</body></html>`;
};

const InvoiceModal = ({ invoice, config, onClose }) => {
  const qrRef = useRef(null);

  if (!invoice) return null;

  const handlePrint = () => {
    const qrSvg = qrRef.current ? qrRef.current.innerHTML : '';
    const html = buildPrintHtml(invoice, config, qrSvg);
    const w = window.open('', '_blank', 'width=820,height=920');
    if (!w) return toast.error('Habilitá las ventanas emergentes para imprimir');
    w.document.open();
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(() => {
      try { w.print(); } catch { /* ignore */ }
    }, 250);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in" onClick={onClose}>
      <div className="bg-surface w-full max-w-lg rounded-3xl border border-line shadow-card flex flex-col max-h-[92dvh] overflow-hidden animate-pop-in" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-line/70 shrink-0">
          <div>
            <p className="text-[9px] uppercase tracking-[0.16em] text-stone-500 font-bold">Comprobante emitido</p>
            <h3 className="text-sm font-bold text-textLight">{invoice.tipoLabel} · {invoice.numeroFormateado}</h3>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary hover:bg-primaryDark text-white text-[11px] font-bold transition-colors"
              title="Imprimir o guardar en PDF"
            >
              <Printer size={13} /> Imprimir / PDF
            </button>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-stone-500 hover:text-textLight hover:bg-white/[0.06] transition-colors">
              <X size={17} />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto custom-scrollbar flex-1">
          {/* Vista tipo factura */}
          <div className="bg-white text-neutral-900 rounded-xl p-5 shadow-inner">
            <div className="flex justify-between gap-4 border-b-2 border-neutral-900 pb-4">
              <div className="min-w-0">
                <h3 className="text-xl font-black tracking-tight">POROTO PETSHOP</h3>
                <p className="text-[11px] font-semibold mt-1">{config?.razonSocial}</p>
                <p className="text-[10px] text-neutral-600">{config?.domicilio}</p>
                <p className="text-[10px] text-neutral-600">CUIT: {formatCuit(config?.cuit)} · Monotributo</p>
              </div>
              <div className="border-2 border-neutral-900 text-center shrink-0 self-start w-20">
                <p className="text-[8px] font-bold border-b border-neutral-900 py-0.5 uppercase">{invoice.tipoLabel}</p>
                <p className="text-3xl font-black leading-tight py-0.5">C</p>
                <p className="text-[8px] font-bold border-t border-neutral-900 py-0.5">Cód. {invoice.tipoCodigo}</p>
              </div>
            </div>

            <div className="flex flex-wrap justify-between gap-2 text-[11px] mt-3">
              <span>Punto de Venta: <b>{String(invoice.puntoVenta).padStart(5, '0')}</b></span>
              <span>Comprobante N°: <b>{String(invoice.numero).padStart(8, '0')}</b></span>
              <span>Fecha: <b>{formatFecha(invoice.fecha)}</b></span>
            </div>

            <div className="mt-3 border border-neutral-300 rounded-lg px-3 py-2 text-[11px] flex flex-wrap justify-between gap-2">
              <div>
                <p className="text-[8px] uppercase font-bold text-neutral-500 tracking-wider">Cliente</p>
                <p className="font-bold">{invoice.clienteNombre || 'Consumidor Final'}</p>
              </div>
              <div className="text-right">
                <p className="text-[8px] uppercase font-bold text-neutral-500 tracking-wider">Documento</p>
                <p className="font-semibold">{docClienteLabel(invoice)}</p>
              </div>
              <div className="text-right">
                <p className="text-[8px] uppercase font-bold text-neutral-500 tracking-wider">Cond. IVA</p>
                <p className="font-semibold">{invoice.condicionIvaReceptorLabel}</p>
              </div>
            </div>

            {invoice.descripcion && (
              <div className="mt-2 border border-neutral-300 rounded-lg px-3 py-2 text-[11px]">
                <p className="text-[8px] uppercase font-bold text-neutral-500 tracking-wider">Detalle</p>
                <p>{invoice.descripcion}</p>
              </div>
            )}

            <div className="mt-3 border-2 border-neutral-900 px-4 py-3 flex justify-between items-center">
              <span className="text-[10px] font-bold uppercase tracking-wider">Importe Total</span>
              <span className="text-2xl font-black tabular-nums">{formatCurrency(invoice.importeTotal)}</span>
            </div>

            <div className="mt-3 pt-3 border-t border-dashed border-neutral-400 flex items-center justify-between gap-4">
              <div className="text-[10px] space-y-1">
                <p><b>CAE:</b> <span className="font-mono">{invoice.cae}</span></p>
                <p><b>Vencimiento CAE:</b> {invoice.caeVencimientoFormateado}</p>
                <p className="text-neutral-500 pt-1">Comprobante autorizado por ARCA conforme a la RG 4291.</p>
                <p className="text-neutral-500">No discrimina IVA por ser Responsable Monotributo.</p>
              </div>
              <div id="invoice-qr" ref={qrRef} className="bg-white p-1 shrink-0">
                <QRCodeSVG value={invoice.qrUrl} size={96} level="M" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InvoiceModal;
