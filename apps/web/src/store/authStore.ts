import { create } from 'zustand';
import { api } from '../lib/axios';
import { disconnectSocket } from '../lib/socket';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
  jobTitle?: string;
  bio?: string;
  timezone?: string;
  avatarUrl?: string;
}

export interface Organization {
  _id: string;
  name: string;
  description?: string;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  organizations: Organization[];
  currentOrg: Organization | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  setAuth: (user: User, token: string) => void;
  setUser: (user: User) => void;
  setOrganizations: (orgs: Organization[]) => void;
  setCurrentOrg: (org: Organization) => void;
  fetchProfile: () => Promise<void>;
  fetchOrganizations: () => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: localStorage.getItem('accessToken'),
  organizations: [],
  currentOrg: null,
  isLoading: true,
  isAuthenticated: Boolean(localStorage.getItem('accessToken')),

  setAuth: (user, token) => {
    localStorage.setItem('accessToken', token);
    set({ user, accessToken: token, isAuthenticated: true, isLoading: false });
  },

  setUser: (user) => set({ user }),

  setOrganizations: (organizations) => {
    set({ organizations });
    if (organizations.length > 0 && !get().currentOrg) {
      set({ currentOrg: organizations[0] });
    }
  },

  setCurrentOrg: (currentOrg) => set({ currentOrg }),

  fetchProfile: async () => {
    try {
      set({ isLoading: true });
      const res = await api.get('/users/me');
      if (res.data) {
        set({ user: res.data, isAuthenticated: true });
        await get().fetchOrganizations();
      }
    } catch {
      localStorage.removeItem('accessToken');
      set({ user: null, accessToken: null, isAuthenticated: false });
    } finally {
      set({ isLoading: false });
    }
  },

  fetchOrganizations: async () => {
    try {
      const res = await api.get('/organizations');
      if (res.data) {
        get().setOrganizations(res.data);
      }
    } catch (err) {
      console.error('Failed to fetch organizations:', err);
    }
  },

  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore
    } finally {
      localStorage.removeItem('accessToken');
      disconnectSocket();
      set({ user: null, accessToken: null, isAuthenticated: false, currentOrg: null, organizations: [] });
    }
  },
}));
