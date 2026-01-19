import { useState } from "react";
import SidebarLayout from "@/components/layout-sidebar";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { FileText, Upload, Trash2, Loader2, RefreshCw } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface PdfDocument {
  id: number;
  fileName: string;
  originalName: string;
  filePath: string;
  textContent: string | null;
  fileSize: number | null;
  uploadedBy: number;
  createdAt: string;
}

export default function AdminPdfsPage() {
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [reprocessing, setReprocessing] = useState(false);

  const { data: pdfs = [], isLoading } = useQuery<PdfDocument[]>({
    queryKey: ["/api/admin/pdfs"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/admin/pdfs/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/pdfs"] });
      toast({
        title: "Sucesso",
        description: "PDF removido com sucesso.",
      });
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Falha ao remover o PDF.",
        variant: "destructive",
      });
    },
  });

  const deleteMultipleMutation = useMutation({
    mutationFn: async (ids: number[]) => {
      await apiRequest("POST", "/api/admin/pdfs/delete-multiple", { ids });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/pdfs"] });
      setSelectedIds(new Set());
      toast({
        title: "Sucesso",
        description: "PDFs removidos com sucesso.",
      });
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Falha ao remover os PDFs.",
        variant: "destructive",
      });
    },
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const validFiles: File[] = [];
    const maxSize = 2 * 1024 * 1024 * 1024; // 2GB

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.type !== "application/pdf") {
        toast({
          title: "Erro",
          description: `"${file.name}" não é um arquivo PDF.`,
          variant: "destructive",
        });
        continue;
      }
      if (file.size > maxSize) {
        toast({
          title: "Erro",
          description: `"${file.name}" excede o limite de 2GB.`,
          variant: "destructive",
        });
        continue;
      }
      validFiles.push(file);
    }

    if (validFiles.length === 0) {
      e.target.value = "";
      return;
    }

    setUploading(true);
    let successCount = 0;
    let failCount = 0;

    for (const file of validFiles) {
      const formData = new FormData();
      formData.append("file", file);

      try {
        const response = await fetch("/api/admin/pdfs", {
          method: "POST",
          body: formData,
          credentials: "include",
        });

        if (!response.ok) {
          throw new Error("Upload failed");
        }
        successCount++;
      } catch (err) {
        failCount++;
      }
    }

    queryClient.invalidateQueries({ queryKey: ["/api/admin/pdfs"] });
    
    if (successCount > 0) {
      toast({
        title: "Sucesso",
        description: `${successCount} arquivo(s) carregado(s) com sucesso.`,
      });
    }
    if (failCount > 0) {
      toast({
        title: "Erro",
        description: `${failCount} arquivo(s) falharam ao carregar.`,
        variant: "destructive",
      });
    }

    setUploading(false);
    e.target.value = "";
  };

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return "N/A";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(pdfs.map(p => p.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleSelectOne = (id: number, checked: boolean) => {
    const newSet = new Set(selectedIds);
    if (checked) {
      newSet.add(id);
    } else {
      newSet.delete(id);
    }
    setSelectedIds(newSet);
  };

  const handleDeleteSelected = () => {
    if (selectedIds.size === 0) return;
    deleteMultipleMutation.mutate(Array.from(selectedIds));
  };

  const handleReprocessPdfs = async () => {
    setReprocessing(true);
    try {
      const response = await apiRequest("POST", "/api/admin/pdfs/reprocess");
      const result = await response.json();
      
      queryClient.invalidateQueries({ queryKey: ["/api/admin/pdfs"] });
      
      toast({
        title: "Reprocessamento concluído",
        description: result.message,
      });
    } catch (err) {
      toast({
        title: "Erro",
        description: "Falha ao reprocessar os PDFs.",
        variant: "destructive",
      });
    } finally {
      setReprocessing(false);
    }
  };

  const allSelected = pdfs.length > 0 && selectedIds.size === pdfs.length;
  const someSelected = selectedIds.size > 0;

  return (
    <SidebarLayout>
      <div className="container p-6 max-w-5xl mx-auto h-full overflow-y-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold mb-2">Manuais PDF</h1>
          <p className="text-muted-foreground">
            Carregue os manuais técnicos em PDF. A IA usará estes documentos para responder as perguntas dos usuários.
          </p>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="w-5 h-5" />
              Carregar Novo PDF
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <Input
                type="file"
                accept=".pdf"
                multiple
                onChange={handleFileUpload}
                disabled={uploading}
                className="max-w-md"
                data-testid="input-pdf-upload"
              />
              {uploading && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Processando...
                </div>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              Tamanho máximo: 2GB por arquivo. Você pode selecionar vários arquivos. O texto será extraído automaticamente para consulta.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <CardTitle>Documentos Carregados</CardTitle>
              {pdfs.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleReprocessPdfs}
                  disabled={reprocessing}
                  data-testid="button-reprocess-pdfs"
                >
                  {reprocessing ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <RefreshCw className="w-4 h-4 mr-2" />
                  )}
                  Reprocessar Textos
                </Button>
              )}
            </div>
            {pdfs.length > 0 && (
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="select-all"
                    checked={allSelected}
                    onCheckedChange={handleSelectAll}
                    data-testid="checkbox-select-all"
                  />
                  <label htmlFor="select-all" className="text-sm cursor-pointer">
                    Selecionar todos
                  </label>
                </div>
                {someSelected && (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleDeleteSelected}
                    disabled={deleteMultipleMutation.isPending}
                    data-testid="button-delete-selected"
                  >
                    {deleteMultipleMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                      <Trash2 className="w-4 h-4 mr-2" />
                    )}
                    Apagar {selectedIds.size} selecionado(s)
                  </Button>
                )}
              </div>
            )}
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : pdfs.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>Nenhum documento carregado ainda.</p>
                <p className="text-sm">Carregue manuais PDF para a IA consultar.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pdfs.map((pdf) => (
                  <div
                    key={pdf.id}
                    className="flex items-center justify-between p-4 border rounded-lg"
                    data-testid={`pdf-item-${pdf.id}`}
                  >
                    <div className="flex items-center gap-3">
                      <Checkbox
                        checked={selectedIds.has(pdf.id)}
                        onCheckedChange={(checked) => handleSelectOne(pdf.id, !!checked)}
                        data-testid={`checkbox-pdf-${pdf.id}`}
                      />
                      <FileText className="w-8 h-8 text-red-500" />
                      <div>
                        <p className="font-medium">{pdf.originalName}</p>
                        <p className="text-sm text-muted-foreground">
                          {formatFileSize(pdf.fileSize)} | Carregado em{" "}
                          {pdf.createdAt && format(new Date(pdf.createdAt), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                        </p>
                        {pdf.textContent && (
                          <p className="text-xs text-muted-foreground mt-1">
                            {pdf.textContent.length.toLocaleString()} caracteres extraídos
                          </p>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteMutation.mutate(pdf.id)}
                      disabled={deleteMutation.isPending}
                      data-testid={`button-delete-pdf-${pdf.id}`}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </SidebarLayout>
  );
}
