import SidebarLayout from "@/components/layout-sidebar";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check, Star } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useUser } from "@/hooks/use-auth";

const PLANS = [
  {
    id: "free",
    name: "Gratuito",
    price: "R$ 0",
    features: ["1 diagnóstico por dia", "1 dispositivo", "Acesso básico"],
    current: false,
    color: "bg-secondary"
  },
  {
    id: "starter",
    name: "Iniciante",
    price: "R$ 9,99",
    features: ["5 diagnósticos por dia", "1 dispositivo", "Suporte por e-mail"],
    current: false,
    color: "bg-blue-100 dark:bg-blue-900/20"
  },
  {
    id: "pro",
    name: "Profissional",
    price: "R$ 19,99",
    features: ["Diagnósticos ilimitados", "1 dispositivo", "Suporte prioritário"],
    current: false,
    popular: true,
    color: "bg-primary/5 border-primary"
  },
  {
    id: "enterprise",
    name: "Empresa",
    price: "R$ 99,99",
    features: ["Diagnósticos ilimitados", "Até 5 usuários simultâneos", "Suporte dedicado", "Dashboard gerencial"],
    current: false,
    color: "bg-purple-50 dark:bg-purple-900/10"
  }
];

export default function PlansPage() {
  const { toast } = useToast();
  const { data: user } = useUser();

  const handleSubscribe = (planName: string) => {
    toast({
      title: "Redirecionando...",
      description: `Iniciando checkout para o plano ${planName} via Mercado Pago.`,
    });
    // Integration with Mercado Pago would happen here
  };

  return (
    <SidebarLayout>
      <div className="container p-6 md:p-12 max-w-7xl mx-auto overflow-y-auto h-full">
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold mb-4">Escolha o plano ideal</h1>
          <p className="text-muted-foreground text-lg">Potencialize seus diagnósticos com mais recursos.</p>
        </div>

        <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-8">
          {PLANS.map((plan) => (
            <Card 
              key={plan.name} 
              className={`relative flex flex-col border transition-all duration-200 hover:shadow-xl hover:-translate-y-1 ${plan.popular ? 'border-primary shadow-lg shadow-primary/10' : 'border-border'}`}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground px-4 py-1 rounded-full text-sm font-medium flex items-center gap-1 shadow-lg">
                  <Star className="w-3 h-3 fill-current" />
                  Mais Popular
                </div>
              )}
              
              <CardHeader className="text-center pb-2">
                <CardTitle className="text-xl">{plan.name}</CardTitle>
                <div className="mt-4 mb-2">
                  <span className="text-4xl font-bold tracking-tight">{plan.price}</span>
                  {plan.price !== "Sob consulta" && <span className="text-muted-foreground">/mês</span>}
                </div>
              </CardHeader>
              
              <CardContent className="flex-1">
                <ul className="space-y-3 mt-4">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-sm">
                      <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <span className="text-muted-foreground">{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
              
              <CardFooter>
                <Button 
                  className={`w-full rounded-xl ${plan.popular ? 'shadow-lg shadow-primary/20' : ''}`}
                  variant={plan.popular ? "default" : "outline"}
                  onClick={() => handleSubscribe(plan.name)}
                >
                  {user?.plan === plan.id ? "Plano Atual" : "Assinar Agora"}
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </SidebarLayout>
  );
}
