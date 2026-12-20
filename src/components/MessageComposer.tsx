import React, { useRef, useState } from 'react';
import { Paperclip, Smile, Send, X, FileText, Image as ImageIcon } from 'lucide-react';
import type { MessageAttachment } from '../types';

const QUICK_EMOJIS = ['💜', '🔥', '👍', '✨', '😂', '🙌', '🎧', '💯', '👀', '🚀', '✅', '🙏'];

export function MessageComposer({
  placeholder,
  disabled = false,
  replyTo,
  onCancelReply,
  onSend,
}: {
  placeholder: string;
  disabled?: boolean;
  replyTo?: { authorName: string; content: string } | null;
  onCancelReply?: () => void;
  onSend: (payload: { content: string; attachments: Omit<MessageAttachment, 'id'>[] }) => Promise<void>;
}) {
  const [text, setText] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [attachments, setAttachments] = useState<Omit<MessageAttachment, 'id'>[]>([]);
  const [sending, setSending] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (disabled || sending) return;
    if (!text.trim() && attachments.length === 0) return;
    setSending(true);
    try {
      await onSend({ content: text.trim(), attachments });
      setText('');
      setAttachments([]);
      setShowEmoji(false);
    } finally {
      setSending(false);
    }
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isImage = file.type.startsWith('image/');
    const sizeLabel =
      file.size > 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.max(1, Math.round(file.size / 1024))} KB`;

    // Safe local attachment preview metadata; large binaries are not stored on JSON backend
    const previewUrl = isImage
      ? '/src/assets/images/vexra_profile_banner_1797747830788.jpg'
      : 'https://example.invalid/file';

    setAttachments((prev) => [
      ...prev.slice(0, 2),
      {
        name: file.name,
        type: isImage ? 'image' : 'file',
        url: previewUrl,
        size: sizeLabel,
      },
    ]);
    e.target.value = '';
  };

  return (
    <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-3 sm:px-4 py-2.5">
      {replyTo && (
        <div className="mb-2 flex items-center justify-between gap-3 rounded-xl bg-[var(--bg-surface)] px-3 py-1.5 text-xs border border-[var(--border-subtle)]">
          <div className="min-w-0 truncate text-[var(--text-secondary)]">
            Replying to <span className="font-semibold text-[var(--text-primary)]">{replyTo.authorName}</span>: {replyTo.content}
          </div>
          {onCancelReply && (
            <button
              type="button"
              onClick={onCancelReply}
              aria-label="Cancel reply"
              className="p-1 rounded-full hover:bg-[var(--bg-hover)] text-[var(--text-muted)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {attachments.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-2">
          {attachments.map((att, idx) => (
            <div
              key={`${att.name}-${idx}`}
              className="flex items-center gap-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] max-w-full"
            >
              {att.type === 'image' ? (
                <ImageIcon className="h-3.5 w-3.5 text-[var(--accent-text)] shrink-0" />
              ) : (
                <FileText className="h-3.5 w-3.5 text-[var(--text-secondary)] shrink-0" />
              )}
              <span className="truncate max-w-[160px]">{att.name}</span>
              <span className="text-[var(--text-muted)] shrink-0">{att.size}</span>
              <button
                type="button"
                onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                aria-label={`Remove ${att.name}`}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {showEmoji && (
        <div className="mb-2 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-2 flex flex-wrap gap-1 animate-vexra-in">
          {QUICK_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => setText((prev) => prev + emoji)}
              className="h-9 w-9 rounded-xl text-lg flex items-center justify-center hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          ref={fileRef}
          type="file"
          className="hidden"
          onChange={handleFilePick}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={disabled}
          aria-label="Add attachment"
          className="min-h-[42px] min-w-[42px] shrink-0 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors disabled:opacity-40 cursor-pointer"
        >
          <Paperclip className="h-[18px] w-[18px]" />
        </button>

        <div className="flex-1 min-w-0 flex items-center rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] focus-within:border-[var(--accent)] transition-colors px-3.5">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={placeholder}
            disabled={disabled}
            className="flex-1 min-w-0 bg-transparent py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowEmoji((v) => !v)}
            disabled={disabled}
            aria-label="Insert emoji"
            className={`min-h-[34px] min-w-[34px] -mr-1.5 flex items-center justify-center rounded-full transition-colors cursor-pointer ${
              showEmoji
                ? 'text-[var(--accent-text)] bg-[var(--accent-soft)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Smile className="h-[18px] w-[18px]" />
          </button>
        </div>

        <button
          type="submit"
          disabled={disabled || sending || (!text.trim() && attachments.length === 0)}
          aria-label="Send message"
          className="min-h-[42px] min-w-[42px] shrink-0 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white flex items-center justify-center transition-all active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
        >
          <Send className="h-[17px] w-[17px]" />
        </button>
      </form>
    </div>
  );
}
