import { User } from '../types';
import { apiClient, USE_MOCK_API, mockDelay } from './api';
import { mockDb } from '../mocks/mockDb';

export interface LoginCredentials {
  identifier: string; // email or phone
  password?: string;
  otp?: string;
  rememberMe?: boolean;
}

export interface RegisterPayload {
  name: string;
  email: string;
  phone: string;
  age: number;
  gender: string;
  city: string;
  password?: string;
  caregiverName?: string;
  caregiverPhone?: string;
}

export const authService = {
  async login(credentials: LoginCredentials): Promise<{ user: User; token: string }> {
    if (USE_MOCK_API) {
      const user = mockDb.getUser();
      const token = `mock_jwt_token_${Date.now()}`;
      localStorage.setItem('senior_sathi_auth_token', token);
      localStorage.setItem('senior_sathi_current_user', JSON.stringify(user));
      return mockDelay({ user, token }, 300);
    }
    const response = await apiClient.post('/api/v1/auth/login', credentials);
    const { user, token } = response.data;
    localStorage.setItem('senior_sathi_auth_token', token);
    localStorage.setItem('senior_sathi_current_user', JSON.stringify(user));
    return { user, token };
  },

  async register(payload: RegisterPayload): Promise<{ user: User; token: string }> {
    if (USE_MOCK_API) {
      const newUser: User = {
        id: `usr_${Date.now()}`,
        name: payload.name,
        email: payload.email,
        phone: payload.phone,
        age: payload.age,
        gender: payload.gender,
        city: payload.city,
        primaryCaregiver: payload.caregiverName
          ? {
              name: payload.caregiverName,
              relationship: 'Family Member',
              phone: payload.caregiverPhone || '',
              status: 'active',
            }
          : undefined,
        preferences: {
          fontSize: 'normal',
          highContrast: false,
          voiceHints: true,
          smsNotifications: true,
          whatsappAlerts: true,
          emailSummary: true,
          caregiverSync: true,
        },
      };
      mockDb.updateUser(newUser);
      const token = `mock_jwt_token_${Date.now()}`;
      localStorage.setItem('senior_sathi_auth_token', token);
      localStorage.setItem('senior_sathi_current_user', JSON.stringify(newUser));
      return mockDelay({ user: newUser, token }, 400);
    }
    const response = await apiClient.post('/api/v1/auth/register', payload);
    const { user, token } = response.data;
    localStorage.setItem('senior_sathi_auth_token', token);
    localStorage.setItem('senior_sathi_current_user', JSON.stringify(user));
    return { user, token };
  },

  async requestPasswordReset(identifier: string): Promise<{ success: boolean; message: string }> {
    if (USE_MOCK_API) {
      return mockDelay({
        success: true,
        message: `A secure verification code has been dispatched to ${identifier}.`,
      }, 350);
    }
    const response = await apiClient.post('/api/v1/auth/forgot-password', { identifier });
    return response.data;
  },

  async getCurrentUser(): Promise<User | null> {
    if (USE_MOCK_API) {
      const token = localStorage.getItem('senior_sathi_auth_token');
      if (!token) return null;
      return mockDelay(mockDb.getUser(), 100);
    }
    try {
      const response = await apiClient.get('/api/v1/auth/me');
      const user = response.data;
      if (user) {
        localStorage.setItem('senior_sathi_current_user', JSON.stringify(user));
      }
      return user;
    } catch {
      localStorage.removeItem('senior_sathi_auth_token');
      localStorage.removeItem('senior_sathi_current_user');
      return null;
    }
  },

  async updateProfile(updates: Partial<User>): Promise<User> {
    if (USE_MOCK_API) {
      const updated = mockDb.updateUser(updates);
      localStorage.setItem('senior_sathi_current_user', JSON.stringify(updated));
      return mockDelay(updated, 250);
    }

    // 1. Update basic profile info
    const profilePayload: any = {};
    if (updates.name) profilePayload.name = updates.name;
    if (updates.phone) profilePayload.phone = updates.phone;
    if (updates.city) profilePayload.city = updates.city;
    if (updates.bloodGroup) profilePayload.bloodGroup = updates.bloodGroup;
    if (updates.age) profilePayload.age = updates.age;
    if (updates.gender) profilePayload.gender = updates.gender;

    let updatedUser: User;
    if (Object.keys(profilePayload).length > 0) {
      const res = await apiClient.patch('/api/v1/users/me', profilePayload);
      updatedUser = res.data;
    } else {
      const res = await apiClient.get('/api/v1/users/me');
      updatedUser = res.data;
    }

    // 2. Update accessibility / preferences if provided
    if (updates.preferences) {
      const prefRes = await apiClient.patch('/api/v1/users/me/preferences', updates.preferences);
      updatedUser.preferences = prefRes.data;
    }

    localStorage.setItem('senior_sathi_current_user', JSON.stringify(updatedUser));
    return updatedUser;
  },

  async updatePreferences(preferences: Partial<User['preferences']>): Promise<User['preferences']> {
    if (USE_MOCK_API) {
      const updated = mockDb.updateUser({ preferences: { ...mockDb.getUser().preferences, ...preferences } });
      localStorage.setItem('senior_sathi_current_user', JSON.stringify(updated));
      return mockDelay(updated.preferences, 200);
    }
    const res = await apiClient.patch('/api/v1/users/me/preferences', preferences);
    return res.data;
  },

  async logout(): Promise<void> {
    localStorage.removeItem('senior_sathi_auth_token');
    localStorage.removeItem('senior_sathi_current_user');
    if (!USE_MOCK_API) {
      try {
        await apiClient.post('/api/v1/auth/logout');
      } catch (err) {
        // Ignored on logout
      }
    }
  },
};

