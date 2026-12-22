import React, { useMemo, useState } from 'react';
import { Play, Search, Trash2 } from 'lucide-react';
import { AvatarId } from '../data/signLibrary';
import {
  DEMO_VIDEO_SAMPLES,
  formatTimestamp,
  getPlatformLabel,
  SavedVideoTranslation,
  VideoPlatform,
} from '../utils/videoTranslator';
import { AppHeader, NavDestination } from './AppHeader';

interface VideosScreenProps {
  avatarId: AvatarId;
  savedVideos: SavedVideoTranslation[];
  onOpenVideo: (video: SavedVideoTranslation) => void;
  onDeleteVideo: (id: string) => void;
  onNavigate: (dest: NavDestination) => void;
}

const PLATFORM_FILTERS: Array<{ id: 'all' | VideoPlatform; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'uploaded', label: 'Uploaded' },
];

export const VideosScreen: React.FC<VideosScreenProps> = ({
  avatarId,
  savedVideos,
  onOpenVideo,
  onDeleteVideo,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const [platform, setPlatform] = useState<'all' | VideoPlatform>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const combined = useMemo(() => {
    const items = [...savedVideos, ...DEMO_VIDEO_SAMPLES];
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (platform !== 'all' && item.platform !== platform) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        getPlatformLabel(item.platform).toLowerCase().includes(q)
      );
    });
  }, [savedVideos, query, platform]);

  return (
    <div className="min-h-screen w-full bg-[var(--tl-canvas)] text-[var(--tl-text-primary)] pb-24 md:pb-12">
      <AppHeader active="learning" selectedAvatar={avatarId} onNavigate={onNavigate} />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-[var(--tl-primary)]">
              Videos Library
            </h1>
            <p className="mt-1 text-sm text-[var(--tl-text-muted)]">
              Saved translations on this device and clearly labeled interactive Demo samples.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('translate')}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[var(--tl-primary)] hover:bg-[var(--tl-primary-hover)] text-white text-sm font-semibold whitespace-nowrap self-start sm:self-auto"
          >
            New Translation
          </button>
        </div>

        {/* Search + Filter */}
        <div className="space-y-3">
          <div className="relative">
            <label htmlFor="videos-search" className="sr-only">
              Search videos
            </label>
            <Search
              className="w-4 h-4 text-[var(--tl-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="videos-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search saved or demo videos…"
              className="w-full min-h-[46px] pl-10 pr-4 py-2 rounded-xl bg-[var(--tl-surface)] border border-[var(--tl-border)] focus:border-[var(--tl-primary)] text-sm text-[var(--tl-text-primary)] placeholder:text-[var(--tl-text-muted)] outline-none"
            />
          </div>

          <div
            role="group"
            aria-label="Filter by platform"
            className="flex flex-wrap gap-2"
          >
            {PLATFORM_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={platform === f.id}
                onClick={() => setPlatform(f.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap ${
                  platform === f.id
                    ? 'bg-[var(--tl-primary)] border-[var(--tl-primary)] text-white'
                    : 'bg-[var(--tl-surface)] border-[var(--tl-border)] text-[var(--tl-text-secondary)] hover:border-[var(--tl-border-strong)]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* List */}
        {combined.length === 0 ? (
          <div className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-10 text-center space-y-3">
            <h2 className="font-display text-lg font-semibold text-[var(--tl-text-primary)]">
              No matching videos found
            </h2>
            <p className="text-sm text-[var(--tl-text-muted)]">
              Clear your filters or translate a new video URL or upload.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setPlatform('all');
              }}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-[var(--tl-primary)] text-white text-sm font-semibold"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[var(--tl-border)] rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] overflow-hidden">
            {combined.map((vid) => (
              <div
                key={vid.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[var(--tl-surface-elevated)]/60 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--tl-text-muted)] tabular-nums">
                    <span>{getPlatformLabel(vid.platform)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatTimestamp(vid.durationSec)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{vid.segments.length} subtitles</span>
                    {vid.isDemo && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[var(--tl-gold-text)]">DEMO</span>
                      </>
                    )}
                  </div>
                  <p className="font-display text-base font-semibold text-[var(--tl-text-primary)] truncate">
                    {vid.title}
                  </p>
                  <p className="text-xs text-[var(--tl-text-muted)]">
                    {vid.detectedLanguage.toUpperCase()} → {vid.targetLanguage.toUpperCase()}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenVideo(vid)}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--tl-primary)] hover:bg-[var(--tl-primary-hover)] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    <span>Open Player</span>
                  </button>

                  {!vid.isDemo && confirmDeleteId !== vid.id && (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(vid.id)}
                      aria-label={`Delete ${vid.title}`}
                      className="min-h-[40px] min-w-[40px] rounded-xl border border-[var(--tl-border)] hover:border-red-400 text-[var(--tl-text-muted)] hover:text-red-700 inline-flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}

                  {!vid.isDemo && confirmDeleteId === vid.id && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteVideo(vid.id);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[40px] px-3 rounded-lg bg-red-600 text-white text-xs font-semibold"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[40px] px-3 rounded-lg bg-[var(--tl-surface)] border border-[var(--tl-border)] text-xs text-[var(--tl-text-secondary)]"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
