import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useUser } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";

// Pages
import LandingPage from "@/pages/landing";
import LoginPage from "@/pages/auth/login";
import RegisterPage from "@/pages/auth/register";
import VerifyPendingPage from "@/pages/auth/verify-pending";
import ChatPage from "@/pages/chat";
import PlansPage from "@/pages/plans";
import SuggestionsPage from "@/pages/suggestions";
import AdminDashboard from "@/pages/admin/dashboard";
import AdminPdfsPage from "@/pages/admin-pdfs";
import { PaymentSuccess, PaymentFailure, PaymentPending } from "@/pages/payment-result";
import NotFound from "@/pages/not-found";

// Guard Wrapper
function ProtectedRoute({ component: Component, adminOnly = false }: { component: React.ComponentType, adminOnly?: boolean }) {
  const { data: user, isLoading } = useUser();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Redirect to="/login" />;
  }

  if (adminOnly && user.role !== 'admin') {
    return <Redirect to="/chat" />;
  }

  return <Component />;
}

// Public Route (redirects if logged in)
function PublicRoute({ component: Component }: { component: React.ComponentType }) {
  const { data: user, isLoading } = useUser();

  if (isLoading) return null; // Prevent flash

  if (user) {
    return <Redirect to="/chat" />;
  }

  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={() => {
        const { data: user, isLoading } = useUser();
        if (!isLoading && user) return <Redirect to="/chat" />;
        return <LandingPage />;
      }} />
      
      <Route path="/login">
        {() => <PublicRoute component={LoginPage} />}
      </Route>
      
      <Route path="/register">
        {() => <PublicRoute component={RegisterPage} />}
      </Route>

      <Route path="/verify-pending" component={VerifyPendingPage} />

      <Route path="/chat">
        {() => <ProtectedRoute component={ChatPage} />}
      </Route>

      <Route path="/plans">
        {() => <ProtectedRoute component={PlansPage} />}
      </Route>

      <Route path="/suggestions">
        {() => <ProtectedRoute component={SuggestionsPage} />}
      </Route>

      <Route path="/admin">
        {() => <ProtectedRoute component={AdminDashboard} adminOnly />}
      </Route>

      <Route path="/admin/pdfs">
        {() => <ProtectedRoute component={AdminPdfsPage} adminOnly />}
      </Route>

      <Route path="/payment/success" component={PaymentSuccess} />
      <Route path="/payment/failure" component={PaymentFailure} />
      <Route path="/payment/pending" component={PaymentPending} />

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
