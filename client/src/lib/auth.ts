// Simple auth state management (in production, use Clerk)
interface AuthState {
  user: any | null;
  isAuthenticated: boolean;
}

let authState: AuthState = {
  user: null,
  isAuthenticated: false,
};

const listeners: ((state: AuthState) => void)[] = [];

function notifyListeners() {
  listeners.forEach(listener => listener(authState));
}

export const auth = {
  getState: () => authState,
  
  subscribe: (listener: (state: AuthState) => void) => {
    listeners.push(listener);
    return () => {
      const index = listeners.indexOf(listener);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    };
  },

  signIn: async (email: string, password: string) => {
    try {
      const response = await fetch('/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        throw new Error('Sign in failed');
      }

      const user = await response.json();
      authState = { user, isAuthenticated: true };
      notifyListeners();
      return user;
    } catch (error) {
      throw error;
    }
  },

  signUp: async (email: string, name: string, password: string) => {
    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name }),
      });

      if (!response.ok) {
        throw new Error('Sign up failed');
      }

      const user = await response.json();
      authState = { user, isAuthenticated: true };
      notifyListeners();
      return user;
    } catch (error) {
      throw error;
    }
  },

  signOut: () => {
    authState = { user: null, isAuthenticated: false };
    notifyListeners();
  },
};
