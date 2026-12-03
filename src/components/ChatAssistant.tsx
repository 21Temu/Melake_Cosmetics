import { FormEvent, useEffect, useRef, useState } from 'react';
import { Send, Sparkles, X } from 'lucide-react';
import { apiClient } from '../api/client';
import { t } from '../i18n';

function AssistantMascot({
  isTalking,
  compact = false,
}: {
  isTalking: boolean;
  compact?: boolean;
}) {
  return (
    <span
      className={`ai-mascot${compact ? ' ai-mascot--compact' : ''}${isTalking ? ' ai-mascot--talking' : ''}`}
      aria-hidden="true"
    >
      <span className="ai-mascot__antenna" />
      <span className="ai-mascot__head">
        <span className="ai-mascot__visor">
          <span className="ai-mascot__eye" />
          <span className="ai-mascot__eye" />
        </span>
        <span className="ai-mascot__mouth" />
      </span>
      <span className="ai-mascot__body" />
      <span className="ai-mascot__arm ai-mascot__arm--left" />
      <span className="ai-mascot__arm ai-mascot__arm--right" />
      <span className="ai-mascot__leg ai-mascot__leg--left" />
      <span className="ai-mascot__leg ai-mascot__leg--right" />
    </span>
  );
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  isError?: boolean;
}

export default function ChatAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const sendMessage = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    const content = input.trim();
    if (!content || isSending) return;

    const conversation = [...messages, { role: 'user' as const, content }];
    setMessages(conversation);
    setInput('');
    setIsSending(true);

    try {
      const response = await apiClient.post('assistant/chat/', {
        messages: conversation
          .filter((message) => !message.isError)
          .slice(-12)
          .map(({ role, content: messageContent }) => ({
            role,
            content: messageContent,
          })),
      });
      if (typeof response.data?.reply !== 'string' || !response.data.reply.trim()) {
        throw new Error(t('The assistant returned an empty response.'));
      }
      setMessages((current) => [
        ...current,
        { role: 'assistant', content: response.data.reply.trim() },
      ]);
    } catch (error: any) {
      const detail = error.response?.data?.detail;
      setMessages((current) => [
        ...current,
        {
          role: 'assistant',
          content: typeof detail === 'string'
            ? t(detail)
            : t('The assistant is temporarily unavailable. Please try again.'),
          isError: true,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-[60]">
      {isOpen && (
        <section
          role="dialog"
          aria-label={t('Melake AI Assistant')}
          className="mb-4 flex h-[min(34rem,calc(100vh-7rem))] w-[calc(100vw-2.5rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        >
          <header className="flex items-center justify-between bg-[#29231f] px-4 py-3.5 text-white">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-white/10">
                <AssistantMascot isTalking={isSending} compact />
              </span>
              <div>
                <h2 className="text-sm font-semibold">{t('Melake AI Assistant')}</h2>
                <p className="mt-0.5 text-[11px] text-white/70">{t('Product and store help')}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label={t('Close assistant')}
              className="rounded-lg p-2 text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              <X size={18} />
            </button>
          </header>

          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto bg-[#faf9f7] p-4 dark:bg-slate-950">
            {messages.length === 0 && (
              <div className="max-w-[90%] self-start rounded-2xl rounded-tl-sm bg-white px-3.5 py-3 text-sm leading-6 text-slate-700 shadow-sm dark:bg-slate-800 dark:text-slate-100">
                {t('Hi! I can help with cosmetics, products, and general store questions.')}
              </div>
            )}
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={`max-w-[90%] whitespace-pre-wrap rounded-2xl px-3.5 py-3 text-sm leading-6 ${
                  message.role === 'user'
                    ? 'self-end rounded-tr-sm bg-[#29231f] text-white'
                    : `self-start rounded-tl-sm shadow-sm ${
                        message.isError
                          ? 'bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-200'
                          : 'bg-white text-slate-700 dark:bg-slate-800 dark:text-slate-100'
                      }`
                }`}
              >
                {message.content}
              </div>
            ))}
            {isSending && (
              <div className="self-start rounded-2xl rounded-tl-sm bg-white px-3.5 py-3 text-sm text-slate-500 shadow-sm dark:bg-slate-800 dark:text-slate-300">
                {t('Thinking...')}
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="border-t border-slate-100 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
            <form onSubmit={(event) => void sendMessage(event)} className="flex items-end gap-2">
              <textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    void sendMessage();
                  }
                }}
                maxLength={2000}
                rows={1}
                aria-label={t('Ask the assistant')}
                placeholder={t('Ask about products or store help...')}
                className="max-h-28 min-h-11 flex-1 resize-y rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#a77b55] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <button
                type="submit"
                disabled={!input.trim() || isSending}
                aria-label={t('Send message')}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#29231f] text-white transition hover:bg-[#7b4b55] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send size={17} />
              </button>
            </form>
            <p className="mt-2 px-1 text-[10px] leading-4 text-slate-400">
              {t('This assistant uses public store information. Do not share passwords or payment details.')}
            </p>
          </div>
        </section>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-label={t(isOpen ? 'Close assistant' : 'Open AI assistant')}
        aria-expanded={isOpen}
        className="ai-assistant-launcher ml-auto flex h-16 w-16 items-center justify-center rounded-full border border-white/25 bg-gradient-to-br from-[#29231f] via-[#725b49] to-[#a77b55] text-white shadow-xl shadow-[#725b49]/40 transition duration-300 hover:scale-105 hover:shadow-2xl hover:shadow-[#a77b55]/50 focus:outline-none focus:ring-4 focus:ring-[#a77b55]/30"
      >
        {isOpen ? (
          <X size={23} />
        ) : (
          <span className="relative flex h-full w-full items-center justify-center">
            <span className="absolute inset-1 rounded-full border border-white/20" />
            <AssistantMascot isTalking={isSending} />
            <Sparkles
              size={13}
              className="absolute right-2.5 top-2.5 text-[#f3d9ae] drop-shadow-[0_0_4px_rgba(255,235,195,0.8)]"
            />
          </span>
        )}
      </button>
    </div>
  );
}
