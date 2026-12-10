import { ArrowRight, KeyRound } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { AuthUser } from '../types';
import { loginUser } from '../utils/apiClient';

interface LoginViewProps {
  onLoginSuccess: (user: AuthUser, token: string) => void;
  onCancel?: () => void;
}

export function LoginView({ onLoginSuccess, onCancel }: LoginViewProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username.trim() || !password) {
      setError('Username dan password wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      const { user, token } = await loginUser(username.trim(), password);
      onLoginSuccess(user, token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk. Periksa kembali kredensial Anda.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[780px] px-4 py-12 sm:px-6">
      <div className="mb-8 border-b border-slate-200 pb-6 text-center dark:border-white/[0.08]">
        <h1 className="text-balance text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          Portal Firmware SSD, Utility SMI &amp; Yeestor, Database Flash Memory, dan Forum Diskusi Teknisi.
        </h1>
      </div>

      <div className="mx-auto max-w-[500px] rounded border border-slate-200 bg-white p-6 sm:p-8 dark:border-white/[0.08] dark:bg-[#181b22]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#dc1849] dark:text-[#ff4775]">
          <KeyRound className="h-4 w-4" />
          <span>Akses Wajib Akun</span>
        </div>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Masuk untuk Akses Beranda
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Silakan masuk dengan akun Member atau Admin untuk membuka halaman beranda, daftar file SMI/Yeestor, basis data
          Flash Memory, serta forum diskusi.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="login-username"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Username
            </label>
            <input
              id="login-username"
              name="username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Masukkan username"
              className="mt-1.5 w-full rounded border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#e81c4f] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-[#111318] dark:text-white dark:focus:bg-[#111318]"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Password
            </label>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan password akun"
              className="mt-1.5 w-full rounded border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#e81c4f] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-[#111318] dark:text-white dark:focus:bg-[#111318]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="cursor-pointer rounded border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-white/15 dark:text-slate-300 dark:hover:bg-white/5"
              >
                Kembali ke Beranda
              </button>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex cursor-pointer items-center gap-2 rounded bg-[#e81c4f] px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#cf1442] disabled:opacity-60"
            >
              <span>{submitting ? 'Memeriksa...' : 'Masuk Sekarang'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
