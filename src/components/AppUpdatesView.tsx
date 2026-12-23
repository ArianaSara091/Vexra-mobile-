import { useCallback, useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  LoaderCircle,
  RefreshCw,
  Smartphone,
} from 'lucide-react';

type UpdateState = 'idle' | 'checking' | 'downloading' | 'installing' | 'current' | 'blocked' | 'unavailable' | 'error';

type LatestBundle = {
  version?: string;
  url?: string;
  checksum?: string;
  breaking?: boolean;
  kind?: 'up_to_date' | 'blocked' | 'failed';
  error?: string;
  message?: string;
  sessionKey?: string;
};

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return 'Something went wrong while checking for updates.';
}

export function AppUpdatesView() {
  const [currentVersion, setCurrentVersion] = useState('—');
  const [availableVersion, setAvailableVersion] = useState<string | null>(null);
  const [state, setState] = useState<UpdateState>('idle');
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let cancelled = false;
    let removeDownloadListener: (() => void) | undefined;

    const loadCurrentVersion = async () => {
      if (!Capacitor.isNativePlatform()) {
        setState('unavailable');
        setMessage('Version checks are available inside the VEXRA mobile app.');
        return;
      }

      try {
        const current = await CapacitorUpdater.current();
        if (!cancelled && current?.bundle?.version) setCurrentVersion(current.bundle.version);
      } catch {
        if (!cancelled) setCurrentVersion('Unknown');
      }
    };

    void loadCurrentVersion();

    if (Capacitor.isNativePlatform()) {
      let listenerCancelled = false;
      void CapacitorUpdater.addListener('download', (event) => {
        if (cancelled) return;
        const percent = Number(event.percent);
        if (Number.isFinite(percent)) setProgress(Math.max(0, Math.min(100, Math.round(percent))));
      }).then((handle) => {
        if (listenerCancelled || cancelled) {
          void handle.remove();
        } else {
          removeDownloadListener = () => { void handle.remove(); };
        }
      }).catch(() => {
        // Progress events are optional; the check and install flow still works.
      });

      return () => {
        cancelled = true;
        listenerCancelled = true;
        removeDownloadListener?.();
      };
    }

    return () => {
      cancelled = true;
    };
  }, []);

  const checkForUpdates = useCallback(async () => {
    if (!Capacitor.isNativePlatform()) {
      setState('unavailable');
      setMessage('Open VEXRA on your iPhone or Android device to check for updates.');
      return;
    }

    setState('checking');
    setProgress(0);
    setAvailableVersion(null);
    setMessage('');

    try {
      const current = await CapacitorUpdater.current();
      if (current?.bundle?.version) setCurrentVersion(current.bundle.version);

      const latest = await CapacitorUpdater.getLatest() as LatestBundle;
      if (latest.kind === 'blocked' || latest.breaking) {
        setState('blocked');
        setAvailableVersion(latest.version || null);
        setMessage(latest.message || 'This release needs a newer VEXRA app version. Install the latest app build to continue.');
        return;
      }

      if (latest.kind === 'up_to_date' || latest.error === 'no_new_version_available') {
        setState('current');
        setMessage('You already have the latest version of VEXRA.');
        return;
      }

      if (!latest.url || !latest.version) {
        if (latest.version && latest.version === current?.bundle?.version) {
          setState('current');
          setMessage('You already have the latest version of VEXRA.');
          return;
        }
        throw new Error(latest.message || latest.error || 'No install package was returned by the update service.');
      }

      if (!latest.checksum) {
        throw new Error('The update service did not return the SHA-256 checksum for this release.');
      }

      setAvailableVersion(latest.version);
      setState('downloading');

      const bundle = await CapacitorUpdater.download({
        url: latest.url,
        version: latest.version,
        checksum: latest.checksum,
        ...(latest.sessionKey ? { sessionKey: latest.sessionKey } : {}),
      });

      setProgress(100);
      setState('installing');
      setMessage('VEXRA is restarting to finish installing the new version.');

      await CapacitorUpdater.set({ id: bundle.id });
    } catch (error) {
      const details = errorMessage(error);
      if (details.includes('no_new_version_available')) {
        setState('current');
        setMessage('You already have the latest version of VEXRA.');
        return;
      }
      setState('error');
      setMessage(details);
    }
  }, []);

  const busy = state === 'checking' || state === 'downloading' || state === 'installing';
  const buttonLabel =
    state === 'checking' ? 'Checking…' :
    state === 'downloading' ? 'Preparing…' :
    state === 'installing' ? 'Installing…' :
    state === 'current' ? 'Check Again' :
    'Check for Updates';

  const StatusIcon =
    state === 'current' ? CheckCircle2 :
    state === 'blocked' || state === 'error' || state === 'unavailable' ? AlertCircle :
    busy ? LoaderCircle :
    Smartphone;

  const statusColor =
    state === 'current' ? 'text-emerald-400' :
    state === 'blocked' || state === 'error' || state === 'unavailable' ? 'text-amber-400' :
    'text-[var(--accent-text)]';

  return (
    <div className="space-y-4">
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-2xl bg-[var(--accent-soft)] border border-[var(--border-subtle)] flex items-center justify-center">
            <Smartphone className="h-6 w-6 text-[var(--accent-text)]" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display font-bold text-base text-[var(--text-primary)]">VEXRA Software</h2>
            <p className="text-xs text-[var(--text-muted)]">Keep your app up to date</p>
          </div>
          {state === 'current' && (
            <span className="shrink-0 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-400">
              Up to date
            </span>
          )}
        </div>

        <div className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] px-4 py-3 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[var(--text-muted)]">Installed version</p>
            <p className="text-lg font-semibold tabular-nums text-[var(--text-primary)]">{currentVersion}</p>
          </div>
          {availableVersion && state !== 'current' && (
            <div className="text-right">
              <p className="text-xs text-[var(--text-muted)]">Available version</p>
              <p className="text-sm font-semibold tabular-nums text-[var(--accent-text)]">{availableVersion}</p>
            </div>
          )}
        </div>

        {busy && (
          <div className="space-y-2" aria-live="polite">
            <div className="flex items-center justify-between gap-3 text-xs text-[var(--text-secondary)]">
              <span>{state === 'checking' ? 'Checking availability…' : state === 'installing' ? 'Finishing installation…' : 'Preparing your experience…'}</span>
              {state === 'downloading' && <span className="tabular-nums">{progress}%</span>}
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
              <div
                className={`h-full rounded-full bg-[var(--accent)] transition-[width] duration-200 ${state === 'checking' ? 'w-1/3 animate-pulse' : ''}`}
                style={state === 'checking' ? undefined : { width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {message && (
          <div className="flex items-start gap-2.5 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-3.5" role="status" aria-live="polite">
            <StatusIcon className={`mt-0.5 h-4 w-4 shrink-0 ${statusColor} ${busy ? 'animate-spin' : ''}`} />
            <p className="text-sm leading-relaxed text-[var(--text-secondary)] break-words">{message}</p>
          </div>
        )}

        <button
          type="button"
          onClick={() => void checkForUpdates()}
          disabled={busy || state === 'unavailable'}
          className="w-full min-h-[48px] rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-55 disabled:cursor-not-allowed text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
        >
          {state === 'downloading' ? <Download className="h-4 w-4" /> : <RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} />}
          {buttonLabel}
        </button>
        <p className="text-[11px] leading-relaxed text-[var(--text-muted)] text-center">
          VEXRA checks securely with its update service. If a new version is available, it is prepared and installed automatically.
        </p>
      </section>
    </div>
  );
}
