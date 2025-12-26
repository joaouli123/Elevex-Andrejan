import { useState, useRef, useEffect } from "react";
import SidebarLayout from "@/components/layout-sidebar";
import { useChatSession, useSendMessage } from "@/hooks/use-chat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Bot, User, AlertCircle, Loader2 } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

export default function ChatPage() {
  const [input, setInput] = useState("");
  // In a real app, sessionId would come from URL params or selected history
  const [sessionId, setSessionId] = useState<number | undefined>(undefined); 
  
  const { data: sessionData, isLoading: isLoadingSession } = useChatSession(sessionId || null);
  const { mutate: sendMessage, isPending } = useSendMessage();
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Local state for optimistic updates and immediate feedback
  const [localMessages, setLocalMessages] = useState<Array<{ role: string, content: string, id?: number }>>([
    { role: "assistant", content: "Olá, tudo bem? Qual a marca do elevador, modelo e a falha, por favor?", id: 0 }
  ]);

  useEffect(() => {
    if (sessionData?.messages) {
      // Merge initial greeting if needed, or just use server messages
      setLocalMessages(sessionData.messages);
    }
  }, [sessionData]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [localMessages, isPending]);

  const handleSend = () => {
    if (!input.trim()) return;
    
    const userMsg = input.trim();
    setInput("");
    
    // Optimistic add
    setLocalMessages(prev => [...prev, { role: "user", content: userMsg }]);

    sendMessage(
      { message: userMsg, sessionId }, 
      {
        onSuccess: (data) => {
          setSessionId(data.sessionId);
          // Append AI response
          setLocalMessages(prev => [...prev, { role: "assistant", content: data.message.content, id: data.message.id }]);
        },
        onError: () => {
          // Could revert optimistic update here
        }
      }
    );
  };

  return (
    <SidebarLayout>
      <div className="flex flex-col h-[calc(100vh-64px)] md:h-screen bg-background">
        {/* Chat Header */}
        <header className="h-16 border-b border-border/50 flex items-center px-6 bg-card/50 backdrop-blur-sm">
          <h1 className="text-lg font-semibold flex items-center gap-2">
            <Bot className="w-5 h-5 text-primary" />
            Assistente Elevex
          </h1>
        </header>

        {/* Messages Area */}
        <ScrollArea className="flex-1 p-4 md:p-6">
          <div className="max-w-3xl mx-auto space-y-6 pb-4">
            <AnimatePresence initial={false}>
              {localMessages.map((msg, idx) => (
                <motion.div
                  key={msg.id || idx}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    "flex gap-4 w-full",
                    msg.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  {msg.role === "assistant" && (
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <Bot className="w-5 h-5 text-primary" />
                    </div>
                  )}
                  
                  <div className={cn(
                    "rounded-2xl px-5 py-3.5 max-w-[85%] md:max-w-[70%] text-sm md:text-base shadow-sm leading-relaxed whitespace-pre-wrap",
                    msg.role === "user" 
                      ? "bg-primary text-primary-foreground rounded-tr-sm" 
                      : "bg-card border border-border/50 text-foreground rounded-tl-sm"
                  )}>
                    {msg.content}
                  </div>

                  {msg.role === "user" && (
                    <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center shrink-0">
                      <User className="w-5 h-5 text-muted-foreground" />
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>

            {isPending && (
              <motion.div 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }}
                className="flex gap-4 justify-start"
              >
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <Bot className="w-5 h-5 text-primary" />
                </div>
                <div className="bg-card border border-border/50 rounded-2xl rounded-tl-sm px-5 py-4 flex items-center gap-2 shadow-sm">
                  <div className="w-2 h-2 bg-primary/40 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-2 h-2 bg-primary/40 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-2 h-2 bg-primary/40 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </motion.div>
            )}
            
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Input Area */}
        <div className="p-4 border-t border-border/50 bg-background/80 backdrop-blur-md">
          <div className="max-w-3xl mx-auto relative flex items-end gap-2">
            <div className="relative flex-1">
              <Input
                className="pr-12 py-6 rounded-2xl border-border shadow-sm focus-visible:ring-offset-0 bg-secondary/30"
                placeholder="Descreva o problema..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
                disabled={isPending}
              />
            </div>
            <Button 
              size="icon" 
              className="h-12 w-12 rounded-xl shrink-0 shadow-lg shadow-primary/20" 
              onClick={handleSend}
              disabled={isPending || !input.trim()}
            >
              {isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
            </Button>
          </div>
          <p className="text-center text-xs text-muted-foreground mt-3">
            A IA pode cometer erros. Verifique informações importantes.
          </p>
        </div>
      </div>
    </SidebarLayout>
  );
}
