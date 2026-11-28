import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { FcGoogle } from 'react-icons/fc';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/ui/Loader';
import { authMessage, safeRedirect } from '../utils/auth';
import { inputCls } from './Login';

export default function Register() {
  const { t } = useTranslation();
  const { user, signUp, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = safeRedirect(params.get('redirect'));
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', terms: false });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  if (user && !busy) return <Navigate to={redirect} replace />;

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = t('errors.name_required');
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = t('errors.invalid_email');
    if (form.password.length < 8) e.password = t('errors.password_too_short');
    if (form.confirm !== form.password) e.confirm = t('errors.passwords_dont_match');
    if (!form.terms) e.terms = t('errors.terms_required');
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      await signUp(form.name.trim(), form.email, form.password);
      toast.success(t('auth.welcome', { name: form.name.trim() }));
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

  const Field = ({ id, label, type = 'text', auto }) => (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">{label}</label>
      <input id={id} type={type} autoComplete={auto} value={form[id]} onChange={set(id)} className={inputCls} />
      {errors[id] && <p className="mt-1 text-sm text-red-500">{errors[id]}</p>}
    </div>
  );

  return (
    <div className="flex min-h-[75vh] items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-lg dark:border-slate-700 dark:bg-slate-800">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">{t('auth.create_account')}</h1>
        <form onSubmit={submit} noValidate className="mt-6 space-y-4">
          {Field({ id: 'name', label: t('auth.name'), auto: 'name' })}
          {Field({ id: 'email', label: t('auth.email'), type: 'email', auto: 'email' })}
          {Field({ id: 'password', label: t('auth.password'), type: 'password', auto: 'new-password' })}
          {Field({ id: 'confirm', label: t('auth.confirm_password'), type: 'password', auto: 'new-password' })}
          <div>
            <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={form.terms} onChange={set('terms')} className="h-4 w-4 accent-primary" />
              {t('auth.agree_terms')}
            </label>
            {errors.terms && <p className="mt-1 text-sm text-red-500">{errors.terms}</p>}
          </div>
          <button type="submit" disabled={busy}
            className="flex w-full items-center justify-center gap-2 py-2.5 font-semibold btn-primary">
            {busy && <Loader size={18} className="[&_svg]:text-white" />} {t('auth.create_account')}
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
          {t('auth.already_have_account')}{' '}
          <Link to={`/login?redirect=${encodeURIComponent(redirect)}`} className="font-semibold text-primary hover:underline dark:text-primary-dark">{t('nav.login')}</Link>
        </p>
      </div>
    </div>
  );
}
