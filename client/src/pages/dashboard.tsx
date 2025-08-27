import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useUser, UserButton } from '@clerk/clerk-react';
import BookingForm from '@/components/booking-form';
import BookingHistory from '@/components/booking-history';
import ChatInterface from '@/components/chat-interface';

export default function Dashboard() {
  const { user, isLoaded } = useUser();
  const [activeTab, setActiveTab] = useState('dashboard');

  if (!isLoaded || !user) {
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
                <div className="hidden md:block text-right">
                  <p className="text-sm font-medium">{user.fullName || user.firstName}</p>
                  <p className="text-xs text-muted-foreground">{user.primaryEmailAddress?.emailAddress}</p>
                </div>
                <UserButton afterSignOutUrl="/" />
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
              <BookingForm userId={user.id} />
            </div>

            {/* AI Chat Sidebar */}
            <ChatInterface userId={user.id} />
          </div>
        )}

        {activeTab === 'bookings' && (
          <div className="lg:col-span-2" data-testid="bookings-content">
            <BookingHistory userId={user.id} />
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="max-w-2xl" data-testid="settings-content">
            <div className="bg-card rounded-2xl border border-border p-6">
              <h2 className="text-2xl font-bold mb-6">Account Settings</h2>
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium mb-2">Name</label>
                  <input 
                    type="text" 
                    value={user.fullName || user.firstName || ''} 
                    disabled
                    className="w-full p-3 border border-border rounded-lg bg-muted" 
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Email</label>
                  <input 
                    type="email" 
                    value={user.primaryEmailAddress?.emailAddress || ''} 
                    disabled
                    className="w-full p-3 border border-border rounded-lg bg-muted" 
                  />
                </div>
                <div className="pt-4 border-t border-border">
                  <h3 className="text-lg font-semibold mb-4">Preferences</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Email notifications</span>
                      <Badge variant="secondary">Enabled</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">SMS notifications</span>
                      <Badge variant="outline">Disabled</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Auto-booking</span>
                      <Badge variant="default">Active</Badge>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
