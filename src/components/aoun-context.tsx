import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useInfiniteQuery, useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useRouter, useHydrated } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { getBrowserAuth, hasBrowserAuthConfig } from "@/lib/browser-auth";
import { listTasks, saveTask, updateTask } from "@/lib/tasks.functions";
import { readBrowserProgress, advanceBrowserProgress } from "@/lib/browser-progress.functions";
import { readAccountProgress, advanceAccountProgress } from "@/lib/account-progress.functions";
import { initialTasks, type Lang, type Conversation, type Task } from "@/lib/demo";
const Context = createContext<ReturnType<typeof useAppState> | null>(null);
function useAppState() {
  const [lang, setLang] = useState<Lang>("en");
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authAvailable, setAuthAvailable] = useState(hasBrowserAuthConfig);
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
    const auth = getBrowserAuth();
    if (!auth) {
      setAuthAvailable(false);
      setAuthReady(true);
      return;
    }
    const {
      data: { subscription },
    } = auth.onAuthStateChange((event, session) => {
      const next = session?.user ?? null;
      if ((next?.id ?? null) !== currentUser.current) {
        currentUser.current = next?.id ?? null;
        void qc.cancelQueries();
        qc.removeQueries({ predicate: (query) => query.queryKey[0] !== "browser-progress" });
        saveMutation.reset();
        updateMutation.reset();
        accountMutation.reset();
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
    networkMode: "always",
    queryKey: ["tasks", user?.id],
    queryFn: ({ pageParam }) => fetchTasks({ data: { offset: pageParam } }),
    initialPageParam: 0,
    getNextPageParam: (last, pages) =>
      last.length > 0 ? pages.reduce((n, p) => n + p.length, 0) : undefined,
    enabled: authReady && !!user,
    retry: false,
  });
  const readProgress = useServerFn(readBrowserProgress);
  const advanceProgress = useServerFn(advanceBrowserProgress);
  const progressQuery = useQuery({
    networkMode: "always",
    queryKey: ["browser-progress"],
    queryFn: () => readProgress(),
    enabled: hydrated && authReady && !user,
    retry: false,
    staleTime: 60000,
  });
  const readAccount = useServerFn(readAccountProgress);
  const advanceAccount = useServerFn(advanceAccountProgress);
  const accountQuery = useQuery({
    queryKey: ["account-progress", user?.id],
    queryFn: () => readAccount(),
    enabled: hydrated && authReady && !!user,
    networkMode: "always",
    retry: false,
    staleTime: 0,
  });
  const activeProgressQuery = user ? accountQuery : progressQuery;
  const starterTasks = initialTasks.map((task) => ({
    ...task,
    done: activeProgressQuery.data?.find((p) => p.task_id === task.id)?.done ?? task.done,
    progressKnown: authReady && activeProgressQuery.data !== undefined,
  }));
  const tasks: Task[] = [...starterTasks, ...(user ? (taskQuery.data?.pages.flat() ?? []) : [])];
  const accountMutation = useMutation({
    mutationFn: advanceAccount,
    networkMode: "online",
    onSuccess: (result) => {
      if (currentUser.current !== result.ownerId) return;
      qc.setQueryData<{ task_id: number; done: number }[]>(
        ["account-progress", result.ownerId],
        (previous) => [
          ...(previous ?? []).filter((p) => p.task_id !== result.taskId),
          { task_id: result.taskId, done: result.done },
        ],
      );
      void qc.invalidateQueries({ queryKey: ["account-progress", result.ownerId] });
    },
    onError: () => {
      if (currentUser.current)
        void qc.invalidateQueries({ queryKey: ["account-progress", currentUser.current] });
    },
  });
  const browserMutation = useMutation({
    mutationFn: advanceProgress,
    networkMode: "online",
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
    networkMode: "online",
    onSuccess: (result) => {
      if (currentUser.current === result.ownerId)
        return qc.invalidateQueries({ queryKey: ["tasks", result.ownerId] });
      return undefined;
    },
  });
  const updateMutation = useMutation({
    mutationFn: updateFn,
    networkMode: "online",
    onSuccess: (result) => {
      if (currentUser.current === result.ownerId)
        return qc.invalidateQueries({ queryKey: ["tasks", result.ownerId] });
      return undefined;
    },
    onError: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });
  async function signOut() {
    await qc.cancelQueries();
    const auth = getBrowserAuth();
    if (!auth) throw new Error("Account sign-in is unavailable in this preview.");
    const { error } = await auth.signOut();
    if (error) throw new Error("Could not sign out. Please try again.");
    qc.removeQueries({ predicate: (query) => query.queryKey[0] !== "browser-progress" });
  }
  return {
    lang,
    setLang,
    user,
    authReady,
    authAvailable,
    currentUser,
    signOut,
    tasks,
    taskQuery,
    progressQuery: activeProgressQuery,
    browserMutation: user ? accountMutation : browserMutation,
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
