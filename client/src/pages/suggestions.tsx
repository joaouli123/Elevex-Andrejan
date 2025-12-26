import { useState } from "react";
import SidebarLayout from "@/components/layout-sidebar";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Send, MessageSquare, Loader2, CheckCircle } from "lucide-react";

export default function SuggestionsPage() {
  const { toast } = useToast();
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  const sendMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/suggestions", { subject, message });
    },
    onSuccess: () => {
      setSent(true);
      setSubject("");
      setMessage("");
      toast({
        title: "Sugestão enviada!",
        description: "Obrigado pelo seu feedback. Iremos analisar sua mensagem.",
      });
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Não foi possível enviar sua sugestão. Tente novamente.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) {
      toast({
        title: "Campos obrigatórios",
        description: "Por favor, preencha o assunto e a mensagem.",
        variant: "destructive",
      });
      return;
    }
    sendMutation.mutate();
  };

  if (sent) {
    return (
      <SidebarLayout>
        <div className="flex items-center justify-center h-full p-6">
          <Card className="max-w-md w-full text-center">
            <CardContent className="pt-8 pb-8">
              <CheckCircle className="w-16 h-16 mx-auto mb-4 text-green-500" />
              <h2 className="text-xl font-bold mb-2">Obrigado!</h2>
              <p className="text-muted-foreground mb-6">
                Sua sugestão foi enviada com sucesso. Agradecemos o seu feedback!
              </p>
              <Button onClick={() => setSent(false)} data-testid="button-new-suggestion">
                Enviar outra sugestão
              </Button>
            </CardContent>
          </Card>
        </div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout>
      <div className="container p-6 max-w-2xl mx-auto h-full overflow-y-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold mb-2 flex items-center gap-2">
            <MessageSquare className="w-6 h-6" />
            Sugestões
          </h1>
          <p className="text-muted-foreground">
            Envie suas sugestões, dúvidas ou feedbacks para nossa equipe.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Enviar Sugestão</CardTitle>
            <CardDescription>
              Queremos ouvir você! Sua opinião é muito importante para melhorarmos o Elevex.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="subject">Assunto</Label>
                <Input
                  id="subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Ex: Sugestão de melhoria, Relato de problema..."
                  data-testid="input-subject"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="message">Mensagem</Label>
                <Textarea
                  id="message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Descreva sua sugestão ou feedback em detalhes..."
                  rows={6}
                  data-testid="input-message"
                />
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={sendMutation.isPending}
                data-testid="button-send-suggestion"
              >
                {sendMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Enviando...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Enviar Sugestão
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </SidebarLayout>
  );
}
