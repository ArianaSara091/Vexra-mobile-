import type { PresenceStatus } from '../types';

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.max(0, Math.floor(diffMs / 60_000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatMessageTime(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  const time = date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  if (sameDay) return `Today at ${time}`;
  return `${date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · ${time}`;
}

export function formatJoinDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'VX';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

export function getStatusLabel(status: PresenceStatus): string {
  switch (status) {
    case 'online':
      return 'Online';
    case 'idle':
      return 'Idle';
    case 'dnd':
      return 'Do not disturb';
    default:
      return 'Offline';
  }
}

export function getStatusColor(status: PresenceStatus): string {
  switch (status) {
    case 'online':
      return 'var(--status-online)';
    case 'idle':
      return 'var(--status-idle)';
    case 'dnd':
      return 'var(--status-dnd)';
    default:
      return 'var(--status-offline)';
  }
}

export function getAvatarGradient(name: string): string {
  const gradients = [
    'linear-gradient(135deg, #4C3AA8 0%, #242138 100%)',
    'linear-gradient(135deg, #3730A3 0%, #1E1B2E 100%)',
    'linear-gradient(135deg, #5B21B6 0%, #1C192A 100%)',
    'linear-gradient(135deg, #4338CA 0%, #1B1E2E 100%)',
    'linear-gradient(135deg, #6D28D9 0%, #221D33 100%)',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return gradients[hash % gradients.length];
}
