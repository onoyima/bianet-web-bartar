import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Login from "@/pages/auth/login";
import Register from "@/pages/auth/register";
import ForgotPassword from "@/pages/auth/forgot-password";
import ResetPassword from "@/pages/auth/reset-password";
import Dashboard from "@/pages/dashboard";
import BartarExchange from "@/pages/bartar";
import NewBartarListing from "@/pages/bartar/new";
import BartarDetail from "@/pages/bartar/detail";
import MyListingsPage from "@/pages/bartar/my-listings";
import AiDiagnoseBartarPage from "@/pages/bartar/ai-diagnose";
import BartarEscrowDetail from "@/pages/bartar/escrow";
import KycVerification from "@/pages/bartar/kyc";
import CompanyProfile from "@/pages/bartar/company-profile";
import ContractView from "@/pages/bartar/contract-view";
import PaymentMilestones from "@/pages/bartar/payment-milestones";
import RfqPage from "@/pages/bartar/rfq";
import NewRfqPage from "@/pages/bartar/rfq-new";
import RfqDetailPage from "@/pages/bartar/rfq-detail";
import DealsPage from "@/pages/bartar/deals";
import DealDetailPage from "@/pages/bartar/deal-detail";
import MarketIntelPage from "@/pages/bartar/market-intel";
import MessagesList from "@/pages/messages";
import TradeChat from "@/pages/messages/chat";
import Notifications from "@/pages/notifications";
import Profile from "@/pages/profile";
import CartPage from "@/pages/cart";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { AppLayout } from "@/components/layout/app-layout";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 1000 * 60,
    },
  },
});

function ProtectedRoutes() {
  const { isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-background">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    setLocation("/login");
    return null;
  }

  return (
    <AppLayout>
      <Switch>
        <Route path="/dashboard" component={Dashboard} />
        <Route path="/bartar/listings/new" component={NewBartarListing} />
        <Route path="/bartar/my-listings" component={MyListingsPage} />
        <Route path="/bartar/escrow/:id" component={BartarEscrowDetail} />
        <Route path="/bartar/kyc" component={KycVerification} />
        <Route path="/bartar/company-profile" component={CompanyProfile} />
        <Route path="/bartar/contracts/:id" component={ContractView} />
        <Route path="/bartar/payment-milestones/:dealId" component={PaymentMilestones} />
        <Route path="/bartar/rfq" component={RfqPage} />
        <Route path="/bartar/rfq/new" component={NewRfqPage} />
        <Route path="/bartar/rfq/:id" component={RfqDetailPage} />
        <Route path="/bartar/deals" component={DealsPage} />
        <Route path="/bartar/deals/:id" component={DealDetailPage} />
        <Route path="/bartar/market-intel" component={MarketIntelPage} />
        <Route path="/bartar/ai-diagnose" component={AiDiagnoseBartarPage} />
        <Route path="/messages" component={MessagesList} />
        <Route path="/messages/:tradeId" component={TradeChat} />
        <Route path="/cart" component={CartPage} />
        <Route path="/notifications" component={Notifications} />
        <Route path="/profile" component={Profile} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function PublicRoutes() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/bartar" component={BartarExchange} />
        <Route path="/bartar/listings/:id" component={BartarDetail} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/forgot-password" component={ForgotPassword} />
      <Route path="/reset-password" component={ResetPassword} />
      <Route path="/dashboard" component={ProtectedRoutes} />
      <Route path="/bartar" component={PublicRoutes} />
      <Route path="/bartar/listings/new" component={ProtectedRoutes} />
      <Route path="/bartar/listings/:id" component={PublicRoutes} />
      <Route path="/bartar/my-listings" component={ProtectedRoutes} />
      <Route path="/bartar/escrow/:id" component={ProtectedRoutes} />
      <Route path="/bartar/kyc" component={ProtectedRoutes} />
      <Route path="/bartar/company-profile" component={ProtectedRoutes} />
      <Route path="/bartar/contracts/:id" component={ProtectedRoutes} />
      <Route path="/bartar/payment-milestones/:dealId" component={ProtectedRoutes} />
      <Route path="/bartar/rfq" component={ProtectedRoutes} />
      <Route path="/bartar/rfq/new" component={ProtectedRoutes} />
      <Route path="/bartar/rfq/:id" component={ProtectedRoutes} />
      <Route path="/bartar/deals" component={ProtectedRoutes} />
      <Route path="/bartar/deals/:id" component={ProtectedRoutes} />
      <Route path="/bartar/market-intel" component={ProtectedRoutes} />
      <Route path="/bartar/ai-diagnose" component={ProtectedRoutes} />
      <Route path="/messages" component={ProtectedRoutes} />
      <Route path="/messages/:tradeId" component={ProtectedRoutes} />
      <Route path="/cart" component={ProtectedRoutes} />
      <Route path="/notifications" component={ProtectedRoutes} />
      <Route path="/profile" component={ProtectedRoutes} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
        <QueryClientProvider client={queryClient}>
          <TooltipProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <AuthProvider>
                <Router />
              </AuthProvider>
            </WouterRouter>
            <Toaster />
          </TooltipProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
