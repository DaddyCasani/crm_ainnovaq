"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useAuth } from "@/features/auth/auth-provider";
import { api } from "@/lib/api";

type LoginRequest = {
  email: string;
  password: string;
};

type LoginResponse = {
  token: string;
  expiresAt: string;
};

export function useLogin() {
  const router = useRouter();
  const { setSession } = useAuth();

  return useMutation({
    mutationFn: (credentials: LoginRequest) =>
      api<LoginResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify(credentials),
      }),
    onSuccess: (data) => {
      setSession(data.token);
      router.replace("/dashboard");
    },
  });
}
