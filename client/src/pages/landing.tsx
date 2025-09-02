import { useState } from 'react';
import { Button } from '@/components/ui/button';
import AuthModal from '@/components/auth-modal';

export default function Landing() {
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  return (
    <>
      {/* Navigation Header */}
      <nav className="fixed top-0 w-full z-50 glass-effect" data-testid="navigation-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <i className="fas fa-robot text-2xl text-primary"></i>
              <span className="text-xl font-bold text-foreground">CourtAI</span>
            </div>
            
            <div className="hidden md:flex items-center space-x-8">
              <a href="#home" className="text-muted-foreground hover:text-foreground transition-colors">Home</a>
              <a href="#features" className="text-muted-foreground hover:text-foreground transition-colors">Features</a>
              <a href="#pricing" className="text-muted-foreground hover:text-foreground transition-colors">Pricing</a>
              <a href="#contact" className="text-muted-foreground hover:text-foreground transition-colors">Contact</a>
            </div>

            <div className="flex items-center space-x-4">
              <Button 
                variant="ghost" 
                onClick={() => setIsAuthModalOpen(true)}
                data-testid="button-login"
              >
                Log In
              </Button>
              <Button 
                onClick={() => setIsAuthModalOpen(true)}
                className="hover-scale"
                data-testid="button-signup"
              >
                Sign Up
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section id="home" className="pt-20 pb-20 relative overflow-hidden min-h-screen bg-background" data-testid="hero-section">
        <div className="gradient-bg absolute inset-0 opacity-5"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="text-center">
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-foreground mb-6 leading-tight">
              Never Miss Your
              <span className="gradient-bg bg-clip-text text-transparent ml-4">Perfect Court</span>
            </h1>
            <p className="text-xl md:text-2xl text-foreground mb-8 max-w-3xl mx-auto leading-relaxed">
              AI-powered tennis court booking that automatically reserves your preferred courts the moment they become available.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Button 
                onClick={() => setIsAuthModalOpen(true)}
                size="lg"
                className="floating-card hover-scale text-lg px-8 py-4"
                data-testid="button-start-booking"
              >
                Start Booking Smarter
              </Button>
              <Button 
                variant="outline" 
                size="lg"
                className="hover-scale text-lg px-8 py-4"
                data-testid="button-watch-demo"
              >
                Watch Demo
              </Button>
            </div>
          </div>
          
          {/* Hero Visual */}
          <div className="mt-20 relative">
            <div className="max-w-5xl mx-auto relative">
              <div className="floating-card bg-card border border-border rounded-2xl overflow-hidden shadow-xl">
                <div className="bg-gradient-to-r from-primary to-accent p-6">
                  <div className="flex items-center justify-between text-primary-foreground">
                    <div className="flex items-center space-x-3">
                      <i className="fas fa-robot text-2xl"></i>
                      <span className="text-lg font-semibold">AI Booking Assistant</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-green-400 rounded-full pulse-animation"></div>
                      <span className="text-sm">Active</span>
                    </div>
                  </div>
                </div>
                <div className="p-8 bg-card">
                  <div className="grid md:grid-cols-2 gap-8">
                    <div>
                      <h3 className="text-xl font-semibold mb-4 text-foreground">Quick Booking Setup</h3>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                          <span className="text-sm font-medium text-foreground">Preferred Time</span>
                          <span className="text-sm text-muted-foreground">7:00 AM - 9:00 AM</span>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                          <span className="text-sm font-medium text-foreground">Court Type</span>
                          <span className="text-sm text-muted-foreground">Hard Court</span>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-accent/10 rounded-lg border border-accent/20">
                          <span className="text-sm font-medium text-foreground">Next Booking</span>
                          <span className="text-sm text-accent font-semibold">Tomorrow 7:00 AM</span>
                        </div>
                      </div>
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold mb-4 text-foreground">AI Assistant Chat</h3>
                      <div className="space-y-3 h-48 overflow-y-auto">
                        <div className="chat-bubble-ai p-3 rounded-lg">
                          <p className="text-sm text-foreground">I've set up your booking for tomorrow at 7 AM. I'll automatically reserve Court 3 when bookings open at midnight.</p>
                        </div>
                        <div className="chat-bubble-user p-3 rounded-lg text-primary-foreground ml-8">
                          <p className="text-sm">Can you also try for 8 AM as a backup?</p>
                        </div>
                        <div className="chat-bubble-ai p-3 rounded-lg">
                          <p className="text-sm text-foreground">Absolutely! I've added 8 AM as your fallback option. You're all set! 🎾</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-muted/30" data-testid="features-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-foreground mb-6">Why Choose CourtAI?</h2>
            <p className="text-xl text-foreground max-w-3xl mx-auto">Experience the future of tennis court booking with intelligent automation and personalized assistance.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-card p-8 rounded-2xl border border-border hover-lift shadow-lg" data-testid="feature-timing">
              <div className="w-16 h-16 bg-primary/10 rounded-xl flex items-center justify-center mb-6">
                <i className="fas fa-clock text-2xl text-primary"></i>
              </div>
              <h3 className="text-xl font-semibold mb-4 text-foreground">Perfect Timing</h3>
              <p className="text-foreground">Never miss out again. Our AI books courts the instant they become available, giving you the best times.</p>
            </div>

            <div className="bg-card p-8 rounded-2xl border border-border hover-lift shadow-lg" data-testid="feature-assistant">
              <div className="w-16 h-16 bg-accent/10 rounded-xl flex items-center justify-center mb-6">
                <i className="fas fa-comments text-2xl text-accent"></i>
              </div>
              <h3 className="text-xl font-semibold mb-4 text-foreground">Smart Assistant</h3>
              <p className="text-foreground">Chat with your AI booking assistant to modify preferences, check availability, and manage your bookings effortlessly.</p>
            </div>

            <div className="bg-card p-8 rounded-2xl border border-border hover-lift shadow-lg" data-testid="feature-security">
              <div className="w-16 h-16 bg-chart-1/10 rounded-xl flex items-center justify-center mb-6">
                <i className="fas fa-shield-alt text-2xl text-chart-1"></i>
              </div>
              <h3 className="text-xl font-semibold mb-4 text-foreground">Secure & Reliable</h3>
              <p className="text-foreground">Your credentials are encrypted and secure. Our system monitors booking success rates and adapts for maximum reliability.</p>
            </div>
          </div>
        </div>
      </section>

      <AuthModal 
        isOpen={isAuthModalOpen} 
        onClose={() => setIsAuthModalOpen(false)} 
      />
    </>
  );
}
