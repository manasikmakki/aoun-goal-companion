import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { initialTasks, type Task, type Lang, type Conversation } from "@/lib/demo";
const Context = createContext<ReturnType<typeof useAppState> | null>(null);
function useAppState() {
  const [lang, setLang] = useState<Lang>("en");
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeChat, setActiveChat] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const [compact, setCompact] = useState(false);
  const t = (en: string, ar: string) => (lang === "en" ? en : ar);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);
  return {
    lang,
    setLang,
    tasks,
    setTasks,
    conversations,
    setConversations,
    activeChat,
    setActiveChat,
    draft,
    setDraft,
    compact,
    setCompact,
    t,
  };
}
export function AounProvider({ children }: { children: ReactNode }) {
  const state = useAppState();
  return <Context.Provider value={state}>{children}</Context.Provider>;
}
export function useAoun() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("AOUN provider is required");
  return ctx;
}
