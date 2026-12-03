import { ReactNode, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { t } from '../i18n';

type MessageType = 'success' | 'error' | 'info' | 'confirm';

interface ModalMessage {
  type: MessageType;
  content: ReactNode;
  confirmText?: string;
  resolve?: (confirmed: boolean) => void;
}

const messageEvent = 'app:modal-message';

function showMessage(type: MessageType, content: ReactNode) {
  window.dispatchEvent(new CustomEvent<ModalMessage>(messageEvent, {
    detail: { type, content },
  }));
}

function confirmMessage(content: ReactNode, confirmText: string) {
  return new Promise<boolean>((resolve) => {
    window.dispatchEvent(new CustomEvent<ModalMessage>(messageEvent, {
      detail: { type: 'confirm', content, confirmText, resolve },
    }));
  });
}

export const toast = {
  success: (content: ReactNode) => showMessage('success', content),
  error: (content: ReactNode) => showMessage('error', content),
  info: (content: ReactNode) => showMessage('info', content),
};

export const confirmModal = (content: ReactNode, confirmText = 'Confirm') =>
  confirmMessage(content, confirmText);

const messageStyles: Record<Exclude<MessageType, 'confirm'>, { title: string; Icon: typeof Info; color: string }> = {
  success: { title: 'Success', Icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50' },
  error: { title: 'Something went wrong', Icon: AlertCircle, color: 'text-rose-600 bg-rose-50' },
  info: { title: 'Information', Icon: Info, color: 'text-blue-600 bg-blue-50' },
};

export function MessageModalHost() {
  const [messages, setMessages] = useState<ModalMessage[]>([]);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const activeMessage = messages[0];

  useEffect(() => {
    const handleMessage = (event: Event) => {
      const { detail } = event as CustomEvent<ModalMessage>;
      setMessages((current) => [...current, detail]);
    };

    window.addEventListener(messageEvent, handleMessage);
    return () => window.removeEventListener(messageEvent, handleMessage);
  }, []);

  useEffect(() => {
    if (!activeMessage) return;
    cancelButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        activeMessage.resolve?.(false);
        setMessages((current) => current.slice(1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeMessage]);

  if (!activeMessage) return null;

  const isConfirmation = activeMessage.type === 'confirm';
  const style = isConfirmation
    ? { title: 'Please confirm', Icon: Info, color: 'text-slate-600 bg-slate-100' }
    : messageStyles[activeMessage.type];
  const close = (confirmed = false) => {
    activeMessage.resolve?.(confirmed);
    setMessages((current) => current.slice(1));
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close(false);
      }}
    >
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="message-modal-title"
        className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start gap-4">
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${style.color}`}>
            <style.Icon size={22} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <h2 id="message-modal-title" className="pt-1 text-base font-semibold text-slate-900">
                {t(style.title)}
              </h2>
              <button
                type="button"
                onClick={() => close(false)}
                aria-label={t('Close message')}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>
            <div className="mt-2 text-sm leading-6 text-slate-600">
              {typeof activeMessage.content === 'string' ? t(activeMessage.content) : activeMessage.content}
            </div>
            {isConfirmation ? (
              <div className="mt-5 flex justify-end gap-2">
                <button
                  ref={cancelButtonRef}
                  type="button"
                  onClick={() => close(false)}
                  className="min-h-10 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  {t('Cancel')}
                </button>
                <button
                  type="button"
                  onClick={() => close(true)}
                  className="min-h-10 rounded-xl bg-[#29231f] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#7b4b55]"
                >
                  {t(activeMessage.confirmText || 'Confirm')}
                </button>
              </div>
            ) : (
              <button
                ref={cancelButtonRef}
                type="button"
                onClick={() => close()}
                className="mt-5 min-h-10 rounded-xl bg-[#29231f] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#7b4b55]"
              >
                {t('Okay')}
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
