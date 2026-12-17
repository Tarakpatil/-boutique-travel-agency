import type { ReactNode } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AppLayout } from '@/shared/components/AppLayout';
import { ForbiddenPage } from '@/features/auth/pages/ForbiddenPage';
import { NotFoundPage } from '@/features/auth/pages/NotFoundPage';
import { ProtectedRoute, RoleRoute } from '@/features/auth/ProtectedRoute';
import { SessionExpiryHandler } from '@/features/auth/SessionExpiryHandler';
import { HomePage } from '@/features/tours/pages/HomePage';
import { TourListPage } from '@/features/tours/pages/TourListPage';
import { TourDetailPage } from '@/features/tours/pages/TourDetailPage';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { RegisterPage } from '@/features/auth/pages/RegisterPage';
import { CartPage } from '@/features/cart/pages/CartPage';
import { CheckoutPage } from '@/features/checkout/pages/CheckoutPage';
import { PaymentPage } from '@/features/checkout/pages/PaymentPage';
import { OrdersPage } from '@/features/orders/pages/OrdersPage';
import { OrderDetailPage } from '@/features/orders/pages/OrderDetailPage';
import { InvoicePage } from '@/features/invoices/pages/InvoicePage';
import { NewRefundPage } from '@/features/refunds/pages/NewRefundPage';
import { SupportListPage } from '@/features/support/pages/SupportListPage';
import { CreateTicketPage } from '@/features/support/pages/CreateTicketPage';
import { SupportDetailPage } from '@/features/support/pages/SupportDetailPage';
import { AccountPage } from '@/features/account/pages/AccountPage';
import { AdminDeparturesPage } from '@/features/admin/pages/AdminDeparturesPage';
import { AdminRefundsPage } from '@/features/admin/pages/AdminRefundsPage';
import { SupportQueuePage } from '@/features/admin/pages/SupportQueuePage';

function customer(element: ReactNode) {
  return (
    <ProtectedRoute>
      {/* eslint-disable-next-line jsx-a11y/aria-role -- "role" is a route prop, not an ARIA attribute */}
      <RoleRoute role="CUSTOMER">{element}</RoleRoute>
    </ProtectedRoute>
  );
}

function authenticated(element: ReactNode) {
  return <ProtectedRoute>{element}</ProtectedRoute>;
}

function admin(element: ReactNode) {
  return (
    <ProtectedRoute>
      {/* eslint-disable-next-line jsx-a11y/aria-role -- "role" is a route prop, not an ARIA attribute */}
      <RoleRoute role="ADMIN">{element}</RoleRoute>
    </ProtectedRoute>
  );
}

export function AppRoutes() {
  return (
    <>
      <SessionExpiryHandler />
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="tours" element={<TourListPage />} />
          <Route path="tours/:code" element={<TourDetailPage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="403" element={<ForbiddenPage />} />

          <Route path="cart" element={customer(<CartPage />)} />
          <Route path="checkout" element={customer(<CheckoutPage />)} />
          <Route path="checkout/payment/:orderId" element={customer(<PaymentPage />)} />
          <Route path="orders" element={authenticated(<OrdersPage />)} />
          <Route path="orders/:orderId" element={authenticated(<OrderDetailPage />)} />
          <Route path="invoices/:invoiceId" element={authenticated(<InvoicePage />)} />
          <Route path="refunds/new" element={customer(<NewRefundPage />)} />
          <Route path="support" element={authenticated(<SupportListPage />)} />
          <Route path="support/new" element={authenticated(<CreateTicketPage />)} />
          <Route path="support/:ticketId" element={authenticated(<SupportDetailPage />)} />
          <Route path="account" element={authenticated(<AccountPage />)} />

          <Route path="admin/departures" element={admin(<AdminDeparturesPage />)} />
          <Route path="admin/refunds" element={admin(<AdminRefundsPage />)} />
          <Route path="admin/support" element={admin(<SupportQueuePage />)} />

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </>
  );
}
