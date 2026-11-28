export const safeRedirect = (value) =>
  value && value.startsWith('/') && !value.startsWith('//') ? value : '/';

// Firebase error code -> key in locales `errors.*`
export function authErrorKey(err) {
  switch (err?.code) {
    case 'auth/invalid-credential': case 'auth/wrong-password': case 'auth/user-not-found': case 'auth/invalid-email':
      return 'login_failed';
    case 'auth/email-already-in-use': return 'email_in_use';
    case 'auth/weak-password': return 'password_too_short';
    case 'auth/too-many-requests': return 'too_many_requests';
    case 'auth/network-request-failed': return 'network_error';
    case 'auth/operation-not-allowed': return 'operation_not_allowed';
    case 'auth/configuration-not-found': return 'config_not_found';
    case 'auth/unauthorized-domain': return 'unauthorized_domain';
    case 'auth/popup-blocked': return 'popup_blocked';
    case 'auth/invalid-api-key': case 'auth/api-key-not-valid.-please-pass-a-valid-api-key.': return 'missing_firebase';
    default: return 'auth_failed';
  }
}

// Message for a toast. For unknown errors we append the Firebase code so the problem can be diagnosed.
export function authMessage(err, t) {
  const key = authErrorKey(err);
  if (key === 'auth_failed') console.error('Firebase auth error:', err);
  return key === 'auth_failed' && err?.code ? `${t('errors.auth_failed')} (${err.code})` : t(`errors.${key}`);
}
