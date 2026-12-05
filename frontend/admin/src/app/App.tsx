import { useState } from "react";
import { AuthProvider, useAdminAuth } from "../context/AuthContext";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import LoginPage from "./components/LoginPage";
import AppLayout from "./components/AppLayout";
import AccountActivationPage from "./components/AccountActivationPage";
import { AdminAppShellSkeleton } from "./components/common/AdminSkeletons";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000,
    },
  },
});

function AppContent() {
  const { user, isAuthenticated, isLoading, login, logout, error, clearError } = useAdminAuth();
  const [currentPage, setCurrentPage] = useState("dashboard");

  // Check if user is navigating to account activation or password reset
  const isActivationRoute =
    typeof window !== "undefined" &&
    (window.location.pathname.startsWith("/activate") ||
      window.location.pathname.startsWith("/reset-password") ||
      window.location.search.includes("token="));

  if (isActivationRoute) {
    return <AccountActivationPage />;
  }

  // Loading state while checking for existing session
  if (isLoading && !user) {
    return <AdminAppShellSkeleton />;
  }

  if (!isAuthenticated || !user || user.mustChangePassword) {
    return (
      <LoginPage
        onLogin={login}
        authError={error}
        authLoading={isLoading}
        clearError={clearError}
        forcedChangePasswordUser={user?.mustChangePassword ? user : null}
      />
    );
  }

  const handleLogout = () => {
    logout();
    setCurrentPage("dashboard");
  };

  return (
    <AppLayout
      user={{ name: user.fullName, role: user.role, email: user.email }}
      currentPage={currentPage}
      onPageChange={setCurrentPage}
      onLogout={handleLogout}
    />
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
