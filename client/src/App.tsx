import { useState, useEffect } from 'react';
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import Settings from "@/pages/settings";
import { auth } from "@/lib/auth";

function Router() {
  const [authState, setAuthState] = useState(auth.getState());

  useEffect(() => {
    const unsubscribe = auth.subscribe(setAuthState);
    return unsubscribe;
  }, []);

  return (
    <Switch>
      <Route path="/">
        {authState.isAuthenticated ? <Dashboard /> : <Landing />}
      </Route>
      <Route path="/dashboard">
        {authState.isAuthenticated ? <Dashboard /> : <Landing />}
      </Route>
      <Route path="/settings">
        {authState.isAuthenticated ? <Settings userId={authState.user?.id} /> : <Landing />}
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Toaster />
      <Router />
    </QueryClientProvider>
  );
}

export default App;
