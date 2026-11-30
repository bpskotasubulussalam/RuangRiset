import { useEffect, useMemo, useState } from 'react';
import { Check, CircleAlert, Link2, Plus, RefreshCw, Trash2, TriangleAlert, Undo2, X } from 'lucide-react';
import { checkAlignment, alignmentAllGreen, isAutoId, type CheckResult } from '@/lib/alignment';
import { useCurrentProject, useStore } from '@/lib/store';
import type { AlignEdge, AlignNode, AlignNodeType } from '@/lib/types';
import { Button, Card, Chip } from '@/components/ui';

const TYPE_META: Record<AlignNodeType, { label: string; color: string }> = {
  masalah: { label: 'Masalah', color: 'var(--color-phase-a)' },
  pertanyaan: { label: 'Pertanyaan', color: 'var(--color-brand-500)' },
  tujuan: { label: 'Tujuan', color: 'var(--color-phase-b)' },
  hipotesis: { label: 'Hipotesis', color: 'var(--color-phase-c)' },
  variabel: { label: 'Variabel', color: 'var(--color-ok)' },
  metode: { label: 'Metode', color: 'var(--color-bad)' },
};

const TYPE_ORDER: AlignNodeType[] = ['masalah', 'pertanyaan', 'tujuan', 'hipotesis', 'variabel', 'metode'];
const EDGE_KINDS: AlignEdge['kind'][] = ['menjawab', 'mendukung', 'mengukur', 'menguji', 'menganalisis'];

function suggestedKind(fromType: AlignNodeType, toType: AlignNodeType): AlignEdge['kind'] {
  if (fromType === 'pertanyaan' && toType === 'masalah') return 'menjawab';
  if (fromType === 'tujuan' && toType === 'pertanyaan') return 'mendukung';
  if (fromType === 'variabel' && toType === 'pertanyaan') return 'mengukur';
  if (fromType === 'metode' && toType === 'hipotesis') return 'menguji';
  if (fromType === 'metode' && toType === 'pertanyaan') return 'menganalisis';
  return 'mendukung';
}

export function AlignmentBuilder() {
  const project = useCurrentProject();
  const addAlignNode = useStore((s) => s.addAlignNode);
  const updateAlignNode = useStore((s) => s.updateAlignNode);
  const removeAlignNode = useStore((s) => s.removeAlignNode);
  const addAlignEdge = useStore((s) => s.addAlignEdge);
  const removeAlignEdge = useStore((s) => s.removeAlignEdge);
  const releaseAlignNode = useStore((s) => s.releaseAlignNode);
  const syncAlignmentFromArtifacts = useStore((s) => s.syncAlignmentFromArtifacts);
  const toast = useStore((s) => s.toast);
  const completeEnrichment = useStore((s) => s.completeEnrichment);

  const [nodeType, setNodeType] = useState<AlignNodeType>('pertanyaan');
  const [nodeText, setNodeText] = useState('');
  const [scale, setScale] = useState<'numeric' | 'ordinal' | 'categorical'>('numeric');
  const [groups, setGroups] = useState(2);
  const [family, setFamily] = useState<NonNullable<AlignNode['methodFamily']>>('komparasi');
  const [edgeFrom, setEdgeFrom] = useState('');
  const [edgeTo, setEdgeTo] = useState('');
  const [edgeKind, setEdgeKind] = useState<AlignEdge['kind']>('menjawab');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');

  const alignment = project?.alignment ?? { nodes: [], edges: [] };
  const checks = useMemo(() => checkAlignment(alignment), [alignment]);
  const allGreen = alignmentAllGreen(alignment);
  const okCount = checks.filter((c) => c.level === 'ok').length;
  const autoCount = alignment.nodes.filter((n) => isAutoId(n.id)).length;
  const manualCount = alignment.nodes.filter((n) => isAutoId(n.id) && n.manual).length;

  useEffect(() => {
    if (project && allGreen) completeEnrichment('alignment-builder');
  }, [project, allGreen, completeEnrichment]);

  if (!project) return null;

  const addNode = () => {
    if (nodeText.trim().length < 3) {
      toast('Tuliskan isi elemen terlebih dahulu (minimal 3 karakter).', 'info');
      return;
    }
    const extra: Partial<AlignNode> =
      nodeType === 'variabel' ? { scale, groups } : nodeType === 'metode' ? { methodFamily: family } : {};
    addAlignNode({ type: nodeType, text: nodeText.trim(), ...extra });
    setNodeText('');
  };

  const addEdge = () => {
    if (!edgeFrom || !edgeTo || edgeFrom === edgeTo) {
      toast('Pilih dua bagian penelitian yang berbeda untuk menghubungkannya.', 'info');
      return;
    }
    addAlignEdge({ from: edgeFrom, to: edgeTo, kind: edgeKind });
  };

  const nodeById = (id: string) => alignment.nodes.find((n) => n.id === id);

  return (
    <div className="space-y-5">
      <Card className={allGreen ? 'border-ok/50 bg-ok/5' : ''}>
        <div className="flex flex-wrap items-center gap-3">
          <Link2 size={20} className={allGreen ? 'text-ok' : 'text-brand-600'} />
          <div className="flex-1">
            <h2 className="font-display text-base font-bold">
              {allGreen ? 'Bagian utama sudah saling terhubung' : 'Peta hubungan antarbagian penelitian'}
            </h2>
            <p className="text-xs text-muted">
              {allGreen
                ? 'Elemen yang diperiksa sudah terhubung menurut aturan otomatis. Baca kembali isi dan alasan metodologisnya; hasil hijau bukan jaminan bahwa rancangan sudah benar atau bermutu.'
                : 'Tambahkan atau sinkronkan bagian penelitian, lalu periksa hubungan di antaranya. Indikator otomatis hanya membantu menemukan bagian yang perlu ditinjau; indikator ini tidak menilai mutu ilmiah penelitian.'}
            </p>
          </div>
          <Chip className={allGreen ? 'bg-ok/10 text-ok' : 'bg-surface2'}>{okCount}/{checks.length} indikator terpenuhi</Chip>
        </div>
      </Card>

      {(autoCount > 0 || alignment.nodes.length === 0) && (
        <Card className="border-brand-200 dark:border-brand-800">
          <div className="flex flex-wrap items-center gap-3">
            <RefreshCw size={17} className="text-brand-600 dark:text-brand-300" />
            <p className="min-w-0 flex-1 text-sm text-muted">
              {autoCount > 0
                ? `${autoCount} elemen terisi otomatis dari artefak Ruang Kerja${manualCount > 0 ? `, ${manualCount} sudah Anda sunting manual dan tidak akan ditimpa` : ''}. Relasi otomatis adalah usulan berbasis teks; verifikasi makna setiap hubungan sebelum menganggapnya sesuai.`
                : 'Mulai dengan menulis masalah, pertanyaan, tujuan, variabel, dan rencana analisis pada Hasil Kerja. Setelah itu, klik Sinkronkan untuk memetakan bagian yang sudah tersedia.'}
            </p>
            <Button size="sm" variant="secondary" onClick={() => { syncAlignmentFromArtifacts(); toast('Peta disinkronkan dengan artefak.', 'info'); }}>
              <RefreshCw size={14} /> Sinkronkan
            </Button>
          </div>
        </Card>
      )}

      <Card className="border-line bg-surface2/60">
        <h3 className="font-display text-sm font-bold">Apa yang perlu dilakukan di sini?</h3>
        <p className="mt-1 text-xs leading-relaxed text-muted">Gunakan halaman ini setelah Anda memiliki beberapa bagian rancangan. Jika sudah mengisi Rancang Penelitian, klik Sinkronkan untuk mengambil bagian yang tersedia dari Ruang Kerja. Periksa apakah tujuan mendukung pertanyaan, apakah variabel atau konsep mewakili hal yang diteliti, dan apakah metode dapat menjawab pertanyaan tersebut. Anda tidak harus mengisi semuanya dari awal di sini.</p>
        <p className="mt-2 text-xs leading-relaxed text-muted">Urutan sederhana: <strong className="text-ink">susun bagian penelitian → sinkronkan → baca indikator → perbaiki bagian yang belum cocok.</strong> Panah pada peta menunjukkan arah hubungan dari elemen asal ke elemen tujuan.</p>
      </Card>

      <AlignmentGraph nodes={alignment.nodes} edges={alignment.edges} />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <h3 className="font-display text-base font-bold">Tambah elemen</h3>
          <div className="mt-3 space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {TYPE_ORDER.map((t) => (
                <button
                  key={t}
                  onClick={() => setNodeType(t)}
                  className={`min-h-9 rounded-xl px-3 text-xs font-bold transition-all ${nodeType === t ? 'text-white shadow-sm' : 'bg-surface2 text-muted hover:text-ink'}`}
                  style={nodeType === t ? { background: TYPE_META[t].color } : undefined}
                >
                  {TYPE_META[t].label}
                </button>
              ))}
            </div>
            <textarea
              value={nodeText}
              onChange={(e) => setNodeText(e.target.value)}
              rows={2}
              placeholder={nodeType === 'masalah' ? 'Contoh: Kemampuan statistik mahasiswa masih rendah meskipun intensitas belajar telah ditingkatkan.' : nodeType === 'pertanyaan' ? 'Contoh: Apakah metode pembelajaran kelompok meningkatkan kemampuan statistik mahasiswa?' : `Tuliskan ${TYPE_META[nodeType].label.toLowerCase()} Anda…`}
              className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
            />
            {nodeType === 'variabel' && (
              <div className="flex flex-wrap gap-3">
                <label className="text-xs font-medium">
                  Skala
                  <select value={scale} onChange={(e) => setScale(e.target.value as typeof scale)} className="mt-0.5 block min-h-9 rounded-lg border border-line bg-surface px-2 text-sm">
                    <option value="numeric">Numerik</option>
                    <option value="ordinal">Ordinal</option>
                    <option value="categorical">Kategorik</option>
                  </select>
                </label>
                <label className="text-xs font-medium">
                  Jumlah kelompok
                  <input type="number" min={1} max={10} value={groups} onChange={(e) => setGroups(Number(e.target.value))} className="mt-0.5 block min-h-9 w-20 rounded-lg border border-line bg-surface px-2 text-sm" />
                </label>
              </div>
            )}
            {nodeType === 'metode' && (
              <label className="block text-xs font-medium">
                Keluarga metode
                <select value={family} onChange={(e) => setFamily(e.target.value as typeof family)} className="mt-0.5 block min-h-9 rounded-lg border border-line bg-surface px-2 text-sm">
                  <option value="komparasi">Komparasi (membandingkan)</option>
                  <option value="asosiasi">Asosiasi (hubungan)</option>
                  <option value="prediksi">Prediksi</option>
                  <option value="deskriptif">Deskriptif</option>
                  <option value="lain">Lainnya</option>
                </select>
              </label>
            )}
            <Button size="sm" onClick={addNode}><Plus size={15} /> Tambah {TYPE_META[nodeType].label.toLowerCase()}</Button>
          </div>

          <h3 className="mt-5 font-display text-base font-bold">Hubungkan elemen</h3>
          <p className="mt-1 text-xs text-muted">Contoh hubungan: pertanyaan → masalah (menjawab), tujuan → pertanyaan (mendukung), variabel → pertanyaan (mengukur), dan metode → hipotesis (menguji). Panah dibaca dari elemen di sebelah kiri menuju elemen di sebelah kanan.</p>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <select value={edgeFrom} onChange={(e) => { setEdgeFrom(e.target.value); const f = nodeById(e.target.value); const t = nodeById(edgeTo); if (f && t) setEdgeKind(suggestedKind(f.type, t.type)); }} className="min-h-10 rounded-xl border border-line bg-surface px-2.5 text-sm" aria-label="Dari elemen">
              <option value="">Dari…</option>
              {alignment.nodes.map((n) => <option key={n.id} value={n.id}>{TYPE_META[n.type].label}: {n.text.slice(0, 40)}</option>)}
            </select>
            <select value={edgeTo} onChange={(e) => { setEdgeTo(e.target.value); const f = nodeById(edgeFrom); const t = nodeById(e.target.value); if (f && t) setEdgeKind(suggestedKind(f.type, t.type)); }} className="min-h-10 rounded-xl border border-line bg-surface px-2.5 text-sm" aria-label="Ke elemen">
              <option value="">Ke…</option>
              {alignment.nodes.map((n) => <option key={n.id} value={n.id}>{TYPE_META[n.type].label}: {n.text.slice(0, 40)}</option>)}
            </select>
            <select value={edgeKind} onChange={(e) => setEdgeKind(e.target.value as AlignEdge['kind'])} className="min-h-10 rounded-xl border border-line bg-surface px-2.5 text-sm" aria-label="Jenis hubungan">
              {EDGE_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
          </div>
          <Button size="sm" variant="secondary" className="mt-2" onClick={addEdge} disabled={alignment.nodes.length < 2}><Link2 size={15} /> Hubungkan</Button>
        </Card>

        <Card>
          <h3 className="font-display text-base font-bold">Pemeriksaan hubungan antarbagian</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted">Pemeriksaan skala adalah penyaring awal untuk Pearson, Spearman, dan chi-kuadrat. Sistem belum dapat memeriksa peran outcome/prediktor pada regresi, pengkodean variabel, asumsi model, desain survei kompleks, atau seluruh kondisi uji. Telaah hal tersebut berdasarkan rancangan dan data Anda.</p>
          <div className="mt-3 space-y-2">
            {checks.map((c) => <CheckRow key={c.id} check={c} />)}
          </div>
        </Card>
      </div>

      <Card>
        <h3 className="font-display text-base font-bold">Elemen &amp; hubungan ({alignment.nodes.length} elemen, {alignment.edges.length} relasi)</h3>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            {alignment.nodes.length === 0 && <p className="text-sm text-muted">Belum ada elemen. Mulailah dengan merumuskan masalah penelitian.</p>}
            {alignment.nodes.map((n) => (
              <div key={n.id} className="flex items-start gap-2 rounded-xl bg-surface2 px-3 py-2">
                <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: TYPE_META[n.type].color }} />
                <div className="min-w-0 flex-1">
                  <div className="text-[0.65rem] font-bold uppercase tracking-wide text-muted">
                    {TYPE_META[n.type].label}
                    {n.scale ? ` · ${n.scale}` : ''}{n.groups ? ` · ${n.groups} grup` : ''}{n.methodFamily ? ` · ${n.methodFamily}` : ''}
                    {isAutoId(n.id) && (
                      <span className={`ml-2 rounded-md px-1.5 py-0.5 normal-case tracking-normal ${n.manual ? 'bg-warn/10 text-warn' : 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300'}`}>
                        {n.manual ? 'disunting manual' : 'dari artefak'}
                      </span>
                    )}
                  </div>
                  {editingId === n.id ? (
                    <div className="mt-1 flex gap-1.5">
                      <input value={editText} onChange={(e) => setEditText(e.target.value)} className="min-h-8 flex-1 rounded-lg border border-line bg-surface px-2 text-sm" autoFocus />
                      <Button size="sm" onClick={() => { if (editText.trim()) updateAlignNode(n.id, { text: editText.trim() }); setEditingId(null); }}><Check size={14} /></Button>
                      <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}><X size={14} /></Button>
                    </div>
                  ) : (
                    <button className="block w-full text-left text-sm hover:text-brand-600" onClick={() => { setEditingId(n.id); setEditText(n.text); }} title="Klik untuk mengubah">
                      {n.text}
                    </button>
                  )}
                  {n.type === 'variabel' && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                      <label className="flex items-center gap-1">Skala
                        <select value={n.scale ?? ''} onChange={(e) => updateAlignNode(n.id, { scale: (e.target.value || undefined) as AlignNode['scale'] })} className="min-h-8 rounded-lg border border-line bg-surface px-1.5">
                          <option value="">belum ditentukan</option>
                          <option value="numeric">Numerik</option>
                          <option value="ordinal">Ordinal</option>
                          <option value="categorical">Kategorik</option>
                        </select>
                      </label>
                      <label className="flex items-center gap-1">Kelompok
                        <input type="number" min={1} max={10} value={n.groups ?? ''} onChange={(e) => updateAlignNode(n.id, { groups: e.target.value ? Number(e.target.value) : undefined })} className="min-h-8 w-16 rounded-lg border border-line bg-surface px-1.5" />
                      </label>
                    </div>
                  )}
                  {n.type === 'metode' && (
                    <label className="mt-1.5 flex items-center gap-1 text-xs">Keluarga
                      <select value={n.methodFamily ?? 'lain'} onChange={(e) => updateAlignNode(n.id, { methodFamily: e.target.value as AlignNode['methodFamily'] })} className="min-h-8 rounded-lg border border-line bg-surface px-1.5">
                        <option value="komparasi">Komparasi</option>
                        <option value="asosiasi">Asosiasi</option>
                        <option value="prediksi">Prediksi</option>
                        <option value="deskriptif">Deskriptif</option>
                        <option value="lain">Lainnya</option>
                      </select>
                    </label>
                  )}
                  {isAutoId(n.id) && n.manual && (
                    <button onClick={() => releaseAlignNode(n.id)} className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300">
                      <Undo2 size={12} /> Kembalikan sesuai artefak
                    </button>
                  )}
                </div>
                <button onClick={() => removeAlignNode(n.id)} aria-label="Hapus elemen" className="mt-0.5 text-muted hover:text-bad"><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
          <div className="space-y-1.5">
            {alignment.edges.length === 0 && <p className="text-sm text-muted">Belum ada relasi. Hubungkan elemen melalui panel di sebelah kiri.</p>}
            {alignment.edges.map((e) => {
              const f = nodeById(e.from);
              const t = nodeById(e.to);
              if (!f || !t) return null;
              return (
                <div key={`${e.from}-${e.to}`} className="flex items-center gap-2 rounded-xl bg-surface2 px-3 py-2 text-xs">
                  <span className="min-w-0 flex-1 truncate"><span className="font-semibold">{f.text.slice(0, 28)}</span> <span className="text-muted">—{e.kind}{e.auto ? ' (otomatis)' : ''}→</span> <span className="font-semibold">{t.text.slice(0, 28)}</span></span>
                  <button onClick={() => removeAlignEdge(e.from, e.to)} aria-label="Hapus hubungan" className="text-muted hover:text-bad"><Trash2 size={13} /></button>
                </div>
              );
            })}
          </div>
        </div>
      </Card>
    </div>
  );
}

function CheckRow({ check }: { check: CheckResult }) {
  const icon = check.level === 'ok' ? <Check size={15} className="text-ok" /> : check.level === 'warn' ? <TriangleAlert size={15} className="text-warn" /> : <CircleAlert size={15} className="text-bad" />;
  return (
    <div className={`flex items-start gap-2.5 rounded-xl px-3 py-2 ${check.level === 'ok' ? 'bg-ok/5' : check.level === 'warn' ? 'bg-warn/5' : 'bg-bad/5'}`}>
      <span className="mt-0.5 shrink-0">{icon}</span>
      <div>
        <div className="text-sm font-semibold">{check.label}</div>
        <div className="text-xs text-muted">{check.detail}</div>
      </div>
    </div>
  );
}

function AlignmentGraph({ nodes, edges }: { nodes: AlignNode[]; edges: AlignEdge[] }) {
  const cols = TYPE_ORDER.map((t) => nodes.filter((n) => n.type === t));
  const maxRows = Math.max(1, ...cols.map((c) => c.length));
  const W = 920;
  const rowH = 62;
  const H = Math.max(200, maxRows * rowH + 50);
  const colW = W / 6;
  const boxW = 138;
  const boxH = 44;

  const pos = new Map<string, { x: number; y: number }>();
  cols.forEach((col, ci) => {
    col.forEach((n, ri) => {
      const totalH = col.length * rowH;
      const startY = (H - totalH) / 2 + rowH / 2;
      pos.set(n.id, { x: ci * colW + colW / 2, y: startY + ri * rowH });
    });
  });

  if (nodes.length === 0) {
    return (
      <Card className="flex min-h-40 items-center justify-center text-center">
        <p className="max-w-sm text-sm text-muted">Peta hubungan antarbagian akan tampil di sini. Mulailah menambahkan elemen pertama — umumnya dari <span className="font-semibold text-ink">masalah penelitian</span>.</p>
      </Card>
    );
  }

  return (
    <Card className="overflow-x-auto p-3">
      <svg viewBox={`0 0 ${W} ${H}`} className="min-w-[700px]" role="img" aria-label="Peta hubungan antarbagian penelitian">
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--muted)" />
          </marker>
        </defs>
        {TYPE_ORDER.map((t, ci) => (
          <text key={t} x={ci * colW + colW / 2} y={18} textAnchor="middle" fontSize={11} fontWeight={700} fill={TYPE_META[t].color}>
            {TYPE_META[t].label.toUpperCase()}
          </text>
        ))}
        {edges.map((e) => {
          const f = pos.get(e.from);
          const t = pos.get(e.to);
          if (!f || !t) return null;
          const x1 = f.x + (t.x >= f.x ? boxW / 2 : -boxW / 2);
          const x2 = t.x + (t.x >= f.x ? -boxW / 2 : boxW / 2);
          const mx = (x1 + x2) / 2;
          return (
            <g key={`${e.from}-${e.to}`}>
              <path d={`M${x1},${f.y} C${mx},${f.y} ${mx},${t.y} ${x2},${t.y}`} fill="none" stroke="var(--muted)" strokeWidth={1.5} opacity={0.55} markerEnd="url(#arrow)" />
              <text x={mx} y={(f.y + t.y) / 2 - 4} textAnchor="middle" fontSize={9} fill="var(--muted)">{e.kind}</text>
            </g>
          );
        })}
        {nodes.map((n) => {
          const p = pos.get(n.id)!;
          const meta = TYPE_META[n.type];
          const label = n.text.length > 22 ? n.text.slice(0, 21) + '…' : n.text;
          return (
            <g key={n.id}>
              <title>{n.text}</title>
              <rect x={p.x - boxW / 2} y={p.y - boxH / 2} width={boxW} height={boxH} rx={12} fill="var(--surface)" stroke={meta.color} strokeWidth={2} />
              <rect x={p.x - boxW / 2} y={p.y - boxH / 2} width={5} height={boxH} rx={2.5} fill={meta.color} />
              <text x={p.x + 3} y={p.y + 4} textAnchor="middle" fontSize={10.5} fontWeight={600} fill="var(--ink)">{label}</text>
            </g>
          );
        })}
      </svg>
    </Card>
  );
}