import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Zap, Shield, ArrowRight } from "lucide-react";
import elevexLogo from "@assets/Elevex_1766766992600.png";
import { motion } from "framer-motion";

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background font-sans">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 max-w-7xl items-center justify-between mx-auto px-4 md:px-8">
          <div className="flex items-center gap-2">
            <img src={elevexLogo} alt="Elevex" className="h-8 w-auto object-contain" />
          </div>
          <div className="flex items-center gap-4">
            <Link href="/login">
              <Button variant="ghost" className="font-medium">Entrar</Button>
            </Link>
            <Link href="/register">
              <Button className="font-semibold shadow-lg shadow-primary/20">Criar Conta</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden py-24 lg:py-32">
          <div className="absolute inset-0 bg-grid-slate-100 [mask-image:linear-gradient(0deg,white,rgba(255,255,255,0.6))] -z-10" />
          <div className="container max-w-7xl mx-auto px-4 md:px-8 text-center">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mx-auto max-w-3xl"
            >
              <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl mb-6 bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">
                Inteligência técnica instantânea para elevadores
              </h1>
              <p className="text-lg text-muted-foreground mb-10 leading-relaxed">
                Diagnostique falhas, encontre soluções e acesse manuais técnicos em segundos com a nossa IA especializada. 
                Projetado para técnicos que não podem perder tempo.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link href="/register">
                  <Button size="lg" className="h-14 px-8 text-lg rounded-xl shadow-xl shadow-primary/25 hover:shadow-2xl hover:shadow-primary/30 transition-all hover:-translate-y-1">
                    Começar Agora
                    <ArrowRight className="ml-2 w-5 h-5" />
                  </Button>
                </Link>
                <Link href="/login">
                  <Button variant="outline" size="lg" className="h-14 px-8 text-lg rounded-xl border-2">
                    Já tenho conta
                  </Button>
                </Link>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Features Grid */}
        <section className="py-24 bg-secondary/30">
          <div className="container max-w-7xl mx-auto px-4 md:px-8">
            <div className="grid md:grid-cols-3 gap-8">
              {[
                {
                  icon: Zap,
                  title: "Diagnóstico Rápido",
                  desc: "Identifique códigos de erro de diversas marcas em segundos."
                },
                {
                  icon: Shield,
                  title: "Conhecimento Técnico",
                  desc: "Base de dados verificada por especialistas da indústria."
                },
                {
                  icon: CheckCircle2,
                  title: "Sempre Disponível",
                  desc: "Acesso 24/7 via mobile ou desktop, onde você estiver."
                }
              ].map((feature, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.1 }}
                  className="bg-card p-8 rounded-2xl border border-border/50 shadow-sm hover:shadow-md transition-all"
                >
                  <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mb-6 text-primary">
                    <feature.icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                  <p className="text-muted-foreground leading-relaxed">{feature.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="py-8 border-t border-border/50 text-center text-sm text-muted-foreground">
        <div className="container">
          <p>&copy; {new Date().getFullYear()} Elevex. Todos os direitos reservados.</p>
        </div>
      </footer>
    </div>
  );
}
