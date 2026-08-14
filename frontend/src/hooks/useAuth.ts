/**
 * Auth hook — provides current user and auth actions.
 */
"use client";
import { useAuthStore } from "@/store/authStore";
import { authApi } from "@/lib/api/auth";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import toast from "react-hot-toast";

export function useAuth() {
  const { user, isAuthenticated, isLoading, setUser, setLoading, reset } = useAuthStore();
  const router = useRouter();

  const login = useCallback(
    async (phone: string, password: string) => {
      setLoading(true);
      try {
        const response = await authApi.login({ phone, password });
        setUser(response.user);
        toast.success("Welcome back!");
        router.push("/matches");
        return response;
      } catch (error: unknown) {
        const message =
          (error as { response?: { data?: { detail?: string } } }).response?.data?.detail ||
          "Login failed. Please try again.";
        toast.error(message);
        throw error;
      } finally {
        setLoading(false);
      }
    },
    [setUser, setLoading, router]
  );

  const register = useCallback(
    async (phone: string, password: string, email?: string) => {
      setLoading(true);
      try {
        const response = await authApi.register({ phone, password, email });
        setUser(response.user);
        toast.success("Account created! Please verify your phone.");
        router.push("/verify");
        return response;
      } catch (error: unknown) {
        const message =
          (error as { response?: { data?: { detail?: string } } }).response?.data?.detail ||
          "Registration failed.";
        toast.error(message);
        throw error;
      } finally {
        setLoading(false);
      }
    },
    [setUser, setLoading, router]
  );

  const logout = useCallback(async () => {
    await authApi.logout();
    reset();
    router.push("/login");
    toast.success("Logged out successfully");
  }, [reset, router]);

  return {
    user,
    isAuthenticated,
    isLoading,
    login,
    register,
    logout,
  };
}
