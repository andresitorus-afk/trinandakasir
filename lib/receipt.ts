import { formatRupiah } from './plans';

export const THERMAL_CSS = `
.thermal{font-family:'JetBrains Mono',ui-monospace,SFMono-Regular,monospace;font-size:10.5px;line-height:1.5;color:#000;background:#fff;padding:12px 10px;width:58mm;box-sizing:border-box;}
.thermal.t80{width:80mm;font-size:12px;padding:14px 12px;}
.thermal *{box-sizing:border-box;}
.thermal .t-center{text-align:center;}
.thermal .t-right{text-align:right;}
.thermal .t-bold{font-weight:700;}
.thermal .t-title{font-size:1.35em;font-weight:700;letter-spacing:.04em;}
.thermal .t-sub{font-size:.9em;color:#111;}
.thermal .t-big{font-size:1.5em;font-weight:700;}
.thermal .t-line{border-top:1px dashed #000;margin:6px 0;}
.thermal .t-row{display:flex;justify-content:space-between;gap:8px;}
.thermal .t-item{margin:3px 0 4px;}
.thermal .t-item .t-name{font-weight:700;word-break:break-word;}
.thermal .t-item .t-calc{display:flex;justify-content:space-between;gap:8px;padding-left:4px;}
.thermal .t-sign{display:flex;justify-content:space-between;gap:12px;margin-top:16px;text-align:center;font-size:.9em;}
.thermal .t-sign>div{flex:1;}
.thermal .t-sign .t-space{height:34px;}
.thermal .t-sign .t-border{border-top:1px solid #000;padding-top:3px;}
.thermal .t-footer{margin-top:8px;text-align:center;font-weight:700;font-size:.95em;}
`;

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function row(label: string, value: string, bold = false): string {
  return `<div class="t-row${bold ? ' t-bold' : ''}"><span>${esc(label)}</span><span>${esc(value)}</span></div>`;
}

export interface ReceiptItem {
  name: string;
  qty: number;
  unit: string;
  price: number;
  total: number;
}

export interface SaleReceiptData {
  storeName: string;
  variantName: string;
  invoiceNo: string;
  date: string;
  cashier: string;
  customer?: string;
  plate?: string;
  prescription?: boolean;
  items: ReceiptItem[];
  subtotal: number;
  vat: number;
  total: number;
  paid: number;
  change: number;
  isCredit: boolean;
  method: string;
}

export function saleReceiptHtml(r: SaleReceiptData, width: 58 | 80 = 58): string {
  const items = r.items
    .map(
      (it) => `<div class="t-item">
  <div class="t-name">${esc(it.name)}</div>
  <div class="t-calc"><span>${it.qty} ${esc(it.unit)} x ${formatRupiah(it.price)}</span><span>${formatRupiah(it.total)}</span></div>
</div>`,
    )
    .join('');

  const meta = [
    row('No', r.invoiceNo),
    row('Tgl', formatDateTime(r.date)),
    row('Kasir', r.cashier),
    r.customer ? row('Pelanggan', r.customer) : '',
    r.plate ? row('Plat', r.plate) : '',
    r.prescription ? row('Resep Dokter', 'YA') : '',
  ].join('');

  const totals = [
    row('Subtotal', formatRupiah(r.subtotal)),
    r.vat > 0 ? row('PPN 11%', formatRupiah(r.vat)) : '',
    row('TOTAL', formatRupiah(r.total), true),
    r.isCredit
      ? row('PIUTANG', formatRupiah(r.total), true)
      : `${row(`Bayar (${r.method})`, formatRupiah(r.paid))}${row('Kembali', formatRupiah(r.change))}`,
  ].join('');

  return `<div class="thermal${width === 80 ? ' t80' : ''}">
  <div class="t-center">
    <div class="t-title">TRINANDA KASIR</div>
    <div class="t-bold">${esc(r.storeName)}</div>
    <div class="t-sub">${esc(r.variantName)}</div>
  </div>
  <div class="t-line"></div>
  ${meta}
  <div class="t-line"></div>
  ${items}
  <div class="t-line"></div>
  ${totals}
  <div class="t-line"></div>
  <div class="t-center t-sub">Terima kasih telah berbelanja</div>
  <div class="t-footer">--- POS powered by Trinanda ---</div>
</div>`;
}

export interface ShiftSlipData {
  storeName: string;
  variantName: string;
  shiftNo: string;
  date: string;
  cashier: string;
  cashierRole: string;
  cashFloat: number;
}

export function shiftSlipHtml(s: ShiftSlipData, width: 58 | 80 = 58): string {
  return `<div class="thermal${width === 80 ? ' t80' : ''}">
  <div class="t-center">
    <div class="t-title">TRINANDA KASIR</div>
    <div class="t-bold">${esc(s.storeName)}</div>
    <div class="t-sub">${esc(s.variantName)}</div>
  </div>
  <div class="t-line"></div>
  <div class="t-center t-bold">SLIP BUKA SHIFT</div>
  <div class="t-line"></div>
  ${row('No Shift', s.shiftNo)}
  ${row('Tanggal', formatDateTime(s.date))}
  ${row('Kasir', `${s.cashier} (${s.cashierRole})`)}
  <div class="t-line"></div>
  <div class="t-center t-sub">MODAL AWAL (CASH FLOAT)</div>
  <div class="t-center t-big">${formatRupiah(s.cashFloat)}</div>
  <div class="t-line"></div>
  <div class="t-sign">
    <div><div class="t-space"></div><div class="t-border">Kasir</div></div>
    <div><div class="t-space"></div><div class="t-border">Supervisor</div></div>
  </div>
  <div class="t-footer">--- POS powered by Trinanda ---</div>
</div>`;
}

export function printThermal(innerHtml: string, widthMm: 58 | 80 = 58, title = 'Cetak Struk'): void {
  if (typeof window === 'undefined') return;
  const w = window.open('', '_blank', 'width=440,height=680');
  if (!w) {
    window.alert('Popup diblokir browser. Izinkan popup untuk mencetak struk.');
    return;
  }
  const m = innerHtml.match(/class="thermal([^"]*)"/);
  const extra = m && m[1].includes('t80') ? ' t80' : '';
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>
@page{size:${widthMm}mm auto;margin:2mm;}
html,body{margin:0;padding:0;background:#fff;}
@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact;}}
${THERMAL_CSS}
</style></head><body><div class="thermal${extra}" style="margin:0 auto;">${innerHtml
    .replace(/^[\s\S]*?<div class="thermal[^"]*">/, '')
    .replace(/<\/div>\s*$/, '')}</div>
<script>window.addEventListener('load',function(){window.focus();window.print();setTimeout(function(){window.close();},600);});</script>
</body></html>`);
  w.document.close();
}
