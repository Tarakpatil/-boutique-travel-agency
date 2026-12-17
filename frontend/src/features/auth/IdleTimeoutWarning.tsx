import { useEffect, useRef, useState } from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Typography from '@mui/material/Typography';
import { useAuth } from './AuthContext';

/** Configurable for deployments by changing these two constants. */
export const IDLE_WARNING_AFTER_MS = 15 * 60_000;
export const IDLE_SIGNOUT_AFTER_MS = 30 * 60_000;

const ACTIVITY_EVENTS = ['keydown', 'pointerdown', 'scroll', 'focus'] as const;

export function IdleTimeoutWarning() {
  const { status, logout } = useAuth();
  const [showWarning, setShowWarning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState((IDLE_SIGNOUT_AFTER_MS - IDLE_WARNING_AFTER_MS) / 1000);
  const lastActivity = useRef(Date.now());

  useEffect(() => {
    if (status !== 'authenticated') return;
    lastActivity.current = Date.now();

    const onActivity = () => {
      lastActivity.current = Date.now();
      setShowWarning(false);
      setSecondsLeft((IDLE_SIGNOUT_AFTER_MS - IDLE_WARNING_AFTER_MS) / 1000);
    };
    ACTIVITY_EVENTS.forEach((event) => window.addEventListener(event, onActivity, { passive: true }));

    const timer = window.setInterval(() => {
      const idleFor = Date.now() - lastActivity.current;
      if (idleFor >= IDLE_SIGNOUT_AFTER_MS) {
        void logout();
        return;
      }
      if (idleFor >= IDLE_WARNING_AFTER_MS) {
        setShowWarning(true);
        setSecondsLeft(Math.max(0, Math.ceil((IDLE_SIGNOUT_AFTER_MS - idleFor) / 1000)));
      }
    }, 1_000);

    return () => {
      window.clearInterval(timer);
      ACTIVITY_EVENTS.forEach((event) => window.removeEventListener(event, onActivity));
    };
  }, [status, logout]);

  if (status !== 'authenticated') return null;

  return (
    <Dialog open={showWarning} aria-labelledby="idle-title" aria-describedby="idle-description">
      <DialogTitle id="idle-title">Still there?</DialogTitle>
      <DialogContent>
        <DialogContentText id="idle-description">
          You’ll be signed out in <Typography component="span" fontWeight={700}>{secondsLeft}</Typography> seconds for your security.
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => void logout()}>Sign out</Button>
        <Button variant="contained" onClick={() => {
          lastActivity.current = Date.now();
          setShowWarning(false);
        }}>
          Stay signed in
        </Button>
      </DialogActions>
    </Dialog>
  );
}
