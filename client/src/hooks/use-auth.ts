import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { v4 as uuidv4 } from "uuid";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";

const DEVICE_ID_KEY = "elevex_device_id";

export function getDeviceId() {
  let deviceId = localStorage.getItem(DEVICE_ID_KEY);
  if (!deviceId) {
    deviceId = uuidv4();
    localStorage.setItem(DEVICE_ID_KEY, deviceId);
  }
  return deviceId;
}

export function useUser() {
  return useQuery({
    queryKey: [api.auth.me.path],
    queryFn: async () => {
      const res = await fetch(api.auth.me.path);
      if (res.status === 401) return null;
      if (!res.ok) throw new Error("Failed to fetch user");
      return api.auth.me.responses[200].parse(await res.json());
    },
    retry: false,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      const deviceId = getDeviceId();
      const res = await fetch(api.auth.login.path, {
        method: api.auth.login.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: email, password, deviceId }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        if (res.status === 401) throw new Error("Credenciais inválidas");
        if (res.status === 403) {
          if (errorData.emailNotVerified) {
            // Store email for resend verification
            localStorage.setItem('elevex_pending_verification_email', errorData.email);
            throw new Error("EMAIL_NOT_VERIFIED");
          }
          throw new Error(errorData.message || "Limite de dispositivos atingido para sua conta");
        }
        throw new Error("Falha no login");
      }
      return api.auth.login.responses[200].parse(await res.json());
    },
    onSuccess: (user) => {
      queryClient.setQueryData([api.auth.me.path], user);
      toast({ title: "Bem-vindo de volta!", description: `Logado como ${user.fullName}` });
      setLocation("/chat");
    },
    onError: (error: Error) => {
      if (error.message === "EMAIL_NOT_VERIFIED") {
        setLocation("/verify-pending");
        return;
      }
      toast({
        title: "Erro ao entrar",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

export function useRegister() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: { email: string; password: string; fullName: string; phone: string; coupon?: string }) => {
      const deviceId = getDeviceId();
      const res = await fetch(api.auth.register.path, {
        method: api.auth.register.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, deviceId }),
      });

      if (!res.ok) {
        if (res.status === 409) throw new Error("Este email já está cadastrado");
        throw new Error("Falha no cadastro");
      }
      const result = await res.json();
      // Store email for verification page
      localStorage.setItem('elevex_pending_verification_email', data.email);
      return result;
    },
    onSuccess: () => {
      toast({ title: "Conta criada!", description: "Verifique seu email para ativar sua conta." });
      setLocation("/verify-pending");
    },
    onError: (error: Error) => {
      toast({
        title: "Erro no cadastro",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async () => {
      const deviceId = getDeviceId();
      const res = await fetch(api.auth.logout.path, {
        method: api.auth.logout.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId }),
      });
      if (!res.ok) throw new Error("Logout failed");
    },
    onSuccess: () => {
      queryClient.setQueryData([api.auth.me.path], null);
      setLocation("/");
      toast({ title: "Saiu com sucesso" });
    },
  });
}
