import { Heart, MessageSquare, Share2 } from 'lucide-react';
import { useState } from 'react';
import type { FirmwareFile, RepairGuide } from '../types';

interface GuideDetailViewProps {
  guides: RepairGuide[];
  selectedGuideId: string;
  onSelectGuide: (id: string) => void;
  recentFiles: FirmwareFile[];
  onJumpToChip: (chipId: string) => void;
  onDownloadFile: (file: FirmwareFile) => void;
  onLikeGuide: (id: string) => void;
}

export function GuideDetailView({
  guides,
  selectedGuideId,
  onSelectGuide,
  recentFiles,
  onJumpToChip,
  onDownloadFile,
  onLikeGuide,
}: GuideDetailViewProps) {
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState(false);

  const activeGuide = guides.find((g) => g.id === selectedGuideId) ?? guides[0];
  if (!activeGuide) return null;

  const handleLike = () => {
    if (likedIds[activeGuide.id]) return;
    setLikedIds((prev) => ({ ...prev, [activeGuide.id]: true }));
    onLikeGuide(activeGuide.id);
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      setCopiedId(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      {/* Editorial 2-column split matching the right half of the reference photo */}
      <div className="grid gap-10 lg:grid-cols-12">
        {/* Main Editorial Article Column */}
        <article className="min-w-0 lg:col-span-8">
          <div className="border-b border-slate-200 pb-6 dark:border-white/[0.08]">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-[#dc1849] dark:text-[#ff4775]">{activeGuide.kicker}</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onJumpToChip(activeGuide.controllerId)}
                className="cursor-pointer font-mono font-semibold text-slate-800 hover:text-[#dc1849] dark:text-slate-200 dark:hover:text-[#ff4775]"
              >
                {activeGuide.controllerId}
              </button>
              <span aria-hidden="true">·</span>
              <span>Oleh {activeGuide.author}</span>
              <span aria-hidden="true">·</span>
              <span>{activeGuide.date}</span>
            </div>

            <h1 className="mt-3 text-balance text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {activeGuide.title}
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {activeGuide.introParagraph}
            </p>
          </div>

          {/* Embedded Hardware Reference Visual (styled like the photo's dark media frame) */}
          <div className="mt-8 overflow-hidden rounded border border-slate-200 bg-[#14171f] dark:border-white/[0.08]">
            <div className="relative aspect-[16/9] w-full overflow-hidden">
              <img
                src={activeGuide.imageUrl}
                alt={activeGuide.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover opacity-85"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 bg-[#12141a] px-5 py-3 text-xs text-white">
              <div>
                <span className="text-slate-400">Referensi Chip: </span>
                <span className="font-mono font-semibold">{activeGuide.controllerId}</span>
              </div>
              <button
                type="button"
                onClick={() => onJumpToChip(activeGuide.controllerId)}
                className="cursor-pointer font-semibold text-sky-400 hover:underline"
              >
                Cari Utility {activeGuide.controllerId} →
              </button>
            </div>
          </div>

          {/* Numbered Editorial Sections (01, 02, 03, 04 — matching photo typography) */}
          <div className="mt-10 space-y-9">
            {activeGuide.sections.map((sec) => (
              <section key={sec.number} className="max-w-2xl">
                <div className="flex items-baseline gap-4">
                  <span className="font-mono text-sm font-semibold text-slate-400 tabular-nums dark:text-slate-500">
                    {sec.number}
                  </span>
                  <div className="flex-1">
                    <h2 className="text-base font-semibold leading-snug text-slate-900 sm:text-lg dark:text-white">
                      {sec.heading}
                    </h2>
                    <p className="mt-2 text-xs font-medium text-slate-700 dark:text-slate-300">{sec.lead}</p>
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {sec.detail}{' '}
                      {sec.highlightUrlText && sec.highlightTargetController && (
                        <button
                          type="button"
                          onClick={() => onJumpToChip(sec.highlightTargetController!)}
                          className="cursor-pointer font-medium text-sky-600 underline decoration-sky-500/70 underline-offset-4 hover:text-sky-500 dark:text-sky-400"
                        >
                          {sec.highlightUrlText}
                        </button>
                      )}
                    </p>
                  </div>
                </div>
              </section>
            ))}
          </div>

          {/* Bottom Engagement Row (matching photo crimson Likes button) */}
          <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-6 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={handleLike}
              className={`inline-flex cursor-pointer items-center gap-2 rounded px-4 py-2 text-xs font-semibold transition-colors ${
                likedIds[activeGuide.id]
                  ? 'bg-[#b9143d] text-white'
                  : 'bg-[#e81c4f] text-white hover:bg-[#cf1442]'
              }`}
            >
              <Heart className="h-3.5 w-3.5" />
              <span className="tabular-nums">Suka · {activeGuide.likes}</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex cursor-pointer items-center gap-2 rounded border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:bg-[#181b22] dark:text-slate-200 dark:hover:bg-white/5"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>{copiedId ? 'Tautan Disalin' : 'Bagikan Panduan'}</span>
            </button>

            <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
              <MessageSquare className="h-3.5 w-3.5" />
              {activeGuide.commentsCount} catatan komunitas
            </span>
          </div>
        </article>

        {/* Right Sidebar: Guide Switcher + Recent Files */}
        <aside className="min-w-0 lg:col-span-4 space-y-6">
          <div className="rounded border border-slate-200 bg-white dark:border-white/[0.08] dark:bg-[#181b22]">
            <div className="border-b border-slate-200 px-5 py-3.5 dark:border-white/[0.07]">
              <h2 className="text-xs font-bold tracking-wider text-slate-700 dark:text-slate-200">
                PANDUAN PERBAIKAN LAINNYA
              </h2>
            </div>
            <div className="divide-y divide-slate-200/80 dark:divide-white/[0.06]">
              {guides.map((g) => {
                const active = g.id === activeGuide.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onSelectGuide(g.id)}
                    className={`flex w-full cursor-pointer items-start gap-3 px-5 py-3.5 text-left transition-colors ${
                      active
                        ? 'bg-[#e81c4f]/10 text-[#dc1849] dark:text-[#ff4775]'
                        : 'hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                    }`}
                  >
                    <div className="mt-0.5 h-10 w-12 shrink-0 overflow-hidden rounded bg-[#111318]">
                      <img
                        src={g.imageUrl}
                        alt={g.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover opacity-80"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-xs font-semibold text-slate-900 dark:text-white">{g.title}</p>
                      <p className="mt-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {g.controllerId} · {g.date}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded border border-slate-200 bg-white dark:border-white/[0.08] dark:bg-[#181b22]">
            <div className="border-b border-slate-200 px-5 py-3.5 dark:border-white/[0.07]">
              <h2 className="text-xs font-bold tracking-wider text-slate-700 dark:text-slate-200">
                FILE TERKAIT ARSIP
              </h2>
            </div>
            <div className="divide-y divide-slate-200/80 dark:divide-white/[0.06]">
              {recentFiles.slice(0, 4).map((file) => (
                <button
                  key={file.id}
                  type="button"
                  onClick={() => onDownloadFile(file)}
                  className="block w-full cursor-pointer px-5 py-3 text-left hover:bg-slate-50 dark:hover:bg-white/[0.03]"
                >
                  <p className="truncate font-mono text-xs font-medium text-slate-900 dark:text-slate-100">
                    {file.fileName}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {file.brand} · {file.controllerId}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
