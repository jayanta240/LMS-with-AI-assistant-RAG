"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Bot, Send, Sparkles, UserRound, Loader2, ShieldCheck } from "lucide-react";

type Message = { role: "user" | "assistant"; content: string };

const STARTERS = [
  "How do I create a new employee?",
  "Show me the employee count by department.",
  "How can I manage certificate expiry and renewals?",
  "How do I upload employees in bulk?",
];

export default function AdminCopilotPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (localStorage.getItem("role") !== "company_admin") router.replace("/dashboard");
    else setAuthorized(true);
    setChecking(false);
  }, [router]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  async function sendMessage(value: string) {
    const question = value.trim();
    if (!question || sending) return;
    setInput("");
    const conversation = [...messages, { role: "user" as const, content: question }].slice(-12);
    setMessages(conversation);
    setSending(true);
    try {
      const token = localStorage.getItem("token");
      const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "";
      const response = await fetch(`${base}/api/admin-copilot/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ message: question, history: conversation }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.detail || "Unable to get a response.");
      setMessages((current) => [...current, { role: "assistant", content: data.answer }]);
    } catch (error: any) {
      setMessages((current) => [...current, { role: "assistant", content: error?.message || "Admin Copilot could not respond. Please try again." }]);
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  if (checking || !authorized) {
    return <DashboardLayout><div className="flex min-h-[50vh] items-center justify-center text-sm text-slate-500">Opening Admin Copilot…</div></DashboardLayout>;
  }

  return (
    <DashboardLayout>
      <div className="mx-auto flex min-h-[calc(100dvh-150px)] max-w-5xl flex-col">
        <div className="mb-6 flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-sm"><Bot size={25} /></div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-600">Company workspace</p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Admin Copilot</h1>
              <p className="mt-1 text-sm text-slate-500">Employee insights and step-by-step guidance for managing your LMS.</p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-start rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 sm:self-center"><ShieldCheck size={14} /> Company data protected</div>
        </div>

        <div className="flex-1 space-y-5 pb-5">
          {messages.length === 0 ? (
            <div className="flex min-h-[420px] flex-col items-center justify-center px-3 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-50 text-amber-600"><Sparkles size={30} /></div>
              <h2 className="text-xl font-semibold text-slate-900">How can I help you today?</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">Ask about employees, departments, courses and certificates—or get step-by-step guidance on using the LMS.</p>
              <div className="mt-7 grid w-full max-w-3xl gap-3 sm:grid-cols-2">
                {STARTERS.map((item) => <button key={item} type="button" onClick={() => void sendMessage(item)} className="rounded-2xl border border-slate-200 bg-white p-4 text-left text-sm font-medium text-slate-700 shadow-sm transition hover:border-amber-300 hover:bg-amber-50/40">{item}</button>)}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {messages.map((message, index) => (
                <div key={index} className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                  {message.role === "assistant" && <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white"><Bot size={17} /></div>}
                  <div className={`max-w-[92%] rounded-2xl px-4 py-3.5 text-sm leading-7 sm:max-w-[84%] ${message.role === "user" ? "bg-slate-900 text-white shadow-sm" : "border border-slate-200/90 bg-white text-slate-700 shadow-[0_4px_18px_rgba(15,23,42,0.05)] sm:px-5 sm:py-4"}`}>
                    {message.role === "assistant" ? (
                      <div className="prose prose-sm max-w-none prose-headings:mb-2 prose-headings:mt-5 prose-headings:font-semibold prose-headings:tracking-tight prose-headings:text-slate-900 prose-h1:text-lg prose-h2:text-base prose-h3:text-sm prose-p:my-2.5 prose-p:leading-7 prose-p:text-slate-700 prose-ol:my-3 prose-ol:space-y-2 prose-ol:pl-5 prose-ul:my-3 prose-ul:space-y-1.5 prose-ul:pl-5 prose-li:my-0 prose-li:leading-7 prose-li:text-slate-700 prose-strong:font-semibold prose-strong:text-slate-900 prose-a:font-medium prose-a:text-blue-700 prose-a:underline prose-a:underline-offset-2 prose-blockquote:my-3 prose-blockquote:rounded-r-lg prose-blockquote:border-l-2 prose-blockquote:border-amber-400 prose-blockquote:bg-amber-50/70 prose-blockquote:px-4 prose-blockquote:py-2 prose-blockquote:text-slate-700 prose-hr:my-4 prose-table:my-3 prose-th:bg-slate-50 prose-th:px-3 prose-th:py-2 prose-td:px-3 prose-td:py-2">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
                      </div>
                    ) : <p className="whitespace-pre-wrap leading-6">{message.content}</p>}
                  </div>
                  {message.role === "user" && <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800"><UserRound size={17} /></div>}
                </div>
              ))}
              {sending && <div className="flex items-center gap-3 text-sm text-slate-500"><div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-900 text-white"><Bot size={17} /></div><Loader2 size={16} className="animate-spin" /> Admin Copilot is thinking…</div>}
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="sticky bottom-0 bg-transparent pb-2 pt-3">
          <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-white p-2 shadow-lg shadow-slate-200/60">
            <textarea value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendMessage(input); } }} rows={2} placeholder="Ask about employees or how to use the LMS…" className="max-h-36 min-h-[56px] w-full resize-y border-0 bg-transparent px-3 py-2 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:ring-0" />
            <div className="flex items-center justify-between px-2 pb-1">
              <p className="text-[11px] text-slate-400">Enter to send · Shift + Enter for a new line</p>
              <button type="submit" disabled={!input.trim() || sending} className="inline-flex h-10 items-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"><Send size={15} /> Send</button>
            </div>
          </form>
          <p className="mt-2 text-center text-[11px] text-slate-400">Admin Copilot provides guidance and company-scoped information. It does not make changes on your behalf.</p>
        </div>
      </div>
    </DashboardLayout>
  );
}
