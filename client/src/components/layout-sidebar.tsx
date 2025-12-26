import { Link, useLocation } from "wouter";
import { useUser, useLogout } from "@/hooks/use-auth";
import { MessageSquare, Settings, CreditCard, LogOut, LayoutDashboard, Menu, X, FileText, Lightbulb } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import elevexLogo from "@assets/Elevex_1766766992600.png";

export default function SidebarLayout({ children }: { children: React.ReactNode }) {
  const { data: user } = useUser();
  const { mutate: logout } = useLogout();
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const NavItem = ({ href, icon: Icon, label, onClick }: any) => {
    const isActive = location === href;
    return (
      <Link href={href}>
        <div
          onClick={onClick}
          className={`
            flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 cursor-pointer mb-1
            ${isActive 
              ? "bg-primary text-primary-foreground font-medium shadow-md shadow-primary/20" 
              : "text-muted-foreground hover:bg-secondary hover:text-foreground"
            }
          `}
        >
          <Icon className="w-5 h-5" />
          <span>{label}</span>
        </div>
      </Link>
    );
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-card border-r border-border">
      <div className="p-6 flex justify-center border-b border-border/50">
        <Link href="/">
          <img src={elevexLogo} alt="Elevex" className="h-10 cursor-pointer object-contain" />
        </Link>
      </div>

      <nav className="flex-1 p-4 overflow-y-auto">
        <NavItem href="/chat" icon={MessageSquare} label="Diagnóstico AI" onClick={() => setMobileOpen(false)} />
        <NavItem href="/plans" icon={CreditCard} label="Assinatura" onClick={() => setMobileOpen(false)} />
        <NavItem href="/suggestions" icon={Lightbulb} label="Sugestões" onClick={() => setMobileOpen(false)} />
        {user?.role === 'admin' && (
          <>
            <div className="my-3 border-t border-border/50" />
            <p className="px-4 mb-2 text-xs font-semibold text-muted-foreground uppercase">Administração</p>
            <NavItem href="/admin" icon={LayoutDashboard} label="Dashboard" onClick={() => setMobileOpen(false)} />
            <NavItem href="/admin/pdfs" icon={FileText} label="Manuais PDF" onClick={() => setMobileOpen(false)} />
          </>
        )}
      </nav>

      <div className="p-4 border-t border-border/50">
        <div className="mb-4 px-4 py-3 bg-secondary/50 rounded-xl">
          <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Logado como</p>
          <p className="font-medium truncate">{user?.fullName}</p>
          <p className="text-xs text-muted-foreground capitalize">{user?.plan} Plan</p>
        </div>
        <Button 
          variant="ghost" 
          className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10"
          onClick={() => logout()}
        >
          <LogOut className="w-4 h-4 mr-2" />
          Sair
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-secondary/30 overflow-hidden">
      {/* Desktop Sidebar */}
      <div className="hidden md:block w-64 h-full shrink-0">
        <SidebarContent />
      </div>

      {/* Mobile Sidebar */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 flex items-center justify-between p-4 bg-background border-b border-border">
        <Link href="/">
          <img src={elevexLogo} alt="Elevex" className="h-8" />
        </Link>
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <Menu className="w-6 h-6" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-64 border-r-0">
            <SidebarContent />
          </SheetContent>
        </Sheet>
      </div>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden relative pt-16 md:pt-0">
        {children}
      </main>
    </div>
  );
}
