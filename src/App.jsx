import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import { taantiraTheme } from './config/muiTheme';
import { useAuthStore } from './store/useAuthStore';

import StarterPage from './components/StarterPage';
import ProtectedRoute from './components/ProtectedRoute';
import AuthModal from './components/AuthModal';
import StorefrontLayout from './layouts/StorefrontLayout';
import AccountLayout from './layouts/AccountLayout';
import AdminLayout from './layouts/AdminLayout';
import DeliveryLayout from './layouts/DeliveryLayout';

import HomePage from './pages/HomePage';
import AuthModalRoutePage from './pages/AuthModalRoutePage';
import CollectionsIndexPage from './pages/CollectionsIndexPage';
import CollectionPage from './pages/CollectionPage';
import SearchResultsPage from './pages/SearchResultsPage';
import ProductDetailPage from './pages/ProductDetailPage';
import ProductReviewsPage from './pages/ProductReviewsPage';
import CartPage from './pages/CartPage';
import WishlistPage from './pages/WishlistPage';
import CheckoutPage from './pages/CheckoutPage';
import HelpCenterPage from './pages/HelpCenterPage';
import PoliciesPage from './pages/PoliciesPage';
import DeliveryPortalPage from './pages/DeliveryPortalPage';

import AccountOverviewPage from './pages/account/AccountOverviewPage';
import AccountOrdersPage from './pages/account/AccountOrdersPage';
import AccountOrderDetailPage from './pages/account/AccountOrderDetailPage';
import AccountWishlistPage from './pages/account/AccountWishlistPage';
import AccountAddressesPage from './pages/account/AccountAddressesPage';
import AccountAddressFormPage from './pages/account/AccountAddressFormPage';
import AccountReturnsPage from './pages/account/AccountReturnsPage';
import AccountProfilePage from './pages/account/AccountProfilePage';
import AccountPaymentsPage from './pages/account/AccountPaymentsPage';
import {
  AccountNotificationsPage,
  AccountReviewsSupportPage,
} from './pages/account/AccountNotificationsAndSupportPages';
import {
  AccountOrderTrackingPage,
  AccountOrderCourierPage,
  AccountOrderCancelPage,
  AccountOrderReturnPage,
} from './pages/account/AccountOrderSubpages';
import {
  AccountSupportListPage,
  AccountSupportThreadPage,
} from './pages/account/AccountSupportThreadPages';

import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage';
import AdminSubcategoriesPage from './pages/admin/AdminSubcategoriesPage';
import AdminProductsPage from './pages/admin/AdminProductsPage';
import {
  AdminProductOptionsPage,
  AdminProductContentPage,
} from './pages/admin/AdminProductStudioExtensions';
import {
  AdminCatalogPage,
  AdminContentPage,
} from './pages/admin/AdminCatalogAndContentPages';
import AdminInventoryPage from './pages/admin/AdminInventoryPage';
import AdminOrdersPage from './pages/admin/AdminOrdersPage';
import AdminOrderDetailPage from './pages/admin/AdminOrderDetailPage';
import AdminCouponsPage from './pages/admin/AdminCouponsPage';
import AdminPaymentsPage from './pages/admin/AdminPaymentsPage';
import AdminReturnsSupportPage from './pages/admin/AdminReturnsSupportPage';
import AdminCustomersPage from './pages/admin/AdminCustomersPage';
import AdminDeliveryPage from './pages/admin/AdminDeliveryPage';
import {
  AdminDeliveryApplicationsPage,
  AdminDeliveryApplicationDetailPage,
  AdminDeliveryPartnersRosterPage,
  AdminDeliveryCoveragePage,
  AdminDeliveryDispatchPage,
  AdminDeliveryLiveMapPage,
  AdminDeliveryCourierPage,
  AdminDeliveryExceptionsPage,
  AdminDeliverySettlementsPage,
} from './pages/admin/AdminDeliverySuitePages';
import AdminReportsPage from './pages/admin/AdminReportsPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';
import {
  AdminAccessPage,
  AdminSupportPage,
} from './pages/admin/AdminAccessAndSupportPages';

import {
  DeliveryHomePage,
  DeliveryApplicationPage,
  DeliveryAvailabilityPage,
} from './pages/delivery/DeliveryAuthAndHomePages';
import {
  DeliveryAssignmentsPage,
  DeliveryAssignmentDetailPage,
  DeliveryPickupPage,
  DeliveryActivePage,
  DeliveryCompleteOtpPage,
  DeliveryIssuePage,
  DeliveryHistoryPage,
  DeliveryEarningsPage,
  DeliveryProfilePage,
} from './pages/delivery/DeliveryOrderAndFinancePages';

const ADMIN_STAFF_ROLES = [
  'super_admin',
  'catalogue_manager',
  'order_manager',
  'inventory_manager',
  'finance_manager',
  'marketing_manager',
  'delivery_manager',
  'customer_support_agent',
];

export default function App() {
  const hydrate = useAuthStore((s) => s.hydrate);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return (
    <ThemeProvider theme={taantiraTheme}>
      <BrowserRouter>
        <AuthModal />
        <Routes>
          <Route element={<StorefrontLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/store" element={<Navigate to="/" replace />} />
            <Route path="/collections" element={<CollectionsIndexPage />} />
            <Route path="/collections/:slug" element={<CollectionPage />} />
            <Route path="/category/:slug" element={<CollectionPage />} />
            <Route path="/search" element={<SearchResultsPage />} />
            <Route path="/products/:slug" element={<ProductDetailPage />} />
            <Route path="/product/:slug" element={<ProductDetailPage />} />
            <Route path="/products/:slug/reviews" element={<ProductReviewsPage />} />
            <Route path="/product/:slug/reviews" element={<ProductReviewsPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/wishlist" element={<WishlistPage />} />

            <Route
              path="/checkout"
              element={
                <ProtectedRoute>
                  <CheckoutPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/checkout/address"
              element={
                <ProtectedRoute>
                  <CheckoutPage initialStep={1} />
                </ProtectedRoute>
              }
            />
            <Route
              path="/checkout/delivery"
              element={
                <ProtectedRoute>
                  <CheckoutPage initialStep={3} />
                </ProtectedRoute>
              }
            />
            <Route
              path="/checkout/payment"
              element={
                <ProtectedRoute>
                  <CheckoutPage initialStep={4} />
                </ProtectedRoute>
              }
            />
            <Route
              path="/checkout/result"
              element={
                <ProtectedRoute>
                  <CheckoutPage initialStep={5} />
                </ProtectedRoute>
              }
            />

            <Route path="/login" element={<AuthModalRoutePage mode="login" />} />
            <Route path="/register" element={<AuthModalRoutePage mode="register" />} />
            <Route path="/forgot-password" element={<AuthModalRoutePage mode="forgot" />} />
            <Route path="/reset-password" element={<AuthModalRoutePage mode="reset" />} />

            <Route path="/help" element={<HelpCenterPage />} />
            <Route path="/policies" element={<PoliciesPage />} />
            <Route path="/policies/:slug" element={<PoliciesPage />} />

            <Route
              path="/account"
              element={
                <ProtectedRoute>
                  <AccountLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AccountOverviewPage />} />
              <Route path="orders" element={<AccountOrdersPage />} />
              <Route path="orders/:id" element={<AccountOrderDetailPage />} />
              <Route path="orders/:id/tracking" element={<AccountOrderTrackingPage />} />
              <Route path="orders/:id/courier" element={<AccountOrderCourierPage />} />
              <Route path="orders/:id/cancel" element={<AccountOrderCancelPage />} />
              <Route path="orders/:id/return" element={<AccountOrderReturnPage />} />
              <Route path="wishlist" element={<AccountWishlistPage />} />
              <Route path="addresses" element={<AccountAddressesPage />} />
              <Route path="addresses/new" element={<AccountAddressFormPage />} />
              <Route path="addresses/:id/edit" element={<AccountAddressFormPage />} />
              <Route path="returns" element={<AccountReturnsPage />} />
              <Route path="profile" element={<AccountProfilePage />} />
              <Route path="payments" element={<AccountPaymentsPage />} />
              <Route path="reviews" element={<AccountReviewsSupportPage />} />
              <Route path="support" element={<AccountSupportListPage />} />
              <Route path="support/:ticketId" element={<AccountSupportThreadPage />} />
              <Route path="notifications" element={<AccountNotificationsPage />} />
            </Route>
          </Route>

          <Route path="/starter" element={<StarterPage />} />

          <Route path="/delivery/register" element={<Navigate to="/login" replace />} />
          <Route path="/delivery/login" element={<Navigate to="/login" replace />} />
          <Route
            path="/delivery"
            element={
              <ProtectedRoute allowedRoles={['delivery_partner']}>
                <DeliveryPortalPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/delivery/*"
            element={
              <ProtectedRoute allowedRoles={['delivery_partner']}>
                <DeliveryLayout />
              </ProtectedRoute>
            }
          >
            <Route path="home" element={<DeliveryHomePage />} />
            <Route path="application" element={<DeliveryApplicationPage />} />
            <Route path="availability" element={<DeliveryAvailabilityPage />} />
            <Route path="assignments" element={<DeliveryAssignmentsPage />} />
            <Route path="assignments/:id" element={<DeliveryAssignmentDetailPage />} />
            <Route path="orders/:id/pickup" element={<DeliveryPickupPage />} />
            <Route path="orders/:id/active" element={<DeliveryActivePage />} />
            <Route path="orders/:id/complete" element={<DeliveryCompleteOtpPage />} />
            <Route path="orders/:id/issue" element={<DeliveryIssuePage />} />
            <Route path="history" element={<DeliveryHistoryPage />} />
            <Route path="earnings" element={<DeliveryEarningsPage />} />
            <Route path="profile" element={<DeliveryProfilePage />} />
          </Route>

          <Route path="/admin/login" element={<Navigate to="/login" replace />} />

          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={ADMIN_STAFF_ROLES}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminDashboardPage />} />
            <Route
              path="catalog"
              element={
                <ProtectedRoute allowedRoles={['super_admin']}>
                  <AdminCatalogPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="categories"
              element={
                <ProtectedRoute allowedRoles={['super_admin']}>
                  <AdminCategoriesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="subcategories"
              element={
                <ProtectedRoute allowedRoles={['super_admin']}>
                  <AdminSubcategoriesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="products"
              element={
                <ProtectedRoute allowedRoles={['super_admin']}>
                  <AdminProductsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="products/new"
              element={
                <ProtectedRoute allowedRoles={['super_admin']}>
                  <AdminProductsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="products/:id/media"
              element={
                <ProtectedRoute allowedRoles={['super_admin']}>
                  <AdminProductsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="products/:id/options"
              element={
                <ProtectedRoute allowedRoles={['super_admin']}>
                  <AdminProductOptionsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="products/:id/content"
              element={
                <ProtectedRoute allowedRoles={['super_admin']}>
                  <AdminProductContentPage />
                </ProtectedRoute>
              }
            />
            <Route path="inventory" element={<AdminInventoryPage />} />
            <Route path="orders" element={<AdminOrdersPage />} />
            <Route path="orders/:id" element={<AdminOrderDetailPage />} />
            <Route path="coupons" element={<AdminCouponsPage />} />
            <Route path="coupons/new" element={<AdminCouponsPage />} />
            <Route path="content" element={<AdminContentPage />} />
            <Route path="payments" element={<AdminPaymentsPage />} />
            <Route path="payments/verification" element={<AdminPaymentsPage />} />
            <Route path="refunds" element={<AdminPaymentsPage />} />
            <Route path="returns" element={<AdminReturnsSupportPage />} />
            <Route path="support" element={<AdminSupportPage />} />
            <Route path="customers" element={<AdminCustomersPage />} />
            <Route path="delivery" element={<AdminDeliveryPage />} />
            <Route path="delivery/applications" element={<AdminDeliveryApplicationsPage />} />
            <Route path="delivery/applications/:id" element={<AdminDeliveryApplicationDetailPage />} />
            <Route path="delivery/partners" element={<AdminDeliveryPartnersRosterPage />} />
            <Route path="delivery/coverage" element={<AdminDeliveryCoveragePage defaultSection="coverage" />} />
            <Route path="delivery/rates" element={<AdminDeliveryCoveragePage defaultSection="rates" />} />
            <Route path="delivery/dispatch" element={<AdminDeliveryDispatchPage />} />
            <Route path="delivery/live" element={<AdminDeliveryLiveMapPage />} />
            <Route path="delivery/courier" element={<AdminDeliveryCourierPage />} />
            <Route path="delivery/exceptions" element={<AdminDeliveryExceptionsPage />} />
            <Route path="delivery/settlements" element={<AdminDeliverySettlementsPage />} />
            <Route path="reports" element={<AdminReportsPage />} />
            <Route
              path="access"
              element={
                <ProtectedRoute allowedRoles={['super_admin']}>
                  <AdminAccessPage />
                </ProtectedRoute>
              }
            />
            <Route path="settings" element={<AdminSettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}
