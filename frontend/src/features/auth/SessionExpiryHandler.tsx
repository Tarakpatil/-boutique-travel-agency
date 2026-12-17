import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';

interface SessionExpiredDetail {
  returnTo?: string;
}

/** Turns the API layer's session-expired event into a user-visible redirect. */
export function SessionExpiryHandler() {
  const navigate = useNavigate();
  const { status } = useAuth();

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<SessionExpiredDetail>).detail;
      navigate('/login', {
        replace: true,
        state: { sessionExpired: true, returnTo: detail?.returnTo },
      });
    };
    window.addEventListener('wt:session-expired', handler);
    return () => window.removeEventListener('wt:session-expired', handler);
  }, [navigate, status]);

  return null;
}
