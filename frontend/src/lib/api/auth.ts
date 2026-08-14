/**
 * Authentication API calls.
 */
import { apiClient, setTokens, clearAuth } from "./client";
import type { User, Tokens } from "@/types";

export interface RegisterData {
  phone: string;
  password: string;
  email?: string;
}

export interface LoginData {
  phone: string;
  password: string;
}

export interface AuthResponse {
  user: User;
  tokens: Tokens;
  message: string;
}

export const authApi = {
  async register(data: RegisterData): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>("/auth/register", data);
    setTokens(response.data.tokens.access_token, response.data.tokens.refresh_token);
    return response.data;
  },

  async login(data: LoginData): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>("/auth/login", data);
    setTokens(response.data.tokens.access_token, response.data.tokens.refresh_token);
    return response.data;
  },

  async verifyOTP(phone: string, otp_code: string): Promise<{ message: string }> {
    const response = await apiClient.post("/auth/verify-otp", { phone, otp_code });
    return response.data;
  },

  async logout(): Promise<void> {
    await apiClient.post("/auth/logout").catch(() => {});
    clearAuth();
  },

  async changePassword(current: string, newPass: string): Promise<{ message: string }> {
    const response = await apiClient.post("/auth/change-password", {
      current_password: current,
      new_password: newPass,
    });
    return response.data;
  },

  async getMe(): Promise<User> {
    const response = await apiClient.get<User>("/auth/me");
    return response.data;
  },
};
