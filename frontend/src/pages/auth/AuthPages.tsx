import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../../contexts/AuthContext';
import { useNotification } from '../../contexts/NotificationContext';
import { ThemeToggle } from '../../components/ThemeToggle';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
import { api } from '../../services/api';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const registerSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
});

export const LoginPage: React.FC = () => {
  const { t } = useTranslation();
  const { login } = useAuth();
  const { notify } = useNotification();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (data: z.infer<typeof loginSchema>) => {
    setSubmitting(true);
    try {
      const user = await login(data.email, data.password);
      notify(t('ui.auth.welcomeBack'), 'success');
      navigate(user.role === 'ADMIN' ? '/admin' : '/dashboard');
    } catch (err: any) {
      notify(t('ui.auth.loginFailed'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center p-5 bg-[#0B1020] text-white">
      <div className="absolute top-4 right-4 flex items-center gap-2">
        <LanguageSwitcher />
        <ThemeToggle />
      </div>
      <div className="w-full max-w-[520px]">
        <div className="mb-10">
          <Link to="/" className="inline-flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#2563EB] text-white text-xl font-bold flex items-center justify-center">
              Z
            </div>
            <span className="text-2xl font-bold text-white">ZORVIX</span>
          </Link>
        </div>

        <h1 className="mb-7 text-center text-[38px] leading-tight font-bold text-white">
          {t('auth.loginTitle')}
        </h1>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div>
            <label className="block text-base font-semibold mb-2 text-white">{t('auth.email')}</label>
            <input
              type="email"
              {...register('email')}
              className="w-full h-14 rounded-xl border-0 bg-white px-5 text-base text-slate-950 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
              placeholder={t('ui.auth.emailPlaceholder')}
            />
            {errors.email && <p className="text-xs text-rose-500 mt-1">{errors.email.message}</p>}
          </div>
          <div>
            <label className="block text-base font-semibold mb-2 text-white">{t('auth.password')}</label>
            <input
              type="password"
              {...register('password')}
              className="w-full h-14 rounded-xl border-0 bg-white px-5 text-base text-slate-950 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
              placeholder="••••••"
            />
            {errors.password && <p className="text-xs text-rose-500 mt-1">{errors.password.message}</p>}
            <div className="mt-3 text-right">
              <Link to="/forgot-password" className="text-sm text-[#A855F7] font-semibold hover:underline">
                {t('auth.forgotPassword')}
              </Link>
            </div>
          </div>
          <button type="submit" disabled={submitting} className="w-full h-14 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#2563EB] text-white text-lg font-bold shadow-lg disabled:opacity-50">
            {submitting ? t('app.loading') : t('auth.loginBtn')}
          </button>
        </form>

        <div className="my-6 flex items-center gap-3 text-sm font-medium text-slate-400">
          <div className="flex-1 h-px bg-slate-700" />
          <span>{t('ui.auth.or')}</span>
          <div className="flex-1 h-px bg-slate-700" />
        </div>

        <a
          href={`${API_BASE}/auth/google`}
          className="w-full h-14 flex items-center justify-center gap-3 rounded-xl border border-slate-700 bg-transparent text-white text-base font-semibold hover:bg-slate-800/50 transition-colors"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="w-5 h-5">
            <path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.4-.18-2.06H12v3.89h5.38a4.6 4.6 0 0 1-2 3.02v2.52h3.24c1.9-1.75 2.98-4.33 2.98-7.37Z"/>
            <path fill="#34A853" d="M12 22c2.7 0 4.97-.9 6.62-2.4l-3.24-2.52c-.9.6-2.05.96-3.38.96-2.6 0-4.81-1.76-5.6-4.12H3.06v2.6A10 10 0 0 0 12 22Z"/>
            <path fill="#FBBC05" d="M6.4 13.92A6 6 0 0 1 6.08 12c0-.67.12-1.31.32-1.92V7.48H3.06A10 10 0 0 0 2 12c0 1.61.39 3.13 1.06 4.52l3.34-2.6Z"/>
            <path fill="#EA4335" d="M12 5.96c1.47 0 2.79.51 3.82 1.5l2.86-2.86A9.65 9.65 0 0 0 12 2a10 10 0 0 0-8.94 5.48l3.34 2.6A6 6 0 0 1 12 5.96Z"/>
          </svg>
          <span>{t('auth.googleBtn')}</span>
        </a>
      </div>
    </div>
  );
};

export const RegisterPage: React.FC = () => {
  const { t } = useTranslation();
  const { register: registerUser } = useAuth();
  const { notify } = useNotification();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof registerSchema>>({ resolver: zodResolver(registerSchema) });

  const onSubmit = async (data: z.infer<typeof registerSchema>) => {
    setSubmitting(true);
    try {
      await registerUser(data.fullName, data.email, data.password);
      notify(t('ui.auth.accountCreated'), 'success');
      navigate('/dashboard');
    } catch (err: any) {
      notify(t('ui.auth.registrationFailed'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center p-4 bg-[#F8FAFC] dark:bg-[#0B1020]">
      <div className="absolute top-4 right-4 flex items-center gap-2">
        <LanguageSwitcher />
        <ThemeToggle />
      </div>
      <div className="glass-card w-full max-w-md p-8">
        <h1 className="text-2xl font-bold text-center mb-6">{t('auth.registerTitle')}</h1>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">{t('auth.fullName')}</label>
            <input type="text" {...register('fullName')} className="input-field"             placeholder="Azizbek Karimov" />
            {errors.fullName && <p className="text-xs text-rose-500 mt-1">{errors.fullName.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">{t('auth.email')}</label>
            <input type="email" {...register('email')} className="input-field" placeholder={t('ui.auth.emailPlaceholder')} />
            {errors.email && <p className="text-xs text-rose-500 mt-1">{errors.email.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">{t('auth.password')}</label>
            <input type="password" {...register('password')} className="input-field" placeholder="••••••" />
            {errors.password && <p className="text-xs text-rose-500 mt-1">{errors.password.message}</p>}
          </div>
          <button type="submit" disabled={submitting} className="gradient-btn w-full">
            {submitting ? t('app.loading') : t('auth.registerBtn')}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">
          {t('auth.hasAccount')}{' '}
          <Link to="/login" className="text-[#7C3AED] dark:text-[#8B5CF6] font-semibold hover:underline">
            {t('auth.loginBtn')}
          </Link>
        </p>
      </div>
    </div>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const { t } = useTranslation();
  const { notify } = useNotification();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState<1 | 2>(1);

  const requestToken = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/auth/forgot-password', { email });
      if (res.data.devResetToken) {
        setToken(res.data.devResetToken);
      }
      notify(t('auth.sendResetToken'), 'success');
      setStep(2);
    } catch (err: any) {
      notify(t('ui.auth.genericError'), 'error');
    }
  };

  const resetPwd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/auth/reset-password', { email, token, newPassword });
      notify(t('ui.auth.passwordUpdated'), 'success');
      navigate('/login');
    } catch (err: any) {
      notify(t('ui.auth.resetFailed'), 'error');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#F8FAFC] dark:bg-[#0B1020]">
      <div className="glass-card w-full max-w-md p-8">
        <h1 className="text-xl font-bold mb-4">{t('auth.resetTitle')}</h1>
        {step === 1 ? (
          <form onSubmit={requestToken} className="space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field"
              placeholder={t('auth.email')}
            />
            <button type="submit" className="gradient-btn w-full">
              {t('auth.sendResetToken')}
            </button>
          </form>
        ) : (
          <form onSubmit={resetPwd} className="space-y-4">
            <input
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="input-field"
              placeholder={t('auth.resetToken')}
            />
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="input-field"
              placeholder={t('auth.newPassword')}
            />
            <button type="submit" className="gradient-btn w-full">
              {t('auth.resetBtn')}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export const GoogleCallbackPage: React.FC = () => {
  const [params] = useSearchParams();
  const { loginWithTokens } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const accessToken = params.get('accessToken');
    const refreshToken = params.get('refreshToken');
    if (accessToken && refreshToken) {
      loginWithTokens(accessToken, refreshToken)
        .then((u) => navigate(u.role === 'ADMIN' ? '/admin' : '/dashboard', { replace: true }))
        .catch(() => navigate('/login', { replace: true }));
    } else {
      navigate('/login', { replace: true });
    }
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-10 h-10 rounded-full border-4 border-[#7C3AED] border-t-transparent animate-spin" />
    </div>
  );
};
