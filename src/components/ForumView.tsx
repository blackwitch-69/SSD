import { ArrowLeft, CheckCircle2, MessageSquare, Pin, Plus, Send, Trash2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { AuthUser, ForumReply, ForumThread } from '../types';
import { createReply, createThread, deleteThread, toggleThreadSolved } from '../utils/apiClient';

interface ForumViewProps {
  threads: ForumThread[];
  searchQuery: string;
  user: AuthUser | null;
  authToken: string | null;
  onRequestLogin: () => void;
  onJumpToChip: (chipId: string) => void;
  onThreadCreated: (thread: ForumThread) => void;
  onReplyAdded: (threadId: string, reply: ForumReply) => void;
  onThreadUpdated: (thread: ForumThread) => void;
  onThreadDeleted: (threadId: string) => void;
}

const CATEGORIES = ['ALL', 'SMI Controller', 'Yeestor Controller', 'NAND & BGA', 'Umum'] as const;

export function ForumView({
  threads,
  searchQuery,
  user,
  authToken,
  onRequestLogin,
  onJumpToChip,
  onThreadCreated,
  onReplyAdded,
  onThreadUpdated,
  onThreadDeleted,
}: ForumViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [showNewForm, setShowNewForm] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ForumThread['category']>('SMI Controller');
  const [controllerId, setControllerId] = useState('SM2258XT');
  const [body, setBody] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [replyText, setReplyText] = useState('');
  const [replyError, setReplyError] = useState('');
  const [replySubmitting, setReplySubmitting] = useState(false);

  const filteredThreads = threads.filter((t) => selectedCategory === 'ALL' || t.category === selectedCategory);
  const activeThread = threads.find((t) => t.id === activeThreadId) ?? null;

  const handleCreateThread = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!authToken || !user) {
      onRequestLogin();
      return;
    }
    if (!title.trim() || !controllerId.trim() || !body.trim()) {
      setFormError('Judul, ID chip controller, dan isi diskusi wajib diisi.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await createThread(authToken, user, { title, category, controllerId, body });
      onThreadCreated(created);
      setTitle('');
      setBody('');
      setShowNewForm(false);
      setActiveThreadId(created.id);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal membuat topik baru.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeThread) return;
    setReplyError('');
    if (!authToken || !user) {
      onRequestLogin();
      return;
    }
    if (!replyText.trim()) {
      setReplyError('Tulis balasan terlebih dahulu.');
      return;
    }
    setReplySubmitting(true);
    try {
      const created = await createReply(authToken, user, activeThread.id, replyText);
      onReplyAdded(activeThread.id, created);
      setReplyText('');
    } catch (err) {
      setReplyError(err instanceof Error ? err.message : 'Gagal mengirim balasan.');
    } finally {
      setReplySubmitting(false);
    }
  };

  const handleToggleSolved = async (thread: ForumThread) => {
    if (!authToken || !user) return;
    try {
      const updated = await toggleThreadSolved(authToken, user, thread.id, !thread.solved);
      onThreadUpdated(updated);
    } catch {
      // ignore transient network error
    }
  };

  const handleDeleteThread = async (threadId: string) => {
    if (!authToken || !user) return;
    try {
      await deleteThread(authToken, user, threadId);
      onThreadDeleted(threadId);
      if (activeThreadId === threadId) {
        setActiveThreadId(null);
      }
    } catch {
      // ignore transient error
    }
  };

  if (activeThread) {
    const canResolve = user?.role === 'admin' || user?.username === activeThread.author;
    return (
      <div className="mx-auto max-w-[980px] px-4 py-8 sm:px-6">
        <button
          type="button"
          onClick={() => setActiveThreadId(null)}
          className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-600 hover:text-[#dc1849] dark:text-slate-400 dark:hover:text-[#ff4775]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Daftar Forum</span>
        </button>

        <article className="mt-5 rounded border border-slate-200 bg-white p-6 dark:border-white/[0.08] dark:bg-[#181b22]">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-white/[0.07]">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>{activeThread.category}</span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onJumpToChip(activeThread.controllerId)}
                  className="cursor-pointer font-mono font-semibold text-[#dc1849] hover:underline dark:text-[#ff4775]"
                >
                  {activeThread.controllerId}
                </button>
                <span aria-hidden="true">·</span>
                <span>{activeThread.createdAt}</span>
                {activeThread.solved && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Terpecahkan
                    </span>
                  </>
                )}
              </div>
              <h1 className="mt-2 text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                {activeThread.title}
              </h1>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Oleh <strong className="text-slate-800 dark:text-slate-200">{activeThread.author}</strong> (
                {activeThread.authorRole === 'admin' ? 'Admin' : 'Member'})
              </p>
            </div>

            <div className="flex items-center gap-2">
              {canResolve && (
                <button
                  type="button"
                  onClick={() => handleToggleSolved(activeThread)}
                  className="cursor-pointer rounded border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/5"
                >
                  {activeThread.solved ? 'Tandai Belum Selesai' : 'Tandai Terpecahkan'}
                </button>
              )}
              {user?.role === 'admin' && (
                <button
                  type="button"
                  aria-label="Hapus topik"
                  onClick={() => handleDeleteThread(activeThread.id)}
                  className="cursor-pointer rounded border border-slate-300 p-1.5 text-slate-500 hover:border-red-500 hover:text-red-500 dark:border-white/15 dark:text-slate-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {activeThread.body}
          </p>
        </article>

        {/* Replies Section */}
        <section className="mt-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
            Balasan Teknisi ({activeThread.replies.length})
          </h2>

          {activeThread.replies.length === 0 ? (
            <div className="rounded border border-slate-200 bg-white p-6 text-center text-xs text-slate-500 dark:border-white/[0.08] dark:bg-[#181b22] dark:text-slate-400">
              Belum ada balasan. Jadilah yang pertama membantu memecahkan kasus ini.
            </div>
          ) : (
            activeThread.replies.map((reply) => (
              <div
                key={reply.id}
                className="rounded border border-slate-200 bg-white p-5 dark:border-white/[0.08] dark:bg-[#181b22]"
              >
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    <strong className="text-slate-900 dark:text-white">{reply.author}</strong>{' '}
                    <span aria-hidden="true">·</span>{' '}
                    <span className={reply.authorRole === 'admin' ? 'text-[#dc1849] dark:text-[#ff4775]' : ''}>
                      {reply.authorRole === 'admin' ? 'Admin' : 'Member'}
                    </span>
                  </span>
                  <span>{reply.createdAt}</span>
                </div>
                <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {reply.content}
                </p>
              </div>
            ))
          )}

          {/* Reply Composer */}
          <div className="rounded border border-slate-200 bg-white p-5 dark:border-white/[0.08] dark:bg-[#181b22]">
            {user ? (
              <form onSubmit={handleSendReply}>
                <label
                  htmlFor="forum-reply-input"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Balas sebagai {user.displayName}
                </label>
                {replyError && (
                  <p role="alert" className="mt-2 text-xs text-red-500">
                    {replyError}
                  </p>
                )}
                <textarea
                  id="forum-reply-input"
                  rows={3}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Tulis solusi teknis, langkah pinout ROM mode, atau nama file MPTool yang berhasil..."
                  className="mt-2 w-full rounded border border-slate-300 bg-slate-50 p-3 text-sm text-slate-900 focus:border-[#e81c4f] focus:outline-none dark:border-white/10 dark:bg-[#111318] dark:text-white"
                />
                <div className="mt-3 flex justify-end">
                  <button
                    type="submit"
                    disabled={replySubmitting}
                    className="inline-flex cursor-pointer items-center gap-2 rounded bg-[#e81c4f] px-4 py-2 text-xs font-semibold text-white hover:bg-[#cf1442] disabled:opacity-60"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{replySubmitting ? 'Mengirim...' : 'Kirim Balasan'}</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Masuk sebagai Member atau Admin untuk mengirim balasan pada topik ini.
                </p>
                <button
                  type="button"
                  onClick={onRequestLogin}
                  className="cursor-pointer rounded bg-[#e81c4f] px-4 py-2 text-xs font-semibold text-white hover:bg-[#cf1442]"
                >
                  Masuk untuk Membalas
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between dark:border-white/[0.08]">
        <div>
          <p className="text-xs font-semibold text-[#dc1849] dark:text-[#ff4775]">
            Komunitas Perbaikan SSD &amp; Chip NAND
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Forum Diskusi Teknisi
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Diskusikan troubleshooting controller SMI, Yeestor, titik ROM mode, serta pertukaran chip NAND BGA.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!user) {
              onRequestLogin();
              return;
            }
            setShowNewForm((prev) => !prev);
          }}
          className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap shrink-0 rounded bg-[#e81c4f] px-4 py-2 text-xs font-semibold text-white hover:bg-[#cf1442]"
        >
          {showNewForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          <span>{showNewForm ? 'Tutup Form' : user ? 'Buat Topik Baru' : 'Masuk untuk Buat Topik'}</span>
        </button>
      </div>

      {showNewForm && user && (
        <form
          onSubmit={handleCreateThread}
          className="mt-6 rounded border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#181b22]"
        >
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Buat Topik Diskusi Baru</h2>
          {formError && (
            <p role="alert" className="mt-3 rounded border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
              {formError}
            </p>
          )}
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="th-title" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Judul Topik
              </label>
              <input
                id="th-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: SM2259XT2 gagal pretest di step RDT 40%"
                className="mt-1 w-full rounded border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[#e81c4f] focus:outline-none dark:border-white/10 dark:bg-[#111318] dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="th-ctrl" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                ID Chip Controller
              </label>
              <input
                id="th-ctrl"
                type="text"
                required
                value={controllerId}
                onChange={(e) => setControllerId(e.target.value)}
                placeholder="SM2259XT2 / YS9082HP"
                className="mt-1 w-full rounded border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-[#e81c4f] focus:outline-none dark:border-white/10 dark:bg-[#111318] dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="th-cat" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Kategori
              </label>
              <select
                id="th-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as ForumThread['category'])}
                className="mt-1 w-full rounded border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[#e81c4f] focus:outline-none dark:border-white/10 dark:bg-[#111318] dark:text-white"
              >
                <option value="SMI Controller">SMI Controller</option>
                <option value="Yeestor Controller">Yeestor Controller</option>
                <option value="NAND & BGA">NAND &amp; BGA</option>
                <option value="Umum">Umum</option>
              </select>
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="th-body" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Detail Permasalahan &amp; Flash ID
              </label>
              <textarea
                id="th-body"
                rows={4}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Sertakan Flash ID hex, versi MPTool yang sudah dicoba, dan gejala pada sistem..."
                className="mt-1 w-full rounded border border-slate-300 bg-slate-50 p-3 text-xs text-slate-900 focus:border-[#e81c4f] focus:outline-none dark:border-white/10 dark:bg-[#111318] dark:text-white"
              />
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="cursor-pointer rounded bg-[#e81c4f] px-5 py-2 text-xs font-semibold text-white hover:bg-[#cf1442] disabled:opacity-60"
            >
              {submitting ? 'Mempublikasikan...' : 'Terbitkan Topik'}
            </button>
          </div>
        </form>
      )}

      {/* Category Filter */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 rounded border border-slate-200 bg-white p-0.5 dark:border-white/10 dark:bg-[#181b22]">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`cursor-pointer whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedCategory === cat
                  ? 'bg-[#e81c4f] text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {cat === 'ALL' ? 'Semua Topik' : cat}
            </button>
          ))}
        </div>

        <span className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
          {filteredThreads.length} topik ditemukan{searchQuery ? ` untuk "${searchQuery}"` : ''}
        </span>
      </div>

      {/* Thread List */}
      <div className="mt-5 divide-y divide-slate-200 rounded border border-slate-200 bg-white dark:divide-white/[0.06] dark:border-white/[0.08] dark:bg-[#181b22]">
        {filteredThreads.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
            Belum ada topik diskusi yang sesuai dengan filter atau pencarian Anda.
          </div>
        ) : (
          filteredThreads.map((thread) => (
            <div
              key={thread.id}
              className="flex flex-col gap-3 p-5 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between dark:hover:bg-white/[0.02]"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  {thread.pinned && (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#dc1849] dark:text-[#ff4775]">
                      <Pin className="h-3 w-3" />
                      Disematkan
                    </span>
                  )}
                  <span>{thread.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                    {thread.controllerId}
                  </span>
                  {thread.solved && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">Terpecahkan</span>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setActiveThreadId(thread.id)}
                  className="mt-1.5 block cursor-pointer text-left text-base font-semibold text-slate-900 hover:text-[#dc1849] dark:text-white dark:hover:text-[#ff4775]"
                >
                  {thread.title}
                </button>

                <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">{thread.body}</p>

                <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                  Oleh <strong className="text-slate-700 dark:text-slate-300">{thread.author}</strong> (
                  {thread.authorRole === 'admin' ? 'Admin' : 'Member'}) <span aria-hidden="true">·</span>{' '}
                  {thread.createdAt}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-4 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <MessageSquare className="h-3.5 w-3.5" />
                  {thread.replies.length} balasan
                </span>
                <button
                  type="button"
                  onClick={() => setActiveThreadId(thread.id)}
                  className="cursor-pointer rounded border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-800 hover:border-[#e81c4f] hover:text-[#dc1849] dark:border-white/15 dark:text-slate-200 dark:hover:border-[#e81c4f] dark:hover:text-white"
                >
                  Buka
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
