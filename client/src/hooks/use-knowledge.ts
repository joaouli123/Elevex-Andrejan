import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type CreateKnowledgeRequest, type UpdateKnowledgeRequest } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useKnowledgeList() {
  return useQuery({
    queryKey: [api.knowledge.list.path],
    queryFn: async () => {
      const res = await fetch(api.knowledge.list.path);
      if (!res.ok) throw new Error("Failed to fetch knowledge base");
      return api.knowledge.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateKnowledge() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: CreateKnowledgeRequest) => {
      const res = await fetch(api.knowledge.create.path, {
        method: api.knowledge.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to create entry");
      return api.knowledge.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.knowledge.list.path] });
      toast({ title: "Sucesso", description: "Base de conhecimento atualizada!" });
    },
    onError: () => {
      toast({ title: "Erro", description: "Falha ao criar registro.", variant: "destructive" });
    },
  });
}

export function useUpdateKnowledge() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: number } & UpdateKnowledgeRequest) => {
      const url = buildUrl(api.knowledge.update.path, { id });
      const res = await fetch(url, {
        method: api.knowledge.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error("Failed to update entry");
      return api.knowledge.update.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.knowledge.list.path] });
      toast({ title: "Sucesso", description: "Registro atualizado!" });
    },
    onError: () => {
      toast({ title: "Erro", description: "Falha ao atualizar registro.", variant: "destructive" });
    },
  });
}

export function useDeleteKnowledge() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.knowledge.delete.path, { id });
      const res = await fetch(url, { method: api.knowledge.delete.method });
      if (!res.ok) throw new Error("Failed to delete entry");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.knowledge.list.path] });
      toast({ title: "Deletado", description: "Registro removido com sucesso." });
    },
  });
}

export function useAdminUsers() {
  return useQuery({
    queryKey: [api.admin.users.path],
    queryFn: async () => {
      const res = await fetch(api.admin.users.path);
      if (!res.ok) throw new Error("Failed to fetch users");
      return api.admin.users.responses[200].parse(await res.json());
    },
  });
}
