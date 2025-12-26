import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { type ChatRequest } from "@shared/schema";
import { getDeviceId } from "./use-auth";
import { useToast } from "@/hooks/use-toast";

export function useChatHistory() {
  return useQuery({
    queryKey: [api.chat.history.path],
    queryFn: async () => {
      const res = await fetch(api.chat.history.path);
      if (!res.ok) throw new Error("Failed to fetch history");
      return api.chat.history.responses[200].parse(await res.json());
    },
  });
}

export function useChatSession(id: number | null) {
  return useQuery({
    queryKey: [api.chat.session.path, id],
    enabled: !!id,
    queryFn: async () => {
      if (!id) return null;
      const url = api.chat.session.path.replace(":id", id.toString());
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch session");
      return api.chat.session.responses[200].parse(await res.json());
    },
  });
}

export function useSendMessage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ message, sessionId }: { message: string, sessionId?: number }) => {
      const deviceId = getDeviceId();
      const payload: ChatRequest = { message, sessionId, deviceId };
      
      const res = await fetch(api.chat.send.path, {
        method: api.chat.send.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        if (res.status === 402) throw new Error("Limite de mensagens atingido. Faça um upgrade!");
        if (res.status === 403) throw new Error("Sessão expirada ou inválida.");
        throw new Error("Erro ao enviar mensagem");
      }
      
      return api.chat.send.responses[200].parse(await res.json());
    },
    onSuccess: (data) => {
      // Invalidate relevant queries to update UI
      queryClient.invalidateQueries({ queryKey: [api.chat.history.path] });
      if (data.sessionId) {
        queryClient.invalidateQueries({ queryKey: [api.chat.session.path, data.sessionId] });
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Erro",
        description: error.message,
        variant: "destructive",
      });
    }
  });
}
