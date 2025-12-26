import { useLocation, useRoute } from "wouter";
import { useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, XCircle, Clock, ArrowLeft } from "lucide-react";
import { queryClient } from "@/lib/queryClient";

type ResultType = "success" | "failure" | "pending";

interface PaymentResultProps {
  type: ResultType;
}

function PaymentResultContent({ type }: PaymentResultProps) {
  const [, navigate] = useLocation();

  useEffect(() => {
    if (type === "success") {
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
    }
  }, [type]);

  const config = {
    success: {
      icon: CheckCircle,
      iconColor: "text-green-500",
      title: "Pagamento Aprovado!",
      description: "Seu plano foi atualizado com sucesso. Aproveite todos os recursos!",
      buttonText: "Ir para o Chat",
      buttonPath: "/chat"
    },
    failure: {
      icon: XCircle,
      iconColor: "text-red-500",
      title: "Pagamento não Aprovado",
      description: "Houve um problema com seu pagamento. Por favor, tente novamente ou escolha outro método de pagamento.",
      buttonText: "Tentar Novamente",
      buttonPath: "/plans"
    },
    pending: {
      icon: Clock,
      iconColor: "text-yellow-500",
      title: "Pagamento Pendente",
      description: "Seu pagamento está sendo processado. Assim que for confirmado, seu plano será atualizado automaticamente.",
      buttonText: "Ver Planos",
      buttonPath: "/plans"
    }
  };

  const currentConfig = config[type];
  const Icon = currentConfig.icon;

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="max-w-md w-full">
        <CardHeader className="text-center">
          <Icon className={`w-16 h-16 mx-auto mb-4 ${currentConfig.iconColor}`} />
          <CardTitle className="text-2xl" data-testid={`text-payment-${type}`}>
            {currentConfig.title}
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center space-y-6">
          <p className="text-muted-foreground">
            {currentConfig.description}
          </p>
          <div className="flex flex-col gap-3">
            <Button 
              onClick={() => navigate(currentConfig.buttonPath)}
              data-testid="button-payment-action"
            >
              {currentConfig.buttonText}
            </Button>
            <Button 
              variant="ghost" 
              onClick={() => navigate("/")}
              data-testid="button-go-home"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar ao Início
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function PaymentSuccess() {
  return <PaymentResultContent type="success" />;
}

export function PaymentFailure() {
  return <PaymentResultContent type="failure" />;
}

export function PaymentPending() {
  return <PaymentResultContent type="pending" />;
}
