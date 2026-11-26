import axios from 'axios';
import { Order, OrdersResponse, OrderStats, WebhookEvent, User } from '../types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('crm_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authApi = {
  login: async (email: string, password: string) => {
    const res = await api.post<{ accessToken: string; user: User }>('/auth/login', { email, password });
    if (res.data.accessToken) {
      localStorage.setItem('crm_token', res.data.accessToken);
    }
    return res.data;
  },
  register: async (name: string, email: string, password: string) => {
    const res = await api.post<{ accessToken: string; user: User }>('/auth/register', { name, email, password });
    if (res.data.accessToken) {
      localStorage.setItem('crm_token', res.data.accessToken);
    }
    return res.data;
  },
  getMe: async () => {
    const res = await api.get<User>('/auth/me');
    return res.data;
  },
  logout: () => {
    localStorage.removeItem('crm_token');
  },
};

export const ordersApi = {
  getOrders: async (params: {
    page?: number;
    limit?: number;
    search?: string;
    financialStatus?: string;
    fulfillmentStatus?: string;
    startDate?: string;
    endDate?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) => {
    const res = await api.get<OrdersResponse>('/orders', { params });
    return res.data;
  },
  getOrderById: async (id: string) => {
    const res = await api.get<Order>(`/orders/${id}`);
    return res.data;
  },
  createOrder: async (data: {
    lineItems: Array<{
      title: string;
      price: number;
      quantity: number;
      sku?: string;
      variantTitle?: string;
    }>;
    customer?: {
      firstName?: string;
      lastName?: string;
      email?: string;
      phone?: string;
    };
    financialStatus?: string;
    note?: string;
    currency?: string;
  }) => {
    const res = await api.post<{ message: string; order: Order }>('/orders', data);
    return res.data;
  },
  syncShopify: async () => {
    const res = await api.post<{ message: string; count: number }>('/orders/sync');
    return res.data;
  },
  getStats: async () => {
    const res = await api.get<OrderStats>('/orders/stats');
    return res.data;
  },
};

export const webhooksApi = {
  getLogs: async (page = 1, limit = 20, status?: string) => {
    const res = await api.get<{ data: WebhookEvent[]; meta: any }>('/webhooks/logs', {
      params: { page, limit, status },
    });
    return res.data;
  },
  retry: async (id: string) => {
    const res = await api.post<{ message: string }>(`/webhooks/retry/${id}`);
    return res.data;
  },
};

export default api;
