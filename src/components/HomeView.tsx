import { ChevronLeft, ChevronRight, Cpu, Download, FileArchive, HardDrive, MessageSquare, User } from 'lucide-react';
import { useState } from 'react';
import type { ControllerBrand, FirmwareFile, FlashMemoryEntry, ForumThread, NavTab, RepairGuide } from '../types';

interface HomeViewProps {
  firmwareFiles: FirmwareFile[];
  flashMemories: FlashMemoryEntry[];
  repairGuides: RepairGuide[];
  forumThreads: ForumThread[];
  onNavigate: (tab: NavTab) => void;
  onSelectBrandAndGo: (brand: ControllerBrand) => void;
  onSelectChipAndGo: (chipId: string, targetTab?: NavTab) => void;
  onOpenGuide: (guideId: string) => void;
  onDownloadFile: (file: FirmwareFile) => void;
}

export function HomeView({
  firmwareFiles,
  flashMemories,
  repairGuides,
  forumThreads,
  onNavigate,
  onSelectBrandAndGo,
  onSelectChipAndGo,
  onOpenGuide,
  onDownloadFile,
}: HomeViewProps) {
  const [stripPage, setStripPage] = useState(0);
  const [catalogBrand, setCatalogBrand] = useState<'ALL' | 'SMI' | 'Yeestor'>('ALL');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const markImageFailed = (key: string) => {
    setFailedImages((prev) => ({ ...prev, [key]: true }));
  };

  // Bottom 4-column strip items built from flash memories & forum highlights (paginated 4 per page)
  const stripItems = [
    ...flashMemories.map((fm) => ({
      id: fm.id,
      kicker: `Flash ID · ${fm.vendor}`,
      title: `${fm.partNumber}`,
      excerpt: `${fm.architecture} (${fm.capacityPerDie}) — kompatibel dengan ${fm.compatibleControllers.join(', ')}.`,
      statLeft: fm.flashIdHex,
      statRight: fm.compatibleControllers[0] ?? 'SMI',
      imageUrl:
        fm.compatibleControllers[0]?.startsWith('YS')
          ? './src/assets/images/banner_yeestor_pcb_1796866119712.jpg'
          : './src/assets/images/guide_nand_bga_1796866121122.jpg',
      accent: fm.id === 'nand-micron-b27a',
      onClick: () => onSelectChipAndGo(fm.compatibleControllers[0] ?? fm.flashIdHex, 'flash'),
    })),
    ...forumThreads.map((th) => ({
      id: th.id,
      kicker: `Forum · ${th.category}`,
      title: th.title,
      excerpt: th.body,
      statLeft: `${th.replies.length} balasan`,
      statRight: th.controllerId,
      imageUrl: './src/assets/images/guide_rom_mode_1796866119953.jpg',
      accent: false,
      onClick: () => onNavigate('forum'),
    })),
  ];

  const totalPages = Math.max(1, Math.ceil(stripItems.length / 4));
  const safePage = stripPage % totalPages;
  const visibleStrip = stripItems.slice(safePage * 4, safePage * 4 + 4);

  // 6 Bento cards in the 3-column grid (mirroring the photo's 6-card grid + 2 crimson cards)
  const bentoCards = [
    {
      id: repairGuides[0]?.id ?? 'g1',
      title: repairGuides[0]?.title ?? 'Prosedur ROM Mode SMI SM2258XT',
      author: repairGuides[0]?.author ?? 'Black',
      time: repairGuides[0]?.date ?? '14 Mar 2026',
      count: repairGuides[0]?.commentsCount ?? 18,
      imageUrl: repairGuides[0]?.imageUrl ?? './src/assets/images/guide_rom_mode_1796866119953.jpg',
      variant: 'dark-photo' as const,
      onClick: () => onOpenGuide(repairGuides[0]?.id ?? 'guide-smi-rom-mode'),
    },
    {
      id: repairGuides[1]?.id ?? 'g2',
      title: repairGuides[1]?.title ?? 'Flashing Controller Yeestor YS9082HP',
      author: repairGuides[1]?.author ?? 'Black',
      time: repairGuides[1]?.date ?? '09 Mar 2026',
      count: repairGuides[1]?.commentsCount ?? 12,
      imageUrl: repairGuides[1]?.imageUrl ?? './src/assets/images/banner_yeestor_pcb_1796866119712.jpg',
      variant: 'crimson' as const,
      onClick: () => onOpenGuide(repairGuides[1]?.id ?? 'guide-yeestor-ys9082'),
    },
    {
      id: repairGuides[2]?.id ?? 'g3',
      title: repairGuides[2]?.title ?? 'Teknik Reball & Tegangan VCCQ NAND BGA-152',
      author: repairGuides[2]?.author ?? 'Esa',
      time: repairGuides[2]?.date ?? '02 Mar 2026',
      count: repairGuides[2]?.commentsCount ?? 15,
      imageUrl: repairGuides[2]?.imageUrl ?? './src/assets/images/guide_nand_bga_1796866121122.jpg',
      variant: 'dark-photo' as const,
      onClick: () => onOpenGuide(repairGuides[2]?.id ?? 'guide-bga-nand-swap'),
    },
    {
      id: 'card-smi-lookup',
      title: 'Daftar Lengkap MPTool SM2258XT, SM2259XT & SM2259XT2',
      author: 'Arsip SMI',
      time: `${firmwareFiles.filter((f) => f.brand === 'SMI').length} file aktif`,
      count: firmwareFiles.filter((f) => f.brand === 'SMI').length,
      imageUrl: './src/assets/images/banner_smi_controller_1796866120267.jpg',
      variant: 'dark-photo' as const,
      onClick: () => onSelectBrandAndGo('SMI'),
    },
    {
      id: 'card-flash-db',
      title: 'Basis Data 6-Byte Hex Flash ID (Intel, Micron, Kioxia, YMTC)',
      author: 'Database NAND',
      time: `${flashMemories.length} chip tercatat`,
      count: flashMemories.length,
      imageUrl: './src/assets/images/guide_nand_bga_1796866121122.jpg',
      variant: 'dark-photo' as const,
      onClick: () => onNavigate('flash'),
    },
    {
      id: repairGuides[3]?.id ?? 'g4',
      title: repairGuides[3]?.title ?? 'Membaca Kode Hex Flash ID & Memilih File MPTool',
      author: repairGuides[3]?.author ?? 'Amaxx',
      time: repairGuides[3]?.date ?? '21 Feb 2026',
      count: repairGuides[3]?.commentsCount ?? 9,
      imageUrl: './src/assets/images/banner_smi_controller_1796866120267.jpg',
      variant: 'crimson' as const,
      onClick: () => onOpenGuide(repairGuides[3]?.id ?? 'guide-flash-id-reading'),
    },
  ];

  const smiFiles = firmwareFiles.filter((f) => f.brand === 'SMI').slice(0, 3);
  const ysFiles = firmwareFiles.filter((f) => f.brand === 'Yeestor').slice(0, 3);
  const recentFiles = [
    ...smiFiles.flatMap((file, i) => (ysFiles[i] ? [file, ysFiles[i]] : [file])),
    ...ysFiles.slice(smiFiles.length),
  ].slice(0, 6);

  const allSmiFiles = firmwareFiles.filter((f) => f.brand === 'SMI');
  const allYsFiles = firmwareFiles.filter((f) => f.brand === 'Yeestor');

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      {/* Row 1: Two Featured Hero Showcase Banners (matching photo top row) */}
      <section aria-label="Sorotan Arsip Controller" className="grid gap-5 md:grid-cols-2">
        {/* Left Banner: SMI Controller */}
        <div className="group relative flex min-h-[210px] min-w-0 flex-col items-center justify-center overflow-hidden rounded border border-slate-200 bg-[#14171f] p-6 text-center dark:border-white/[0.08]">
          {!failedImages['hero-smi'] ? (
            <img
              src="./src/assets/images/banner_smi_controller_1796866120267.jpg"
              alt="PCB SSD dengan controller Silicon Motion"
              referrerPolicy="no-referrer"
              onError={() => markImageFailed('hero-smi')}
              className="absolute inset-0 h-full w-full object-cover opacity-35 transition-transform duration-300 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#1b1f2a] to-[#0f1117]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#111318]/90 via-[#111318]/55 to-[#111318]/70" />

          <div className="relative z-10 flex max-w-md flex-col items-center">
            <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white">
              <Cpu className="h-4 w-4" />
            </div>
            <h1 className="text-balance text-xl font-bold tracking-tight text-white sm:text-2xl">
              SILICON MOTION · ARSIP SMI
            </h1>
            <p className="mt-1.5 text-xs text-slate-300">
              SM2235AB – SM2259XT3 · SM2260 – SM2269XT · SM2320 / SM2322
            </p>
            <button
              type="button"
              onClick={() => onSelectBrandAndGo('SMI')}
              className="mt-4 cursor-pointer rounded border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white hover:text-slate-900"
            >
              Telusuri File SMI
            </button>
          </div>
        </div>

        {/* Right Banner: Yeestor Controller with crimson split CTA */}
        <div className="group relative flex min-h-[210px] min-w-0 items-center overflow-hidden rounded border border-slate-200 bg-[#14171f] p-6 dark:border-white/[0.08]">
          {!failedImages['hero-yeestor'] ? (
            <img
              src="./src/assets/images/banner_yeestor_pcb_1796866119712.jpg"
              alt="PCB SSD controller Yeestor YS9082"
              referrerPolicy="no-referrer"
              onError={() => markImageFailed('hero-yeestor')}
              className="absolute inset-0 h-full w-full object-cover opacity-40 transition-transform duration-300 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#1c1f28] to-[#111318]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-[#111318]/95 via-[#111318]/75 to-transparent" />

          <div className="relative z-10 max-w-sm">
            <h2 className="text-balance text-xl font-bold tracking-tight text-white sm:text-2xl">
              YEESTOR YS908X SUITE
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              Daftar file utility MPTool, RDT Sorting, dan firmware untuk controller YS9082HC, YS9082HP, YS9082HT,
              YS9083XT, YS9085N, dan YS9205 beserta tautan Google Drive yang tersedia.
            </p>
            <div className="mt-4 inline-flex overflow-hidden rounded">
              <span className="bg-white px-3 py-1.5 font-mono text-xs font-bold text-[#dc1849] tabular-nums">
                {firmwareFiles.filter((f) => f.brand === 'Yeestor').length} FILE
              </span>
              <button
                type="button"
                onClick={() => onSelectBrandAndGo('Yeestor')}
                className="cursor-pointer bg-[#e81c4f] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#cf1442]"
              >
                + BUKA ARSIP
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Row 2: Main 2/3 Bento Grid + 1/3 Recent Files Sidebar (matching photo center block) */}
      <section aria-label="Panduan dan Daftar File Terbaru" className="mt-10 grid gap-6 lg:grid-cols-12">
        {/* Left 8 cols: 3-column bento cards */}
        <div className="min-w-0 lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-slate-500 dark:text-slate-400" />
              <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
                Panduan &amp; Rilis Unggulan
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('guides')}
              className="cursor-pointer whitespace-nowrap shrink-0 text-xs font-medium text-slate-600 hover:text-[#dc1849] dark:text-slate-400 dark:hover:text-[#ff4775]"
            >
              Semua panduan
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {bentoCards.map((card) => {
              const isCrimson = card.variant === 'crimson';
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={card.onClick}
                  className={`group relative flex min-h-[215px] min-w-0 cursor-pointer flex-col justify-between overflow-hidden rounded border text-left transition-transform duration-150 hover:-translate-y-0.5 ${
                    isCrimson
                      ? 'border-[#e81c4f] bg-[#e81c4f] text-white'
                      : 'border-slate-200 bg-[#181b22] text-white dark:border-white/[0.08]'
                  }`}
                >
                  {!isCrimson && !failedImages[card.id] && (
                    <img
                      src={card.imageUrl}
                      alt={card.title}
                      referrerPolicy="no-referrer"
                      onError={() => markImageFailed(card.id)}
                      className="absolute inset-0 h-full w-full object-cover opacity-35 transition-opacity group-hover:opacity-45"
                    />
                  )}
                  <div
                    className={`absolute inset-0 ${
                      isCrimson
                        ? 'bg-gradient-to-b from-black/10 to-black/25'
                        : 'bg-gradient-to-t from-[#101218]/95 via-[#101218]/60 to-[#101218]/45'
                    }`}
                  />

                  <div className="relative z-10 flex items-center justify-between p-4 text-[11px] opacity-85">
                    <span>{card.time}</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <MessageSquare className="h-3 w-3" />
                      {card.count}
                    </span>
                  </div>

                  <div className="relative z-10 p-4 pt-6">
                    <p className="text-[11px] opacity-85">oleh {card.author}</p>
                    <h3 className="mt-1 line-clamp-3 text-sm font-semibold leading-snug text-white">
                      {card.title}
                    </h3>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right 4 cols: Vertical Sidebar ("FILE TERBARU" matching "ARTICLES" sidebar in photo) */}
        <aside className="min-w-0 lg:col-span-4 flex flex-col justify-between rounded border border-slate-200 bg-white dark:border-white/[0.08] dark:bg-[#181b22]">
          <div>
            <div className="border-b border-slate-200 px-5 py-3.5 dark:border-white/[0.07]">
              <h2 className="text-xs font-bold tracking-wider text-slate-700 dark:text-slate-200">
                FILE TERBARU (SMI &amp; YEESTOR)
              </h2>
            </div>

            <div className="divide-y divide-slate-200/80 dark:divide-white/[0.06]">
              {recentFiles.map((file, idx) => {
                const highlightRow = idx === 1;
                return (
                  <button
                    key={file.id}
                    type="button"
                    onClick={() => onDownloadFile(file)}
                    className="flex w-full cursor-pointer items-center gap-3.5 px-5 py-3.5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.03]"
                  >
                    <div
                      className={`flex h-11 w-12 shrink-0 flex-col items-center justify-center rounded font-mono text-[10px] font-bold ${
                        highlightRow
                          ? 'bg-[#e81c4f] text-white'
                          : 'bg-slate-100 text-slate-700 dark:bg-[#111318] dark:text-slate-300'
                      }`}
                    >
                      <span>{file.brand === 'SMI' ? 'SMI' : 'YS'}</span>
                      <span className="text-[9px] font-normal opacity-80">{file.version.slice(0, 5)}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-mono text-xs font-medium text-slate-900 dark:text-slate-100">
                        {file.fileName}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {file.controllerId} <span aria-hidden="true">·</span> {file.category}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-slate-200 p-4 dark:border-white/[0.07]">
            <button
              type="button"
              onClick={() => onNavigate('firmware')}
              className="w-full cursor-pointer rounded bg-[#e81c4f] py-2.5 text-xs font-semibold tracking-wider text-white transition-colors hover:bg-[#cf1442]"
            >
              LIHAT SEMUA FILE
            </button>
          </div>
        </aside>
      </section>

      {/* Row 2.5: Complete SMI & Yeestor Firmware Tools Directory */}
      <section aria-label="Daftar Lengkap Tools Firmware SMI dan Yeestor" className="mt-12">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-white/[0.08]">
          <div>
            <div className="flex items-center gap-2">
              <FileArchive className="h-4 w-4 text-[#dc1849] dark:text-[#ff4775]" />
              <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
                Daftar Lengkap Tools Firmware (SMI &amp; Yeestor)
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Menampilkan seluruh {firmwareFiles.length} file MPTool, RDT/Sorting, dan firmware ({allSmiFiles.length} SMI
              {' · '}
              {allYsFiles.length} Yeestor · {firmwareFiles.filter((f) => Boolean(f.downloadUrl)).length} tersedia di Google Drive).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded border border-slate-200 bg-white p-0.5 dark:border-white/10 dark:bg-[#181b22]">
              {(
                [
                  { id: 'ALL', label: `Semua (${firmwareFiles.length})` },
                  { id: 'SMI', label: `SMI (${allSmiFiles.length})` },
                  { id: 'Yeestor', label: `Yeestor / YS (${allYsFiles.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCatalogBrand(tab.id)}
                  className={`cursor-pointer whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                    catalogBrand === tab.id
                      ? 'bg-[#e81c4f] text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-8">
          {(catalogBrand === 'ALL' || catalogBrand === 'SMI') && (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-mono text-xs font-bold tracking-wider text-slate-800 dark:text-slate-200">
                  SILICON MOTION (SMI) · {allSmiFiles.length} FILE
                </h3>
                <button
                  type="button"
                  onClick={() => onSelectBrandAndGo('SMI')}
                  className="cursor-pointer text-xs font-medium text-[#dc1849] hover:underline dark:text-[#ff4775]"
                >
                  Buka tabel penuh SMI
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {allSmiFiles.map((file) => (
                  <div
                    key={file.id}
                    className="flex min-w-0 flex-col justify-between rounded border border-slate-200 bg-white p-3.5 transition-colors hover:border-slate-300 dark:border-white/[0.08] dark:bg-[#181b22] dark:hover:border-white/20"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectChipAndGo(file.controllerId, 'firmware')}
                          className="cursor-pointer font-mono text-[11px] font-bold text-[#dc1849] hover:underline dark:text-[#ff4775]"
                        >
                          {file.controllerId}
                        </button>
                        <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                          {file.category} · {file.version}
                        </span>
                      </div>
                      <p className="mt-1.5 truncate font-mono text-xs font-semibold text-slate-900 dark:text-white" title={file.fileName}>
                        {file.fileName}
                      </p>
                      <p className="mt-1 line-clamp-1 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                        {file.nandSupport}
                      </p>
                      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                        {file.notes}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 dark:border-white/[0.06]">
                      <span className="font-mono text-[10px] text-slate-500 tabular-nums dark:text-slate-400">
                        {file.fileSize} · {file.releaseDate}
                      </span>
                      {file.downloadUrl ? (
                        <button
                          type="button"
                          onClick={() => onDownloadFile(file)}
                          aria-label={`Unduh ${file.fileName}`}
                          className="inline-flex cursor-pointer items-center gap-1 rounded bg-[#e81c4f] px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-[#cf1442]"
                        >
                          <Download className="h-3 w-3" />
                          <span>Unduh</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onDownloadFile(file)}
                          aria-label={`Detail ${file.fileName}`}
                          className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-300 bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-500 transition-colors hover:bg-slate-200 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-400"
                        >
                          <span>Kosong</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(catalogBrand === 'ALL' || catalogBrand === 'Yeestor') && (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-mono text-xs font-bold tracking-wider text-slate-800 dark:text-slate-200">
                  YEESTOR / SILICONGO (YS) · {allYsFiles.length} FILE
                </h3>
                <button
                  type="button"
                  onClick={() => onSelectBrandAndGo('Yeestor')}
                  className="cursor-pointer text-xs font-medium text-[#dc1849] hover:underline dark:text-[#ff4775]"
                >
                  Buka tabel penuh Yeestor
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {allYsFiles.map((file) => (
                  <div
                    key={file.id}
                    className="flex min-w-0 flex-col justify-between rounded border border-slate-200 bg-white p-3.5 transition-colors hover:border-slate-300 dark:border-white/[0.08] dark:bg-[#181b22] dark:hover:border-white/20"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectChipAndGo(file.controllerId, 'firmware')}
                          className="cursor-pointer font-mono text-[11px] font-bold text-[#dc1849] hover:underline dark:text-[#ff4775]"
                        >
                          {file.controllerId}
                        </button>
                        <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                          {file.category} · {file.version}
                        </span>
                      </div>
                      <p className="mt-1.5 truncate font-mono text-xs font-semibold text-slate-900 dark:text-white" title={file.fileName}>
                        {file.fileName}
                      </p>
                      <p className="mt-1 line-clamp-1 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                        {file.nandSupport}
                      </p>
                      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                        {file.notes}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 dark:border-white/[0.06]">
                      <span className="font-mono text-[10px] text-slate-500 tabular-nums dark:text-slate-400">
                        {file.fileSize} · {file.releaseDate}
                      </span>
                      {file.downloadUrl ? (
                        <button
                          type="button"
                          onClick={() => onDownloadFile(file)}
                          aria-label={`Unduh ${file.fileName}`}
                          className="inline-flex cursor-pointer items-center gap-1 rounded bg-[#e81c4f] px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-[#cf1442]"
                        >
                          <Download className="h-3 w-3" />
                          <span>Unduh</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onDownloadFile(file)}
                          aria-label={`Detail ${file.fileName}`}
                          className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-300 bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-500 transition-colors hover:bg-slate-200 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-400"
                        >
                          <span>Kosong</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Row 3: 4-Column Bottom Strip with Prev/Next arrows (matching photo bottom row) */}
      <section aria-label="Basis Data Flash dan Diskusi Terbaru" className="mt-12">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-slate-500 dark:text-slate-400" />
            <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
              Flash Memory &amp; Catatan Diskusi
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Halaman sebelumnya"
              onClick={() => setStripPage((prev) => (prev - 1 + totalPages) % totalPages)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 transition-colors hover:border-[#e81c4f] hover:text-[#dc1849] dark:border-white/15 dark:bg-[#181b22] dark:text-slate-300 dark:hover:border-[#e81c4f]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Halaman berikutnya"
              onClick={() => setStripPage((prev) => (prev + 1) % totalPages)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 transition-colors hover:border-[#e81c4f] hover:text-[#dc1849] dark:border-white/15 dark:bg-[#181b22] dark:text-slate-300 dark:hover:border-[#e81c4f]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {visibleStrip.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className="group flex min-w-0 cursor-pointer flex-col overflow-hidden rounded border border-slate-200 bg-white text-left transition-colors hover:border-slate-300 dark:border-white/[0.08] dark:bg-[#181b22] dark:hover:border-white/20"
            >
              <div className={`relative h-28 w-full overflow-hidden ${item.accent ? 'bg-[#e81c4f]' : 'bg-[#12141a]'}`}>
                {!failedImages[item.id] && (
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    onError={() => markImageFailed(item.id)}
                    className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                      item.accent ? 'opacity-25 mix-blend-multiply' : 'opacity-45'
                    }`}
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                <span className="absolute left-3.5 top-3 text-[11px] font-medium text-white/90">
                  {item.kicker}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.excerpt}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 font-mono text-[11px] text-slate-500 tabular-nums dark:border-white/[0.06] dark:text-slate-400">
                  <span className="truncate">{item.statLeft}</span>
                  <span className="shrink-0 font-semibold text-[#dc1849] dark:text-[#ff4775]">{item.statRight}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Row 4: Clean Editorial Footer (matching photo bottom layout) */}
      <footer className="mt-14 border-t border-slate-200 pt-10 pb-6 dark:border-white/[0.07]">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <h3 className="text-xs font-bold tracking-wider text-slate-900 dark:text-white">ARSIP FIRMWARE</h3>
            <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li>
                <button type="button" onClick={() => onSelectBrandAndGo('SMI')} className="cursor-pointer hover:text-[#e81c4f]">
                  Silicon Motion (SMI)
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onSelectBrandAndGo('Yeestor')} className="cursor-pointer hover:text-[#e81c4f]">
                  Yeestor / SiliconGo
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('firmware')} className="cursor-pointer hover:text-[#e81c4f]">
                  Semua Utility MPTool
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold tracking-wider text-slate-900 dark:text-white">CHIP POPULER</h3>
            <ul className="mt-3 space-y-2 font-mono text-xs text-slate-600 dark:text-slate-400">
              {['SM2258XT', 'SM2259XT2', 'YS9082HP', 'YS9085N'].map((chip) => (
                <li key={chip}>
                  <button
                    type="button"
                    onClick={() => onSelectChipAndGo(chip, 'firmware')}
                    className="cursor-pointer hover:text-[#e81c4f]"
                  >
                    {chip}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold tracking-wider text-slate-900 dark:text-white">BASIS DATA &amp; FORUM</h3>
            <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li>
                <button type="button" onClick={() => onNavigate('flash')} className="cursor-pointer hover:text-[#e81c4f]">
                  Database Flash ID
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('forum')} className="cursor-pointer hover:text-[#e81c4f]">
                  Forum Diskusi Teknisi
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('guides')} className="cursor-pointer hover:text-[#e81c4f]">
                  Panduan ROM Mode &amp; BGA
                </button>
              </li>
            </ul>
          </div>

          <div className="sm:col-span-2">
            <h3 className="text-xs font-bold tracking-wider text-slate-900 dark:text-white">
              REPOSITORI &amp; INDEKS TEKNISI
            </h3>
            <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              BLACKNANDDEV menghimpun arsip utility MPTool dan firmware SSD controller SMI serta Yeestor dengan tautan
              Google Drive langsung beserta tabel referensi Flash ID untuk membantu diagnosa hardware.
            </p>
            <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-500">
              <FileArchive className="h-3.5 w-3.5" />
              <span>© 2026 BLACKNANDDEV · Portal Firmware &amp; Perbaikan SSD</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
