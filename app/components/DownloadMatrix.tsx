import { VARIANT_LIST } from '@/lib/variants';
import InstallPwa from './InstallPwa';

export default function DownloadMatrix({ heading = true }: { heading?: boolean }) {
  return (
    <div>
      {heading && (
        <div className="mb-6">
          <p className="font-mono text-xs font-semibold tracking-widest text-primary uppercase">Download Matrix</p>
          <h2 className="mt-1 text-[28px] leading-9 font-bold tracking-tight md:text-[32px] md:leading-10">
            Install sekali, kasir jalan terus.
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-on-surface-variant">
            Setiap varian tersedia sebagai Desktop PWA (install langsung dari browser) dan Android — setelah terpasang, seluruh fitur kasir berjalan 100% offline.
          </p>
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-3">
        {VARIANT_LIST.map((v) => (
          <div key={v.id} className="card overflow-hidden">
            <div className="flex items-center gap-3 border-b border-surface-high p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ background: v.accentSoft, color: v.accentText }}>
                <span className="material-symbols-outlined text-[22px]">{v.icon}</span>
              </span>
              <div>
                <p className="text-sm font-bold">{v.name}</p>
                <p className="text-xs text-on-surface-variant">{v.tagline}</p>
              </div>
            </div>
            <div className="grid gap-2 p-4">
              <InstallPwa variant={v.id} variantName={v.name} kind="desktop" />
              <InstallPwa variant={v.id} variantName={v.name} kind="android" />
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-on-surface-variant">
        Catatan: tombol Android mengarah ke build PWA installable (WebAPK) yang dipasang lewat menu &ldquo;Tambahkan ke layar utama&rdquo; di Chrome Android.
      </p>
    </div>
  );
}
