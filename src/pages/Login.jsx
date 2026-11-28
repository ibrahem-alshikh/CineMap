import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { FcGoogle } from 'react-icons/fc';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/ui/Loader';
import { authMessage, safeRedirect } from '../utils/auth';

export const inputCls = 'field';

export default function Login() {
  const { t } = useTranslation();
  const { user, signIn, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = safeRedirect(params.get('redirect'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={redirect} replace />;

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!/^\S+@\S+\.\S+$/.test(email)) errs.email = t('errors.invalid_email');
    if (!password) errs.password = t('errors.password_required');
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      await signIn(email, password);
      toast.success(t('auth.welcome_back'));
      navigate(redirect, { replace: true });
    } catch (err) {
      toast.error(authMessage(err, t));
    } finally { setBusy(false); }
  };

  const google = async () => {
    try {
      await signInWithGoogle();
      navigate(redirect, { replace: true });
    } catch (err) {
      if (err.code !== 'auth/popup-closed-by-user') toast.error(authMessage(err, t));
    }
  };

  return (
    <div className="flex min-h-[75vh] items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-lg dark:border-slate-700 dark:bg-slate-800">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">{t('auth.login')}</h1>
        <form onSubmit={submit} noValidate className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">{t('auth.email')}</label>
            <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
            {errors.email && <p className="mt-1 text-sm text-red-500">{errors.email}</p>}
          </div>
          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">{t('auth.password')}</label>
            <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} />
            {errors.password && <p className="mt-1 text-sm text-red-500">{errors.password}</p>}
          </div>
          <button type="submit" disabled={busy}
            className="flex w-full items-center justify-center gap-2 py-2.5 font-semibold btn-primary">
            {busy && <Loader size={18} className="[&_svg]:text-white" />} {t('auth.login')}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
          <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />{t('auth.or')}<span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
        </div>
        <button onClick={google}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 py-2.5 font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-700">
          <FcGoogle size={20} /> {t('auth.continue_with_google')}
        </button>
        <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
          {t('auth.no_account')}{' '}
          <Link to={`/register?redirect=${encodeURIComponent(redirect)}`} className="font-semibold text-primary hover:underline dark:text-primary-dark">{t('nav.signup')}</Link>
        </p>
      </div>
    </div>
  );
}
