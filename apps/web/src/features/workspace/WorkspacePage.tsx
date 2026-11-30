import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Copy, Download, FileText, History, Link2, Plus, RotateCcw, Save, ScrollText, Trash2 } from 'lucide-react';
import { useStore } from '@/lib/store';
import { ARTIFACT_META, ARTIFACT_ORDER, STAGE_FOR_TYPE, blocksToMarkdown } from '@/lib/artifacts';
import { uid } from '@/lib/engine';
import type { ArtifactVersion, Block, BlockType } from '@/lib/types';
import { AlignmentBuilder } from './AlignmentBuilder';
import { Markdown } from '@/components/Markdown';
import { Button, Card, Chip, Dialog, EmptyState, PageHeader } from '@/components/ui';

type Tab = 'artefak' | 'keselarasan';

export default function WorkspacePage() {
  const artifacts = useStore((s) => s.artifacts);
  const versions = useStore((s) => s.versions);
  const saveArtifact = useStore((s) => s.saveArtifact);
  const toast = useStore((s) => s.toast);
  const project = useStore((s) => s.projects[0]);

  const [params, setParams] = useSearchParams();
  const tipeParam = params.get('tipe');
  const tab: Tab = params.get('tab') === 'keselarasan' ? 'keselarasan' : 'artefak';
  const setTab = (next: Tab) => {
    const updated = new URLSearchParams(params);
    if (next === 'keselarasan') updated.set('tab', 'keselarasan');
    else updated.delete('tab');
    setParams(updated, { replace: true });
  };
  // Tautan dari Proposal (`?tipe=hipotesis`) langsung membuka artefak yang dimaksud.
  const [selected, setSelected] = useState<BlockType>(() => (ARTIFACT_ORDER.includes(tipeParam as BlockType) ? (tipeParam as BlockType) : 'masalah'));
  const [draftBlocks, setDraftBlocks] = useState<Block[] | null>(null);
  const [note, setNote] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [previewVersion, setPreviewVersion] = useState<ArtifactVersion | null>(null);

  const artifact = artifacts.find((a) => a.projectId === project?.id && a.type === selected);
  const blocks = draftBlocks ?? artifact?.blocks ?? [];
  const dirty = draftBlocks !== null;
  const meta = ARTIFACT_META[selected];

  const artifactVersions = useMemo(
    () => versions.filter((v) => v.artifactId === artifact?.id).slice().reverse(),
    [versions, artifact?.id],
  );

  const selectType = (t: BlockType) => {
    if (dirty && !window.confirm('Masih ada perubahan yang belum disimpan. Yakin ingin pindah dan mengabaikannya?')) return;
    setSelected(t);
    setDraftBlocks(null);
    setNote('');
  };

  const editBlock = (id: string, text: string) => {
    setDraftBlocks(blocks.map((b) => (b.id === id ? { ...b, text } : b)));
  };

  const addBlock = () => {
    setDraftBlocks([...blocks, { id: uid(), type: selected, text: '' }]);
  };

  const removeBlock = (id: string) => {
    setDraftBlocks(blocks.filter((b) => b.id !== id));
  };

  const save = () => {
    const cleaned = blocks.filter((b) => b.text.trim().length > 0);
    saveArtifact(selected, STAGE_FOR_TYPE[selected], meta.title, cleaned, note.trim() || 'Perubahan disimpan');
    setDraftBlocks(null);
    setNote('');
    toast(`Artefak "${meta.title}" tersimpan sebagai versi baru.`, 'success');
  };

  const exportMarkdown = () => {
    const md = blocksToMarkdown(meta.title, blocks);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selected}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyMarkdown = async () => {
    await navigator.clipboard.writeText(blocksToMarkdown(meta.title, blocks));
    toast('Markdown disalin ke clipboard.', 'success');
  };

  const restore = (v: ArtifactVersion) => {
    setDraftBlocks(v.blocks.map((b) => ({ ...b })));
    setPreviewVersion(null);
    setHistoryOpen(false);
    toast('Versi terdahulu dimuat ke editor. Simpan untuk menjadikannya versi terbaru.', 'info');
  };

  const filledCount = ARTIFACT_ORDER.filter((t) => artifacts.some((a) => a.projectId === project?.id && a.type === t && a.blocks.some((b) => b.text.trim()))).length;

  return (
    <div>
      <PageHeader
        title={tab === 'keselarasan' ? 'Cek Konsistensi Rancangan' : 'Ruang Kerja'}
        subtitle={tab === 'keselarasan'
          ? 'Periksa apakah masalah, pertanyaan, tujuan, variabel, dan metode saling mendukung. Hasilnya adalah pengingat awal, bukan penilaian otomatis atas mutu penelitian.'
          : project ? `Proyek: ${project.title}. Simpan rumusan, keputusan, catatan, dan draf penelitian di satu tempat. Semua perubahan tersimpan lokal beserta riwayat versinya.` : 'Satu penelitian, satu ruang kerja.'}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Chip className="bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">{filledCount}/{ARTIFACT_ORDER.length} artefak terisi</Chip>
            <Link to="/proposal"><Button variant="secondary" size="sm"><ScrollText size={15} /> Proposal</Button></Link>
          </div>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-1.5">
        <button onClick={() => setTab('artefak')} className={`flex min-h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold ${tab === 'artefak' ? 'bg-brand-600 text-white shadow-sm' : 'bg-surface2 text-muted hover:text-ink'}`}>
          <FileText size={15} /> Hasil kerja
        </button>
        <button onClick={() => setTab('keselarasan')} className={`flex min-h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold ${tab === 'keselarasan' ? 'bg-brand-600 text-white shadow-sm' : 'bg-surface2 text-muted hover:text-ink'}`}>
          <Link2 size={15} /> Cek konsistensi rancangan
        </button>
        <Link to="/praktik" className="ml-auto inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-brand-700 hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-brand-900/30">Pusat Praktik Penelitian</Link>
      </div>

      {tab === 'keselarasan' && <AlignmentBuilder />}

      {tab === 'artefak' && (
        <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
          <Card className="h-fit p-3">
            <div className="space-y-1">
              {ARTIFACT_ORDER.map((t) => {
                const a = artifacts.find((x) => x.projectId === project?.id && x.type === t);
                const filled = a?.blocks.some((b) => b.text.trim());
                return (
                  <button
                    key={t}
                    onClick={() => selectType(t)}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm transition-all ${selected === t ? 'bg-brand-50 font-semibold text-brand-700 dark:bg-brand-900/40 dark:text-brand-300' : 'hover:bg-surface2'}`}
                  >
                    <span className={`h-2 w-2 shrink-0 rounded-full ${filled ? 'bg-ok' : 'bg-line'}`} />
                    <span className="flex-1">{ARTIFACT_META[t].title}</span>
                    {a && <span className="text-[0.65rem] text-muted">{a.blocks.length} blok</span>}
                  </button>
                );
              })}
            </div>
          </Card>

          <div className="space-y-4">
            <Card>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold">{meta.title}</h2>
                  <p className="text-sm text-muted">{meta.desc}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Button size="sm" variant="ghost" onClick={() => setHistoryOpen(true)} disabled={!artifact}>
                    <History size={14} /> Riwayat ({artifactVersions.length})
                  </Button>
                  <Button size="sm" variant="ghost" onClick={exportMarkdown} disabled={blocks.length === 0}>
                    <Download size={14} /> .md
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => void copyMarkdown()} disabled={blocks.length === 0}>
                    <Copy size={14} /> Salin
                  </Button>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                {blocks.length === 0 && (
                  <div className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">
                    Belum ada isi. {selected === 'catatan' ? 'Catatan yang Anda tulis di setiap modul akan tampil di sini.' : selected === 'refleksi' ? 'Refleksi tiap tahap tampil di sini setelah Anda menyimpannya dari halaman tahap.' : selected === 'laporan' ? 'Laporan dari Olah & Analisis Data dan Rancang Penelitian akan tampil di sini.' : 'Mulai tuliskan blok pertama. Konsistensi lebih penting daripada kesempurnaan.'}
                  </div>
                )}
                {blocks.map((b, i) => (
                  <div key={b.id} className="rounded-xl border border-line bg-surface p-3">
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-[0.65rem] font-bold uppercase tracking-wide text-muted">Blok {i + 1}</span>
                      <button onClick={() => removeBlock(b.id)} aria-label="Hapus blok" className="text-muted hover:text-bad"><Trash2 size={14} /></button>
                    </div>
                    <textarea
                      value={b.text}
                      onChange={(e) => editBlock(b.id, e.target.value)}
                      rows={Math.max(3, Math.min(10, b.text.split('\n').length + 1))}
                      placeholder="Tuliskan isi artefak di sini (mendukung **tebal**, *miring*, dan daftar dengan tanda -)"
                      className="w-full resize-y rounded-lg border border-transparent bg-transparent text-sm leading-relaxed focus:border-brand-400 focus:outline-none"
                    />
                  </div>
                ))}
                <Button variant="secondary" size="sm" onClick={addBlock}><Plus size={15} /> Tambah blok</Button>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Catatan versi (opsional), mis. revisi setelah umpan balik pembimbing"
                  className="min-h-10 flex-1 rounded-xl border border-line bg-surface px-3 text-sm focus:border-brand-400 focus:outline-none"
                />
                <Button onClick={save} disabled={!dirty && blocks.length === 0}>
                  <Save size={15} /> Simpan versi
                </Button>
              </div>
              {dirty && <p className="mt-2 text-xs text-warn">Perubahan belum disimpan.</p>}
            </Card>

            {blocks.length > 0 && (
              <Card>
                <h3 className="mb-2 text-sm font-bold text-muted">Pratinjau</h3>
                <div className="prose-sm space-y-2 text-sm leading-relaxed">
                  {blocks.filter((b) => b.text.trim()).map((b) => (
                    <Markdown key={b.id} text={b.text} />
                  ))}
                </div>
              </Card>
            )}
          </div>
        </div>
      )}

      <Dialog open={historyOpen} onClose={() => setHistoryOpen(false)} title={`Riwayat versi — ${meta.title}`} wide>
        {artifactVersions.length === 0 ? (
          <p className="text-sm text-muted">Belum ada versi tersimpan.</p>
        ) : (
          <div className="space-y-2">
            {artifactVersions.map((v, i) => (
              <div key={v.id} className="flex items-center gap-3 rounded-xl bg-surface2 px-3 py-2.5">
                <div className="flex-1">
                  <div className="text-sm font-semibold">{i === 0 ? 'Versi terbaru' : `Versi ${artifactVersions.length - i}`}</div>
                  <div className="text-xs text-muted">
                    {new Date(v.ts).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · {v.blocks.length} blok · {v.note}
                  </div>
                </div>
                <Button size="sm" variant="ghost" onClick={() => setPreviewVersion(v)}>Lihat</Button>
                <Button size="sm" variant="secondary" onClick={() => restore(v)}><RotateCcw size={13} /> Pulihkan</Button>
              </div>
            ))}
          </div>
        )}
      </Dialog>

      <Dialog open={!!previewVersion} onClose={() => setPreviewVersion(null)} title="Pratinjau versi" wide>
        {previewVersion && (
          <div className="space-y-2 text-sm leading-relaxed">
            {previewVersion.blocks.filter((b) => b.text.trim()).map((b) => (
              <div key={b.id} className="rounded-xl bg-surface2 px-3 py-2">
                <Markdown text={b.text} />
              </div>
            ))}
          </div>
        )}
      </Dialog>

      {artifacts.length === 0 && tab === 'artefak' && blocks.length === 0 && (
        <div className="mt-5">
          <EmptyState
            icon={<FileText size={26} />}
            title="Ruang Kerja siap diisi"
            desc="Artefak adalah inti pembelajaran: setiap tahap menghasilkan dokumen nyata yang tersusun menjadi naskah penelitian Anda. Mulai dari rumusan masalah, atau selesaikan modul agar isinya terisi otomatis."
            action={<Link to="/peta"><Button>Lihat peta kurikulum</Button></Link>}
          />
        </div>
      )}
    </div>
  );
}