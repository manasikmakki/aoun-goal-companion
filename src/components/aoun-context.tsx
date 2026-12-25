import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useInfiniteQuery, useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useRouter, useHydrated } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { listTasks, saveTask, updateTask } from "@/lib/tasks.functions";
import { readBrowserProgress, advanceBrowserProgress } from "@/lib/browser-progress.functions";
import { initialTasks, type Lang, type Conversation, type Task } from "@/lib/demo";
const Context = createContext<ReturnType<typeof useAppState> | null>(null);
function useAppState() {
  const [lang, setLang] = useState<Lang>("en");
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeChat, setActiveChat] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const [compact, setCompact] = useState(false);
  const [aiVerified, setAiVerified] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState("");
  const currentUser = useRef<string | null>(null);
  const t = (en: string, ar: string) => (lang === "en" ? en : ar);
  const qc = useQueryClient();
  const router = useRouter();
  const hydrated = useHydrated();
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const next = session?.user ?? null;
      if ((next?.id ?? null) !== currentUser.current) {
        currentUser.current = next?.id ?? null;
        void qc.cancelQueries();
        qc.clear();
        setConversations([]);
        setActiveChat(null);
        setDraft("");
        setAiError("");
        setAiVerified(false);
      }
      setUser(next);
      setAuthReady(true);
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED")
        void router.invalidate();
    });
    return () => subscription.unsubscribe();
  }, [qc, router]);
  const fetchTasks = useServerFn(listTasks);
  const saveFn = useServerFn(saveTask);
  const updateFn = useServerFn(updateTask);
  const taskQuery = useInfiniteQuery({
    queryKey: ["tasks", user?.id],
    queryFn: ({ pageParam }) => fetchTasks({ data: { offset: pageParam } }),
    initialPageParam: 0,
    getNextPageParam: (last, pages) =>
      last.length === 50 ? pages.reduce((n, p) => n + p.length, 0) : undefined,
    enabled: authReady && !!user,
    retry: false,
  });
  const readProgress = useServerFn(readBrowserProgress);
  const advanceProgress = useServerFn(advanceBrowserProgress);
  const progressQuery = useQuery({
    networkMode: "always",
    queryKey: ["browser-progress"],
    queryFn: () => readProgress(),
    enabled: hydrated,
    retry: false,
    staleTime: 60000,
  });
  const starterTasks = initialTasks.map((task) => ({
    ...task,
    done: progressQuery.data?.find((p) => p.task_id === task.id)?.done ?? task.done,
  }));
  const tasks: Task[] = [...starterTasks, ...(user ? (taskQuery.data?.pages.flat() ?? []) : [])];
  const browserMutation = useMutation({
    mutationFn: advanceProgress,
    networkMode: "always",
    onSuccess: (result) => {
      qc.setQueryData<{ task_id: number; done: number }[]>(["browser-progress"], (previous) => [
        ...(previous ?? []).filter((p) => p.task_id !== result.taskId),
        { task_id: result.taskId, done: result.done },
      ]);
    },
    onError: () => qc.invalidateQueries({ queryKey: ["browser-progress"] }),
  });
  const saveMutation = useMutation({
    mutationFn: saveFn,
    networkMode: "always",
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });
  const updateMutation = useMutation({
    mutationFn: updateFn,
    networkMode: "always",
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
    onError: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
  }
  return {
    lang,
    setLang,
    user,
    authReady,
    currentUser,
    signOut,
    tasks,
    taskQuery,
    progressQuery,
    browserMutation,
    saveMutation,
    updateMutation,
    conversations,
    setConversations,
    activeChat,
    setActiveChat,
    draft,
    setDraft,
    compact,
    setCompact,
    t,
    aiVerified,
    setAiVerified,
    aiBusy,
    setAiBusy,
    aiError,
    setAiError,
  };
}
export function AounProvider({ children }: { children: ReactNode }) {
  const value = useAppState();
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useAoun() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("AOUN provider is required");
  return ctx;
}
