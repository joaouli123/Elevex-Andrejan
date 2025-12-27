import { useState, useRef, useEffect } from "react";
import SidebarLayout from "@/components/layout-sidebar";
import { useChatSession, useSendMessage } from "@/hooks/use-chat";
import { useUser } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Bot, User, AlertCircle, Loader2 } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery } from "@tanstack/react-query";

interface ChatHistorySession {
  id: number;
  title: string;
  createdAt: string;
}

export default function ChatPage() {
  const { data: user } = useUser();
  const [input, setInput] = useState("");
  
  // Use user-specific localStorage key for session isolation
  const getSessionStorageKey = () => user ? `elevex_chat_session_${user.id}` : null;
  
  const [sessionId, setSessionId] = useState<number | undefined>(undefined);
  
  // Load sessionId from user-specific localStorage when user changes
  useEffect(() => {
    if (user) {
      const key = `elevex_chat_session_${user.id}`;
      const saved = localStorage.getItem(key);
      if (saved) {
        setSessionId(parseInt(saved, 10));
      } else {
        setSessionId(undefined);
      }
    } else {
      setSessionId(undefined);
    }
  }, [user?.id]);
  
  // Fetch chat history to get the most recent session (filtered by backend for this user)
  const { data: chatHistory } = useQuery<ChatHistorySession[]>({
    queryKey: ["/api/chat/history"],
    enabled: !!user,
  });
  
  // On mount, if no saved sessionId, use the most recent session from history
  useEffect(() => {
    if (user && !sessionId && chatHistory && chatHistory.length > 0) {
      const mostRecent = chatHistory[0];
      setSessionId(mostRecent.id);
      localStorage.setItem(`elevex_chat_session_${user.id}`, mostRecent.id.toString());
    }
  }, [chatHistory, sessionId, user?.id]);
  
  const { data: sessionData, isLoading: isLoadingSession } = useChatSession(sessionId || null);
  const { mutate: sendMessage, isPending } = useSendMessage();
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Counter for generating unique local keys
  const [messageCounter, setMessageCounter] = useState(1);
  
  // Local state for optimistic updates and immediate feedback
  const [localMessages, setLocalMessages] = useState<Array<{ role: string, content: string, id?: number, localKey: string }>>([
    { role: "assistant", content: "Olá, tudo bem? Qual a marca do elevador, modelo e a falha, por favor?", id: 0, localKey: "welcome-0" }
  ]);

  // Reset messages when user changes (logout/login)
  useEffect(() => {
    setLocalMessages([
      { role: "assistant", content: "Olá, tudo bem? Qual a marca do elevador, modelo e a falha, por favor?", id: 0, localKey: "welcome-0" }
    ]);
    setMessageCounter(1);
  }, [user?.id]);

  useEffect(() => {
    if (sessionData?.messages && sessionData.messages.length > 0) {
      // Use messages from the server with unique keys
      setLocalMessages(sessionData.messages.map((msg: any, idx: number) => ({
        ...msg,
        localKey: `server-${msg.id || idx}`
      })));
      setMessageCounter(sessionData.messages.length + 1);
    }
  }, [sessionData]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [localMessages, isPending]);

  const handleSend = () => {
    if (!input.trim()) return;
    
    const userMsg = input.trim();
    setInput("");
    
    const userLocalKey = `user-${messageCounter}`;
    setMessageCounter(prev => prev + 1);
    
    // Optimistic add
    setLocalMessages(prev => [...prev, { role: "user", content: userMsg, localKey: userLocalKey }]);

    sendMessage(
      { message: userMsg, sessionId }, 
      {
        onSuccess: (data) => {
          setSessionId(data.sessionId);
          // Save sessionId to user-specific localStorage for persistence
          if (user) {
            localStorage.setItem(`elevex_chat_session_${user.id}`, data.sessionId.toString());
          }
          // Append AI response with unique key
          const aiLocalKey = `ai-${messageCounter}`;
          setMessageCounter(prev => prev + 1);
          setLocalMessages(prev => [...prev, { role: "assistant", content: data.message.content, id: data.message.id, localKey: aiLocalKey }]);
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
              {localMessages.map((msg) => (
                <motion.div
                  key={msg.localKey}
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
