import { create } from "zustand";
import axios from "axios";
import { User } from "./types";

// Create Axios Instance with automatic headers
export const api = axios.create({
  baseURL: "/api/v1",
  timeout: 10000,
});

// Request interceptor to inject X-Request-ID and Auth token
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers["Authorization"] = `Bearer ${token}`;
  }
  
  // Generate a random client UUID v4-like for X-Request-ID
  const uuid = "req-cli-" + Math.random().toString(36).substring(2, 11) + "-" + Math.random().toString(36).substring(2, 11);
  config.headers["X-Request-ID"] = uuid;
  config.headers["X-Client-Version"] = "1.0.0";
  
  return config;
}, (error) => {
  return Promise.reject(error);
});

interface AuthState {
  accessToken: string | null;
  currentUser: User | null;
  lastLoginTime: string | null;
  simulatedInsertedKeyUserId: string | null; // For simulating physical hardware key insertion
  notifications: Array<{ requestId: string; title: string; oldStatus: string; newStatus: string; read: boolean }>;
  
  // Actions
  loginBegin: (userId: string) => Promise<any>;
  loginComplete: (userId: string, assertion: any) => Promise<any>;
  logout: () => Promise<void>;
  insertSecurityKey: (userId: string | null) => void;
  addNotification: (noti: { requestId: string; title: string; oldStatus: string; newStatus: string }) => void;
  clearNotifications: () => void;
  setAccessToken: (token: string | null, user: User | null) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  accessToken: null,
  currentUser: null,
  lastLoginTime: null,
  simulatedInsertedKeyUserId: "user-cos", // Default simulator key inserted for demo convenience
  notifications: [],

  loginBegin: async (userId: string) => {
    const response = await api.post("/auth/login/begin", { userId });
    return response.data;
  },

  loginComplete: async (userId: string, assertion: any) => {
    const response = await api.post("/auth/login/complete", { userId, assertion });
    if (response.data?.success) {
      const { accessToken, role, user } = response.data.data;
      const loggedUser: User = {
        userId: user.userId,
        name: user.name,
        rank: user.rank,
        role: role,
        department: user.department,
        is_active: true,
        webauthn_registered: true,
        lockedUntil: null
      };

      set({
        accessToken,
        currentUser: loggedUser,
        lastLoginTime: new Date().toISOString()
      });
    }
    return response.data;
  },

  logout: async () => {
    try {
      await api.post("/auth/logout");
    } catch (e) {
      console.warn("Logout endpoint error:", e);
    } finally {
      set({
        accessToken: null,
        currentUser: null,
      });
    }
  },

  insertSecurityKey: (userId: string | null) => {
    set({ simulatedInsertedKeyUserId: userId });
  },

  addNotification: (noti) => {
    set((state) => ({
      notifications: [
        { ...noti, read: false },
        ...state.notifications
      ]
    }));
  },

  clearNotifications: () => {
    set({ notifications: [] });
  },

  setAccessToken: (token, user) => {
    set({ accessToken: token, currentUser: user });
  }
}));
