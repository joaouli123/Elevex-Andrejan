import { useState } from "react";
import SidebarLayout from "@/components/layout-sidebar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useKnowledgeList, useCreateKnowledge, useDeleteKnowledge, useAdminUsers } from "@/hooks/use-knowledge";
import { Plus, Trash2, Search, Users, Database, FileText, Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

// Schema for Knowledge Form
const knowledgeFormSchema = z.object({
  category: z.string().min(1, "Categoria necessária"),
  brand: z.string().min(1, "Marca necessária"),
  model: z.string().min(1, "Modelo necessário"),
  problem: z.string().min(5, "Descrição do problema muito curta"),
  solution: z.string().min(5, "Solução muito curta"),
  keywords: z.string().optional(),
});

type KnowledgeFormValues = z.infer<typeof knowledgeFormSchema>;

export default function AdminDashboard() {
  return (
    <SidebarLayout>
      <div className="container p-6 max-w-7xl mx-auto h-full flex flex-col">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Painel Administrativo</h1>
          <p className="text-muted-foreground">Gerencie usuários e a base de conhecimento técnica.</p>
        </div>

        <Tabs defaultValue="knowledge" className="flex-1 flex flex-col">
          <TabsList className="w-full justify-start border-b border-border rounded-none bg-transparent p-0 mb-6 space-x-6">
            <TabsTrigger 
              value="knowledge" 
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 pb-2"
            >
              <Database className="w-4 h-4 mr-2" />
              Base de Conhecimento
            </TabsTrigger>
            <TabsTrigger 
              value="users" 
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 pb-2"
            >
              <Users className="w-4 h-4 mr-2" />
              Usuários
            </TabsTrigger>
          </TabsList>

          <TabsContent value="knowledge" className="flex-1 overflow-hidden flex flex-col">
            <KnowledgeTab />
          </TabsContent>

          <TabsContent value="users" className="flex-1 overflow-hidden">
            <UsersTab />
          </TabsContent>
        </Tabs>
      </div>
    </SidebarLayout>
  );
}

function KnowledgeTab() {
  const { data: knowledge, isLoading } = useKnowledgeList();
  const { mutate: deleteEntry } = useDeleteKnowledge();
  const { mutate: createEntry } = useCreateKnowledge();
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const { toast } = useToast();

  const extractMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/admin/extract-knowledge");
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/knowledge"] });
      toast({
        title: "Extração Concluída",
        description: `${data.extracted} entradas extraídas de ${data.processedPdfs} PDF(s).`,
      });
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Falha ao extrair conhecimento dos PDFs.",
        variant: "destructive",
      });
    },
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<KnowledgeFormValues>({
    resolver: zodResolver(knowledgeFormSchema)
  });

  const onSubmit = (data: KnowledgeFormValues) => {
    createEntry(data, {
      onSuccess: () => {
        setIsOpen(false);
        reset();
      }
    });
  };

  const filteredKnowledge = knowledge?.filter(k => 
    k.problem.toLowerCase().includes(search.toLowerCase()) || 
    k.brand.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Card className="flex-1 flex flex-col overflow-hidden border-border/60 shadow-md">
      <CardHeader className="flex flex-row items-center justify-between gap-4 pb-4">
        <div>
          <CardTitle>Entradas Técnicas</CardTitle>
          <CardDescription>Soluções para o Chatbot</CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            className="gap-2"
            onClick={() => extractMutation.mutate()}
            disabled={extractMutation.isPending}
            data-testid="button-extract-knowledge"
          >
            {extractMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileText className="w-4 h-4" />
            )}
            {extractMutation.isPending ? "Extraindo..." : "Extrair dos PDFs"}
          </Button>
          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 shadow-lg shadow-primary/20">
                <Plus className="w-4 h-4" /> Nova Entrada
              </Button>
            </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Adicionar Conhecimento</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Marca</Label>
                  <Input placeholder="Ex: Otis" {...register("brand")} />
                  {errors.brand && <span className="text-xs text-destructive">{errors.brand.message}</span>}
                </div>
                <div className="space-y-2">
                  <Label>Modelo</Label>
                  <Input placeholder="Ex: Gen2" {...register("model")} />
                  {errors.model && <span className="text-xs text-destructive">{errors.model.message}</span>}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Categoria</Label>
                <Input placeholder="Ex: Inversor" {...register("category")} />
              </div>
              <div className="space-y-2">
                <Label>Problema</Label>
                <Input placeholder="Descrição do erro..." {...register("problem")} />
                {errors.problem && <span className="text-xs text-destructive">{errors.problem.message}</span>}
              </div>
              <div className="space-y-2">
                <Label>Solução</Label>
                <Input placeholder="Passo a passo..." {...register("solution")} />
                {errors.solution && <span className="text-xs text-destructive">{errors.solution.message}</span>}
              </div>
              <Button type="submit" className="w-full mt-2">Salvar</Button>
            </form>
          </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      
      <div className="px-6 pb-4">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Buscar por problema ou marca..." 
            className="pl-9 bg-secondary/20"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Marca/Modelo</TableHead>
              <TableHead>Problema</TableHead>
              <TableHead>Solução</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">Carregando...</TableCell>
              </TableRow>
            ) : filteredKnowledge?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">Nenhum registro encontrado.</TableCell>
              </TableRow>
            ) : (
              filteredKnowledge?.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">
                    {item.brand} <span className="text-muted-foreground text-xs ml-1">{item.model}</span>
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate" title={item.problem}>{item.problem}</TableCell>
                  <TableCell className="max-w-[300px] truncate text-muted-foreground" title={item.solution}>{item.solution}</TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => deleteEntry(item.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </Card>
  );
}

function UsersTab() {
  const { data: users, isLoading } = useAdminUsers();

  return (
    <Card className="border-border/60 shadow-md">
      <CardHeader>
        <CardTitle>Usuários Cadastrados</CardTitle>
        <CardDescription>Visão geral da base de clientes.</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Plano</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Criado em</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
               <TableRow>
                <TableCell colSpan={5} className="text-center py-8">Carregando...</TableCell>
              </TableRow>
            ) : (
              users?.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">{user.fullName}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell className="capitalize">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      user.plan === 'pro' ? 'bg-primary/10 text-primary' : 'bg-secondary text-secondary-foreground'
                    }`}>
                      {user.plan}
                    </span>
                  </TableCell>
                  <TableCell>{user.subscriptionStatus}</TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    {new Date(user.createdAt!).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
