import { useEffect, useState, type ReactNode } from 'react';
import { Outlet } from 'react-router-dom';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import MenuIcon from '@mui/icons-material/Menu';
import BrightnessAutoIcon from '@mui/icons-material/BrightnessAuto';
import BrightnessLightIcon from '@mui/icons-material/WbSunny';
import BrightnessDarkIcon from '@mui/icons-material/DarkMode';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthContext';
import { useThemeMode } from '@/shared/theme/ThemeModeContext';
import type { ThemeMode } from '@/shared/api/types';

const DRAWER_WIDTH = 260;

interface NavItem {
  to: string;
  label: string;
  adminOnly?: boolean;
  customerOnly?: boolean;
  authenticated?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Home' },
  { to: '/tours', label: 'Tours' },
  { to: '/cart', label: 'Cart', customerOnly: true, authenticated: true },
  { to: '/orders', label: 'My orders', authenticated: true },
  { to: '/support', label: 'Support', authenticated: true },
  { to: '/account', label: 'Account', authenticated: true },
  { to: '/admin/departures', label: 'Departures', adminOnly: true, authenticated: true },
  { to: '/admin/refunds', label: 'Refunds', adminOnly: true, authenticated: true },
  { to: '/admin/support', label: 'Support queue', adminOnly: true, authenticated: true },
];

const MODE_ICONS: Record<ThemeMode, ReactNode> = {
  LIGHT: <BrightnessLightIcon />,
  DARK: <BrightnessDarkIcon />,
  SYSTEM: <BrightnessAutoIcon />,
};

function RouteFocus() {
  const { pathname } = useLocation();
  useEffect(() => {
    const main = document.getElementById('main-content');
    main?.focus();
  }, [pathname]);
  return null;
}

function ThemeCycleButton() {
  const { mode, setMode } = useThemeMode();
  const modes: ThemeMode[] = ['LIGHT', 'DARK', 'SYSTEM'];
  const next = modes[(modes.indexOf(mode) + 1) % modes.length] ?? 'SYSTEM';

  return (
    <IconButton
      color="inherit"
      onClick={() => setMode(next)}
      aria-label={`Theme: ${mode.toLowerCase()}. Switch to ${next.toLowerCase()}`}
    >
      {MODE_ICONS[mode]}
    </IconButton>
  );
}

export function AppLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const location = useLocation();
  const navigate = useNavigate();
  const { user, status, logout } = useAuth();

  const visibleItems = NAV_ITEMS.filter((item) => {
    if (item.adminOnly) return user?.role === 'ADMIN';
    if (item.customerOnly) return user?.role === 'CUSTOMER';
    if (item.authenticated) return status === 'authenticated';
    return true;
  });

  const drawerContent = (
    <div>
      <Toolbar>
        <Typography variant="h6" component="div" noWrap>
          Wayfarer Trails
        </Typography>
      </Toolbar>
      <Divider />
      <List aria-label="Main navigation">
        {visibleItems.map((item) => (
          <ListItemButton
            key={item.to}
            component={RouterLink}
            to={item.to}
            selected={location.pathname === item.to || location.pathname.startsWith(`${item.to}/`)}
            onClick={() => setDrawerOpen(false)}
          >
            <ListItemText primary={item.label} />
          </ListItemButton>
        ))}
      </List>
    </div>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', flexDirection: 'column' }}>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <AppBar position="fixed" className="no-print" color="primary">
        <Toolbar>
          {!isDesktop ? (
            <IconButton
              color="inherit"
              aria-label="Open navigation menu"
              edge="start"
              onClick={() => setDrawerOpen(true)}
              sx={{ mr: 1 }}
            >
              <MenuIcon />
            </IconButton>
          ) : null}
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Wayfarer Trails
          </Typography>
          <ThemeCycleButton />
          {status === 'authenticated' ? (
            <>
              <Button color="inherit" onClick={() => void logout().then(() => navigate('/'))}>
                Sign out
              </Button>
            </>
          ) : (
            <Button color="inherit" component={RouterLink} to="/login">
              Sign in
            </Button>
          )}
        </Toolbar>
      </AppBar>
      <Box sx={{ display: 'flex', flex: 1 }}>
        {isDesktop ? (
          <Box component="nav" sx={{ width: DRAWER_WIDTH, flexShrink: 0 }}>
            <Drawer variant="permanent" PaperProps={{ sx: { width: DRAWER_WIDTH } }}>
              {drawerContent}
            </Drawer>
          </Box>
        ) : (
          <Drawer
            variant="temporary"
            open={drawerOpen}
            onClose={() => setDrawerOpen(false)}
            ModalProps={{ keepMounted: true }}
            PaperProps={{ sx: { width: DRAWER_WIDTH } }}
          >
            {drawerContent}
          </Drawer>
        )}
        <Box component="main" id="main-content" tabIndex={-1} sx={{ flex: 1, minWidth: 0, p: { xs: 2, sm: 3 } }}>
          <RouteFocus />
          <Container maxWidth="lg" disableGutters>
            <Outlet />
          </Container>
        </Box>
      </Box>
    </Box>
  );
}
