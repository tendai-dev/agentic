import { SignIn, SignUp } from '@clerk/clerk-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useState } from 'react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const [isSignUp, setIsSignUp] = useState(false);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md" data-testid="auth-modal">
        <DialogHeader className="text-center mb-4">
          <div className="w-16 h-16 bg-primary/10 rounded-xl flex items-center justify-center mx-auto mb-4">
            <i className="fas fa-robot text-2xl text-primary"></i>
          </div>
          <DialogTitle className="text-2xl font-bold">
            Welcome to CourtAI
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col space-y-4">
          <div className="flex space-x-2">
            <Button 
              variant={!isSignUp ? "default" : "outline"}
              onClick={() => setIsSignUp(false)}
              className="flex-1"
              data-testid="button-signin-tab"
            >
              Sign In
            </Button>
            <Button 
              variant={isSignUp ? "default" : "outline"}
              onClick={() => setIsSignUp(true)}
              className="flex-1"
              data-testid="button-signup-tab"
            >
              Sign Up
            </Button>
          </div>
          
          <div className="flex justify-center">
            {isSignUp ? (
              <SignUp 
                afterSignUpUrl="/dashboard"
                afterSignInUrl="/dashboard"
                routing="hash"
              />
            ) : (
              <SignIn 
                afterSignInUrl="/dashboard"
                afterSignUpUrl="/dashboard"
                routing="hash"
              />
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
