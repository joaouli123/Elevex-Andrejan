import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { 
  ArrowRight, 
  Zap, 
  Shield, 
  Users, 
  Building2, 
  Wrench, 
  GraduationCap,
  CheckCircle2,
  Clock,
  TrendingUp,
  Award,
  Target,
  Rocket
} from "lucide-react";
import elevexLogo from "@assets/Elevex_1766766992600.png";
import { motion } from "framer-motion";

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background font-sans">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 max-w-7xl items-center justify-between mx-auto px-4 md:px-8">
          <div className="flex items-center gap-2">
            <img src={elevexLogo} alt="Elevex" className="h-8 w-auto object-contain" data-testid="img-logo" />
          </div>
          <nav className="hidden md:flex items-center gap-6">
            <a href="#o-que-e" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors" data-testid="link-what-is">O que é</a>
            <a href="#para-quem" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors" data-testid="link-for-who">Para quem</a>
            <a href="#planos" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors" data-testid="link-plans">Planos</a>
            <a href="#faq" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors" data-testid="link-faq">FAQ</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost" className="font-medium" data-testid="button-login">Entrar</Button>
            </Link>
            <Link href="/register">
              <Button className="font-semibold shadow-lg shadow-primary/20" data-testid="button-register">Criar Conta</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden py-20 lg:py-28">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 -z-10" />
          <div className="container max-w-7xl mx-auto px-4 md:px-8 text-center">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mx-auto max-w-4xl"
            >
              <Badge variant="secondary" className="mb-6 px-4 py-1.5">
                <Zap className="w-3.5 h-3.5 mr-1.5" />
                Inteligência Técnica Instantânea
              </Badge>
              <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl mb-6 text-foreground">
                A Inteligência que Faltava na{" "}
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-primary to-primary/70">
                  Casa de Máquinas
                </span>
              </h1>
              <p className="text-lg sm:text-xl text-muted-foreground mb-10 leading-relaxed max-w-3xl mx-auto">
                Resolva falhas de elevadores de qualquer marca ou modelo em minutos. 
                De defeitos simples a problemas complexos: a Elevex é a parceira técnica que cabe no seu bolso.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link href="/register">
                  <Button size="lg" className="h-14 px-8 text-lg rounded-xl shadow-xl shadow-primary/25 transition-all" data-testid="button-hero-register">
                    Começar Agora
                    <ArrowRight className="ml-2 w-5 h-5" />
                  </Button>
                </Link>
                <a href="#planos">
                  <Button variant="outline" size="lg" className="h-14 px-8 text-lg rounded-xl border-2" data-testid="button-hero-plans">
                    Ver Planos
                  </Button>
                </a>
              </div>
            </motion.div>
          </div>
        </section>

        {/* What is Elevex Section */}
        <section id="o-que-e" className="py-20 bg-secondary/30">
          <div className="container max-w-7xl mx-auto px-4 md:px-8">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-12"
            >
              <h2 className="text-3xl sm:text-4xl font-bold mb-4">
                Transforme Defeitos Complexos em{" "}
                <span className="text-primary">Soluções Simples</span>
              </h2>
              <p className="text-lg text-muted-foreground max-w-3xl mx-auto leading-relaxed">
                A Elevex não é apenas um app; é a ferramenta definitiva para o setor de transporte vertical. 
                Reunimos em um só lugar um banco de dados construído sobre mais de 20 anos de experiência de campo.
              </p>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="bg-card border border-border/50 rounded-2xl p-8 md:p-12 max-w-4xl mx-auto"
            >
              <div className="flex items-start gap-4 mb-6">
                <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center shrink-0">
                  <Target className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold mb-2">Tecnologia que Cruza Dados</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    Nossa tecnologia cruza dados de diferentes marcas, modelos e nacionalidades de elevadores 
                    para entregar o suporte que você precisa, na hora que você precisa. Seja para identificar 
                    um código de falha obscuro ou guiar um reparo de alta complexidade, a Elevex está com você.
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Why Choose Elevex Section */}
        <section className="py-20">
          <div className="container max-w-7xl mx-auto px-4 md:px-8">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-12"
            >
              <h2 className="text-3xl sm:text-4xl font-bold mb-4">Por Que Escolher a Elevex?</h2>
              <p className="text-lg text-muted-foreground max-w-3xl mx-auto italic">
                "A Elevex nasceu da união entre técnicos, engenheiros e donos de conservadoras 
                que sentiam na pele a escassez de mão de obra qualificada."
              </p>
            </motion.div>

            <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                className="bg-card border border-border/50 rounded-2xl p-8"
              >
                <div className="w-12 h-12 bg-destructive/10 rounded-xl flex items-center justify-center mb-6">
                  <Shield className="w-6 h-6 text-destructive" />
                </div>
                <h3 className="text-xl font-bold mb-3">O Problema</h3>
                <p className="text-muted-foreground leading-relaxed">
                  O mercado de elevadores evolui rápido. Novas placas, novos inversores e novas nomenclaturas 
                  surgem todos os dias. Isso gera dependência de terceirizados caros e aumenta o tempo de elevador parado.
                </p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                className="bg-card border border-border/50 rounded-2xl p-8"
              >
                <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mb-6">
                  <Rocket className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-xl font-bold mb-3">A Solução</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Criamos uma central de inteligência técnica na palma da sua mão. Democratizamos o conhecimento 
                  técnico para que sua empresa tenha autonomia e seus técnicos tenham segurança.
                </p>
              </motion.div>
            </div>
          </div>
        </section>

        {/* For Who Section */}
        <section id="para-quem" className="py-20 bg-secondary/30">
          <div className="container max-w-7xl mx-auto px-4 md:px-8">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-12"
            >
              <h2 className="text-3xl sm:text-4xl font-bold mb-4">Para Quem é a Elevex?</h2>
              <p className="text-lg text-muted-foreground">
                Soluções personalizadas para cada perfil do setor
              </p>
            </motion.div>

            <div className="grid lg:grid-cols-3 gap-8">
              {/* Business Owners */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0 }}
              >
                <Card className="h-full border-border/50">
                  <CardHeader className="pb-4">
                    <div className="w-14 h-14 bg-primary/10 rounded-xl flex items-center justify-center mb-4">
                      <Building2 className="w-7 h-7 text-primary" />
                    </div>
                    <CardTitle className="text-xl">Para Donos de Empresas e Conservadoras</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium">Redução de Custos</p>
                        <p className="text-sm text-muted-foreground">Corte drasticamente os gastos com terceirização de mão de obra especializada.</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium">Eficiência Operacional</p>
                        <p className="text-sm text-muted-foreground">Diminua o tempo de atendimento dos chamados e aumente a satisfação do cliente.</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium">Autonomia</p>
                        <p className="text-sm text-muted-foreground">Capacite sua equipe interna para resolver problemas que antes exigiam ajuda externa.</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Experienced Technicians */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
              >
                <Card className="h-full border-border/50">
                  <CardHeader className="pb-4">
                    <div className="w-14 h-14 bg-accent/10 rounded-xl flex items-center justify-center mb-4">
                      <Wrench className="w-7 h-7 text-accent-foreground" />
                    </div>
                    <CardTitle className="text-xl">Para Técnicos Experientes</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-start gap-3">
                      <TrendingUp className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium">Atualização Constante</p>
                        <p className="text-sm text-muted-foreground">O mercado muda rápido. Tenha suporte para marcas novas e modelos importados.</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Clock className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium">Agilidade</p>
                        <p className="text-sm text-muted-foreground">Diagnostique falhas raras sem perder horas estudando manuais complexos.</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Award className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium">Especialize-se</p>
                        <p className="text-sm text-muted-foreground">Torne-se a referência técnica da sua região com o suporte da nossa base de dados.</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Beginner Technicians */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.2 }}
              >
                <Card className="h-full border-border/50">
                  <CardHeader className="pb-4">
                    <div className="w-14 h-14 bg-secondary rounded-xl flex items-center justify-center mb-4">
                      <GraduationCap className="w-7 h-7 text-foreground" />
                    </div>
                    <CardTitle className="text-xl">Para Técnicos Iniciantes</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-start gap-3">
                      <Rocket className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium">Acelerador de Carreira</p>
                        <p className="text-sm text-muted-foreground">Aprenda na prática. A Elevex funciona como um mentor digital.</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Shield className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium">Segurança</p>
                        <p className="text-sm text-muted-foreground">Tenha confiança para atender chamados com suporte robusto no bolso.</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <TrendingUp className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium">Reconhecimento</p>
                        <p className="text-sm text-muted-foreground">Aumente sua taxa de sucesso nos reparos e conquiste melhores salários.</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section id="planos" className="py-20">
          <div className="container max-w-7xl mx-auto px-4 md:px-8">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-12"
            >
              <h2 className="text-3xl sm:text-4xl font-bold mb-4">Planos e Preços</h2>
              <p className="text-lg text-muted-foreground">
                Escolha o plano ideal para suas necessidades
              </p>
            </motion.div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
              {/* Free Plan */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0 }}
              >
                <Card className="h-full border-border/50 flex flex-col">
                  <CardHeader className="text-center pb-2">
                    <CardTitle className="text-lg">Free</CardTitle>
                    <div className="mt-4">
                      <span className="text-4xl font-bold">R$ 0</span>
                      <span className="text-muted-foreground">/mês</span>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1 flex flex-col">
                    <ul className="space-y-3 flex-1 mb-6">
                      <li className="flex items-center gap-2 text-sm">
                        <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                        <span>1 consulta a cada 24h</span>
                      </li>
                      <li className="flex items-center gap-2 text-sm">
                        <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                        <span>1 dispositivo</span>
                      </li>
                    </ul>
                    <Link href="/register" className="w-full">
                      <Button variant="outline" className="w-full" data-testid="button-plan-free">
                        Começar Grátis
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Starter Plan */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
              >
                <Card className="h-full border-border/50 flex flex-col">
                  <CardHeader className="text-center pb-2">
                    <CardTitle className="text-lg">Iniciante</CardTitle>
                    <div className="mt-4">
                      <span className="text-4xl font-bold">R$ 9,99</span>
                      <span className="text-muted-foreground">/mês</span>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1 flex flex-col">
                    <ul className="space-y-3 flex-1 mb-6">
                      <li className="flex items-center gap-2 text-sm">
                        <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                        <span>5 consultas a cada 24h</span>
                      </li>
                      <li className="flex items-center gap-2 text-sm">
                        <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                        <span>1 dispositivo</span>
                      </li>
                    </ul>
                    <Link href="/register" className="w-full">
                      <Button variant="outline" className="w-full" data-testid="button-plan-starter">
                        Assinar Iniciante
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Pro Plan */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.2 }}
              >
                <Card className="h-full border-primary flex flex-col relative">
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="bg-primary text-primary-foreground">Mais Popular</Badge>
                  </div>
                  <CardHeader className="text-center pb-2 pt-6">
                    <CardTitle className="text-lg">Profissional</CardTitle>
                    <div className="mt-4">
                      <span className="text-4xl font-bold">R$ 19,99</span>
                      <span className="text-muted-foreground">/mês</span>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1 flex flex-col">
                    <ul className="space-y-3 flex-1 mb-6">
                      <li className="flex items-center gap-2 text-sm">
                        <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                        <span>Consultas ilimitadas</span>
                      </li>
                      <li className="flex items-center gap-2 text-sm">
                        <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                        <span>1 dispositivo</span>
                      </li>
                    </ul>
                    <Link href="/register" className="w-full">
                      <Button className="w-full" data-testid="button-plan-pro">
                        Assinar Profissional
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Enterprise Plan */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.3 }}
              >
                <Card className="h-full border-border/50 flex flex-col">
                  <CardHeader className="text-center pb-2">
                    <CardTitle className="text-lg">Empresa</CardTitle>
                    <div className="mt-4">
                      <span className="text-4xl font-bold">R$ 99,99</span>
                      <span className="text-muted-foreground">/mês</span>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1 flex flex-col">
                    <ul className="space-y-3 flex-1 mb-6">
                      <li className="flex items-center gap-2 text-sm">
                        <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                        <span>Consultas ilimitadas</span>
                      </li>
                      <li className="flex items-center gap-2 text-sm">
                        <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                        <span>Até 5 dispositivos</span>
                      </li>
                      <li className="flex items-center gap-2 text-sm">
                        <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                        <span>Logins simultâneos</span>
                      </li>
                    </ul>
                    <Link href="/register" className="w-full">
                      <Button variant="outline" className="w-full" data-testid="button-plan-enterprise">
                        Assinar Empresa
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="py-20 bg-secondary/30">
          <div className="container max-w-4xl mx-auto px-4 md:px-8">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-12"
            >
              <h2 className="text-3xl sm:text-4xl font-bold mb-4">Perguntas Frequentes</h2>
              <p className="text-lg text-muted-foreground">
                Tire suas dúvidas sobre a Elevex
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <Accordion type="single" collapsible className="space-y-3">
                <AccordionItem value="item-1" className="bg-card border border-border/50 rounded-lg px-6" data-testid="faq-item-1">
                  <AccordionTrigger className="text-left font-medium py-4">
                    Quais marcas de elevadores o Elevex atende?
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground pb-4">
                    O nosso banco de dados é constantemente atualizado e abrange as principais marcas do mercado 
                    nacional e internacional, incluindo modelos antigos e as novas tecnologias de comando. 
                    O objetivo é cobrir a maior variedade possível de fabricantes para garantir que não fique na mão.
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-2" className="bg-card border border-border/50 rounded-lg px-6" data-testid="faq-item-2">
                  <AccordionTrigger className="text-left font-medium py-4">
                    Preciso de internet para usar o app?
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground pb-4">
                    Sim. Para garantir que tenha acesso às informações mais atualizadas e à nossa inteligência 
                    de diagnóstico em tempo real, é necessária uma conexão com a internet (Wi-Fi ou dados móveis).
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-3" className="bg-card border border-border/50 rounded-lg px-6" data-testid="faq-item-3">
                  <AccordionTrigger className="text-left font-medium py-4">
                    Como funciona o plano "Empresa" com 5 logins?
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground pb-4">
                    Ao assinar o plano Empresa, tem direito a usar a conta em até 5 dispositivos diferentes 
                    simultaneamente. Isso é ideal para equipar a sua equipe de plantão ou os seus técnicos 
                    principais, permitindo que todos tenham acesso ilimitado às consultas ao mesmo tempo.
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-4" className="bg-card border border-border/50 rounded-lg px-6" data-testid="faq-item-4">
                  <AccordionTrigger className="text-left font-medium py-4">
                    O Elevex substitui um curso técnico?
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground pb-4">
                    Não. O Elevex é uma ferramenta de apoio e suporte. Ele serve para agilizar o diagnóstico 
                    e oferecer soluções rápidas no dia a dia. Ele ajuda o técnico iniciante a aprender e o 
                    experiente a resolver problemas complexos mais rápido, mas a formação base de segurança 
                    e técnica continua a ser fundamental.
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-5" className="bg-card border border-border/50 rounded-lg px-6" data-testid="faq-item-5">
                  <AccordionTrigger className="text-left font-medium py-4">
                    Posso cancelar a minha assinatura quando quiser?
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground pb-4">
                    Sim, sem fidelização. Pode cancelar a sua assinatura a qualquer momento através das 
                    configurações da sua conta, e o acesso permanecerá ativo até o fim do ciclo já pago.
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-6" className="bg-card border border-border/50 rounded-lg px-6" data-testid="faq-item-6">
                  <AccordionTrigger className="text-left font-medium py-4">
                    O que acontece se eu não encontrar o defeito que procuro?
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground pb-4">
                    A nossa base de dados conta com mais de 20 anos de experiência, mas sabemos que novos 
                    defeitos surgem. O app é evolutivo: as interações e novos casos ajudam a nossa equipe 
                    de engenheiros e técnicos parceiros a melhorar constantemente as respostas para todos os usuários.
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-7" className="bg-card border border-border/50 rounded-lg px-6" data-testid="faq-item-7">
                  <AccordionTrigger className="text-left font-medium py-4">
                    Como é feito o pagamento?
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground pb-4">
                    O pagamento é processado de forma segura através do nosso gateway de pagamento, 
                    aceitando cartões de crédito, PIX e outras formas digitais de pagamento.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </motion.div>
          </div>
        </section>

        {/* Final CTA Section */}
        <section className="py-20">
          <div className="container max-w-4xl mx-auto px-4 md:px-8 text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="text-3xl sm:text-4xl font-bold mb-4">
                Não Deixe o Elevador Parado
              </h2>
              <p className="text-xl text-muted-foreground mb-8">
                A solução está no seu bolso. Junte-se à evolução do setor de elevadores.
              </p>
              <Link href="/register">
                <Button size="lg" className="h-14 px-10 text-lg rounded-xl shadow-xl shadow-primary/25" data-testid="button-final-cta">
                  Quero Assinar a Elevex Agora
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </Link>
            </motion.div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="py-10 border-t border-border/50 bg-secondary/20">
        <div className="container max-w-7xl mx-auto px-4 md:px-8">
          <div className="flex flex-col items-center gap-6">
            <div className="flex items-center gap-2">
              <img src={elevexLogo} alt="Elevex" className="h-8 w-auto object-contain" />
              <span className="text-sm text-muted-foreground">
                Inteligência técnica instantânea
              </span>
            </div>
            <Link href="/register">
              <Button size="lg" className="rounded-xl shadow-lg shadow-primary/20" data-testid="button-footer-cta">
                Quero Assinar a Elevex Agora
                <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </Link>
            <p className="text-sm text-muted-foreground">
              &copy; {new Date().getFullYear()} Elevex. Todos os direitos reservados.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
