import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Mail, Loader2, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import elevexLogo from "@assets/Elevex_1766766992600.png";

export default function VerifyPendingPage() {
  const [isResending, setIsResending] = useState(false);
  const [resent, setResent] = useState(false);
  const { toast } = useToast();
  
  const email = localStorage.getItem('elevex_pending_verification_email') || '';

  const handleResend = async () => {
    if (!email) {
      toast({
        title: "Erro",
        description: "Email não encontrado. Tente fazer login novamente.",
        variant: "destructive",
      });
      return;
    }

    setIsResending(true);
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      if (res.ok) {
        setResent(true);
        toast({
          title: "Email enviado!",
          description: "Verifique sua caixa de entrada.",
        });
      } else {
        const data = await res.json();
        toast({
          title: "Erro",
          description: data.message || "Erro ao reenviar email",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Erro",
        description: "Erro ao reenviar email",
        variant: "destructive",
      });
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-secondary/30 p-4">
      <Card className="w-full max-w-md shadow-2xl border-border/60">
        <CardHeader className="space-y-4 flex flex-col items-center text-center pb-6">
          <Link href="/">
            <img src={elevexLogo} alt="Elevex" className="h-16 w-auto object-contain cursor-pointer hover:opacity-80 transition-opacity" />
          </Link>
          <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
            <Mail className="w-10 h-10 text-primary" />
          </div>
          <div className="space-y-2">
            <CardTitle className="text-2xl">Verifique seu email</CardTitle>
            <CardDescription className="text-base">
              Enviamos um link de verificação para:
            </CardDescription>
            {email && (
              <p className="font-semibold text-foreground">{email}</p>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-muted/50 rounded-lg p-4 text-sm text-muted-foreground space-y-2">
            <p>Clique no link enviado para seu email para ativar sua conta.</p>
            <p>Verifique também a pasta de spam.</p>
          </div>

          <div className="space-y-3">
            <Button
              onClick={handleResend}
              variant="outline"
              className="w-full"
              disabled={isResending || resent}
              data-testid="button-resend-verification"
            >
              {isResending ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : resent ? (
                <CheckCircle className="w-4 h-4 mr-2 text-green-500" />
              ) : null}
              {resent ? "Email reenviado!" : "Reenviar email de verificação"}
            </Button>

            <Link href="/login">
              <Button variant="default" className="w-full" data-testid="button-back-to-login">
                Voltar para o login
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
