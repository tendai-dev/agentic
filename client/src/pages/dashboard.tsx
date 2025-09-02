import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import BookingForm from '@/components/booking-form';
import BookingHistory from '@/components/booking-history';
import ChatInterface from '@/components/chat-interface';
import Settings from './settings';
import { auth } from '@/lib/auth';

export default function Dashboard() {
  const [user, setUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('dashboard');

  useEffect(() => {
    const unsubscribe = auth.subscribe((state) => {
      setUser(state.user);
    });

    setUser(auth.getState().user);
    return unsubscribe;
  }, []);

  const handleSignOut = () => {
    auth.signOut();
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <i className="fas fa-spinner fa-spin text-4xl text-primary mb-4"></i>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background" data-testid="dashboard">
      {/* Dashboard Navigation */}
      <nav className="border-b border-border bg-card" data-testid="dashboard-nav">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-8">
              <div className="flex items-center space-x-2">
                <i className="fas fa-robot text-2xl text-primary"></i>
                <span className="text-xl font-bold">CourtAI</span>
              </div>
              <div className="hidden md:flex space-x-6">
                <button
                  onClick={() => setActiveTab('dashboard')}
                  className={`pb-4 pt-4 border-b-2 transition-colors ${
                    activeTab === 'dashboard' 
                      ? 'text-primary border-primary' 
                      : 'text-muted-foreground border-transparent hover:text-foreground'
                  }`}
                  data-testid="tab-dashboard"
                >
                  Dashboard
                </button>
                <button
                  onClick={() => setActiveTab('bookings')}
                  className={`pb-4 pt-4 border-b-2 transition-colors ${
                    activeTab === 'bookings' 
                      ? 'text-primary border-primary' 
                      : 'text-muted-foreground border-transparent hover:text-foreground'
                  }`}
                  data-testid="tab-bookings"
                >
                  Bookings
                </button>
                <button
                  onClick={() => setActiveTab('settings')}
                  className={`pb-4 pt-4 border-b-2 transition-colors ${
                    activeTab === 'settings' 
                      ? 'text-primary border-primary' 
                      : 'text-muted-foreground border-transparent hover:text-foreground'
                  }`}
                  data-testid="tab-settings"
                >
                  Settings
                </button>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <Button variant="ghost" size="sm" data-testid="button-notifications">
                <i className="fas fa-bell"></i>
              </Button>
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                  <span className="text-primary-foreground text-sm font-medium">
                    {user?.name?.charAt(0).toUpperCase() || 'U'}
                  </span>
                </div>
                <div className="hidden md:block">
                  <p className="text-sm font-medium">{user?.name}</p>
                  <p className="text-xs text-muted-foreground">{user?.email}</p>
                </div>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={handleSignOut}
                  data-testid="button-signout"
                >
                  <i className="fas fa-sign-out-alt"></i>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'dashboard' && (
          <div className="grid lg:grid-cols-3 gap-8" data-testid="dashboard-content">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-8">
              <BookingForm userId={user?.id} />
            </div>

            {/* AI Chat Sidebar */}
            <ChatInterface userId={user?.id} />
          </div>
        )}

        {activeTab === 'bookings' && (
          <div className="lg:col-span-2" data-testid="bookings-content">
            <BookingHistory userId={user?.id} />
          </div>
        )}

        {activeTab === 'settings' && (
          <div data-testid="settings-content">
            <Settings userId={user?.id} />
          </div>
        )}
      </div>
    </div>
  );
}
