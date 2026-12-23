import React, { useEffect, useState } from 'react';
import { X, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import type { PresenceStatus } from '../types';
import { getAvatarGradient, getInitials, getStatusColor, getStatusLabel } from '../lib/format';

export function VexraLogo({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="36" height="36" rx="10" fill="url(#vexra_grad)" />
      <path
        d="M10.5 11.5L18 25L25.5 11.5"
        stroke="white"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14.5 11.5L18 17.8L21.5 11.5"
        stroke="rgba(255,255,255,0.48)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <defs>
        <linearGradient id="vexra_grad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="#8B6DFF" />
          <stop offset="1" stopColor="#5B3FD9" />
        </linearGradient>
      </defs>
    </svg>
  );
}

interface AvatarProps {
  name: string;
  src?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  status?: PresenceStatus;
  ringColor?: string;
  className?: string;
}

const SIZE_MAP = {
  xs: { box: 'h-7 w-7 text-[11px]', dot: 'h-2.5 w-2.5 border-[1.5px] -bottom-0.5 -right-0.5' },
  sm: { box: 'h-9 w-9 text-xs', dot: 'h-3 w-3 border-2 -bottom-0.5 -right-0.5' },
  md: { box: 'h-11 w-11 text-sm', dot: 'h-3.5 w-3.5 border-2 bottom-0 right-0' },
  lg: { box: 'h-16 w-16 text-lg', dot: 'h-4 w-4 border-[2.5px] bottom-0.5 right-0.5' },
  xl: { box: 'h-20 w-20 text-xl', dot: 'h-5 w-5 border-[3px] bottom-0.5 right-0.5' },
};

export function Avatar({ name, src, size = 'md', status, ringColor, className = '' }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [src]);

  const dims = SIZE_MAP[size];
  const showImage = Boolean(src) && !failed;

  return (
    <div className={`relative shrink-0 inline-flex ${className}`}>
      <div
        className={`${dims.box} rounded-full overflow-hidden flex items-center justify-center font-display font-semibold text-white select-none`}
        style={{
          background: showImage ? 'var(--bg-elevated)' : getAvatarGradient(name),
          boxShadow: ringColor ? `0 0 0 2px ${ringColor}` : undefined,
        }}
      >
        {showImage ? (
          <img
            key={src}
            src={src}
            alt={name}
            referrerPolicy="no-referrer"
            decoding="async"
            onLoad={() => setFailed(false)}
            onError={() => setFailed(true)}
            className="block h-full w-full aspect-square object-cover object-center"
            style={{ objectPosition: '50% 50%' }}
          />
        ) : (
          <span>{getInitials(name)}</span>
        )}
      </div>
      {status && (
        <span
          title={getStatusLabel(status)}
          aria-label={getStatusLabel(status)}
          role="img"
          className={`absolute rounded-full ${dims.dot} flex items-center justify-center overflow-hidden`}
          style={{
            backgroundColor: '#111111',
            borderColor: 'var(--bg-surface)',
            borderStyle: 'solid',
          }}
        >
          {status === 'dnd' ? (
            <span className="block w-[58%] h-[3px] rounded-full bg-[#111111]" style={{ backgroundColor: '#111111', boxShadow: '0 0 0 1px #111111' }}>
              <span className="sr-only">Do not disturb</span>
            </span>
          ) : status === 'idle' ? (
            <span className="relative block w-[58%] h-[58%] rounded-full bg-[#F0B232]">
              <span className="absolute -top-[2px] -right-[3px] w-[65%] h-[65%] rounded-full bg-[#111111]" />
            </span>
          ) : (
            <span
              className="block w-[58%] h-[58%] rounded-full"
              style={{ backgroundColor: getStatusColor(status) }}
            />
          )}
          {status === 'dnd' && (
            <span className="absolute left-[22%] right-[22%] h-[3px] rounded-full bg-[#E85B63]" />
          )}
        </span>
      )}
    </div>
  );
}

export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="w-full sm:max-w-lg max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-2xl animate-sheet-up overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden flex justify-center pt-2.5">
          <div className="h-1 w-10 rounded-full bg-[var(--border-strong)]" />
        </div>
        <div className="flex items-start justify-between gap-4 px-5 pt-4 pb-3 border-b border-[var(--border-subtle)]">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[var(--text-primary)] truncate">{title}</h2>
            {subtitle && <p className="text-xs text-[var(--text-muted)] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[40px] min-w-[40px] -mr-2 -mt-1 flex items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto vexra-scroll px-5 py-4">{children}</div>
        {footer && (
          <div className="px-5 py-3.5 pb-safe border-t border-[var(--border-subtle)] bg-[var(--bg-sidebar)]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function SwitchRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="w-full min-h-[54px] flex items-center justify-between gap-4 px-4 py-3 text-left hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
    >
      <div className="min-w-0">
        <div className="text-sm font-medium text-[var(--text-primary)]">{label}</div>
        {description && <div className="text-xs text-[var(--text-muted)] mt-0.5">{description}</div>}
      </div>
      <span
        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors duration-200 ${
          checked ? 'bg-[var(--accent)]' : 'bg-[var(--bg-elevated)] border border-[var(--border-strong)]'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full bg-white shadow transform transition-transform duration-200 mt-0.5 ${
            checked ? 'translate-x-[22px]' : 'translate-x-0.5'
          }`}
        />
      </span>
    </button>
  );
}

export interface ToastItem {
  id: string;
  message: string;
  tone?: 'success' | 'error' | 'info';
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[70] w-[calc(100%-2rem)] max-w-sm flex flex-col gap-2 pointer-events-none pt-safe">
      {toasts.map((t) => {
        const Icon = t.tone === 'error' ? AlertCircle : t.tone === 'info' ? Info : CheckCircle2;
        const iconColor =
          t.tone === 'error' ? 'text-rose-400' : t.tone === 'info' ? 'text-[var(--accent-text)]' : 'text-emerald-400';
        return (
          <div
            key={t.id}
            onClick={() => onDismiss(t.id)}
            className="pointer-events-auto flex items-center gap-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] px-4 py-3 shadow-xl animate-vexra-in cursor-pointer"
          >
            <Icon className={`h-4 w-4 shrink-0 ${iconColor}`} />
            <span className="text-sm font-medium text-[var(--text-primary)] leading-snug">{t.message}</span>
          </div>
        );
      })}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center px-6 py-12">
      <div className="h-12 w-12 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-secondary)] mb-4">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="text-base font-semibold text-[var(--text-primary)]">{title}</h3>
      <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-xs">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
