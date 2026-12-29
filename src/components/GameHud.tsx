import { useEffect, useState } from 'react';
import {
  Check,
  Flame,
  Magnet,
  Package,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Shirt,
  SlidersHorizontal,
  Umbrella,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  COURIER_OUTFITS,
  DeathReason,
  HudSnapshot,
  OutfitId,
  PowerUpType,
  QualityLevel,
} from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

type DrawerTab = 'none' | 'missions' | 'outfits' | 'settings';

interface GameHudProps {
  hud: HudSnapshot;
  onStart: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onGoToTitle: () => void;
  onBuyOrEquipOutfit: (id: OutfitId) => void;
  onSetQuality: (q: QualityLevel) => void;
  onSetAutoQuality: (enabled: boolean) => void;
}

function formatReason(reason: DeathReason | null): string {
  switch (reason) {
    case 'spill':
      return 'পানিতে পিছলে গেছ!';
    case 'sofa':
      return 'বসার ঘরের সোফায় ধাক্কা!';
    case 'table':
      return 'ডাইনিং টেবিলে ধাক্কা!';
    case 'clothesline':
      return 'কাপড়ের দড়িতে জড়িয়ে গেছ!';
    case 'curtain':
      return 'পর্দায় জড়িয়ে গেছ!';
    case 'almirah':
      return 'আলমারিতে ধাক্কা!';
    case 'fridge':
      return 'ফ্রিজে ধাক্কা!';
    case 'cooking_pot':
      return 'রান্নার হাঁড়িতে ধাক্কা!';
    case 'chicken':
      return 'উঠানের মুরগিতে ধাক্কা!';
    default:
      return 'আম্মুর হাতে ধরা পড়েছ!';
  }
}

function qualityLabel(q: QualityLevel): string {
  if (q === 'low') return 'কম';
  if (q === 'medium') return 'মাঝারি';
  return 'উচ্চ';
}

function PowerUpIcon({ type }: { type: PowerUpType }) {
  if (type === 'umbrella') {
    return <Umbrella className="h-4 w-4 text-[#ffcf54]" aria-hidden="true" />;
  }
  if (type === 'magnet') {
    return <Magnet className="h-4 w-4 text-[#f57c56]" aria-hidden="true" />;
  }
  if (type === 'pickle') {
    return <Flame className="h-4 w-4 text-[#ff9436]" aria-hidden="true" />;
  }
  return <Shield className="h-4 w-4 text-[#8be067]" aria-hidden="true" />;
}

function powerUpLabel(type: PowerUpType): string {
  if (type === 'umbrella') return 'ছাতা';
  if (type === 'magnet') return 'চুম্বক';
  if (type === 'pickle') return 'আচার বুস্ট';
  return 'কুশন ঢাল';
}

function sandalLaneLabel(lane: number): string {
  if (lane === 0) return 'বাম';
  if (lane === 2) return 'ডান';
  return 'মাঝ';
}

export function GameHud({
  hud,
  onStart,
  onTogglePause,
  onToggleMute,
  onGoToTitle,
  onBuyOrEquipOutfit,
  onSetQuality,
  onSetAutoQuality,
}: GameHudProps) {
  const [drawer, setDrawer] = useState<DrawerTab>('none');

  useEffect(() => {
    if (hud.phase === 'intro' || hud.phase === 'playing' || hud.phase === 'paused') {
      setDrawer('none');
    }
  }, [hud.phase]);

  if (hud.webglError) {
    return (
      <div className="hud-safe-inset fixed inset-0 z-30 flex items-center justify-center bg-[#1e1510] text-center text-[#fdf3e3]">
        <div className="max-w-sm rounded-2xl border border-[#fdf3e3]/20 bg-[#281b14] p-6 sm:p-8 shadow-2xl">
          <h1 className="font-display py-0.5 text-3xl font-bold leading-snug text-[#ffcf54]">
            দৌড় ফারহান দৌড়
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#fdf3e3]/85">{hud.webglError}</p>
        </div>
      </div>
    );
  }

  const pendingMissionCount = hud.missions.filter((m) => !m.completed).length;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
      {/* START SCREEN — Full-body Farhan front & center with Ammu behind! */}
      {hud.phase === 'title' && (
        <>
          <div
            className="hud-safe-top grid w-full grid-cols-[44px_minmax(0,1fr)_44px] items-start gap-2 pb-10 sm:grid-cols-[48px_minmax(0,1fr)_48px] sm:gap-3"
            style={{
              background:
                'linear-gradient(180deg, rgba(28,18,12,0.62) 0%, rgba(28,18,12,0.14) 70%, rgba(28,18,12,0) 100%)',
            }}
          >
            <div aria-hidden="true" />

            <div className="flex min-w-0 flex-col items-center self-center text-center">
              <h1 className="font-display max-w-full whitespace-nowrap py-0.5 text-[clamp(1.18rem,5.8vw,3.4rem)] font-bold leading-[1.28] text-[#fff6e6] drop-shadow-[0_3px_12px_rgba(24,14,8,0.75)]">
                দৌড় ফারহান দৌড়
              </h1>
              {hud.bestScore > 0 && (
                <p className="mt-0.5 whitespace-nowrap text-xs font-medium text-[#fff6e6]/90 sm:mt-1 sm:text-sm drop-shadow-[0_1px_5px_rgba(24,14,8,0.9)]">
                  সেরা{' '}
                  <span className="font-mono-num font-semibold text-[#ffcf54]">
                    {hud.bestScore.toLocaleString()}
                  </span>
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={hud.muted ? 'শব্দ চালু করুন' : 'শব্দ বন্ধ করুন'}
              className="pointer-events-auto ui-transition touch-manipulation flex h-11 w-11 shrink-0 items-center justify-center justify-self-end rounded-xl border border-[#fdf3e3]/25 bg-[#1e1510]/85 text-[#fdf3e3] active:scale-95 hover:bg-[#2c1f17] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffcf54] sm:h-12 sm:w-12 cursor-pointer"
            >
              {hud.muted ? (
                <VolumeX className="h-5 w-5 text-[#f57c56]" aria-hidden="true" />
              ) : (
                <Volume2 className="h-5 w-5 text-[#ffcf54]" aria-hidden="true" />
              )}
            </button>
          </div>

          <div
            className="hud-safe-bottom flex w-full flex-col items-center gap-2.5 pt-10 text-center sm:gap-3 sm:pt-12"
            style={{
              background:
                'linear-gradient(0deg, rgba(24,15,10,0.76) 0%, rgba(24,15,10,0.18) 72%, rgba(24,15,10,0) 100%)',
            }}
          >
            <div className="pointer-events-auto flex w-full max-w-md items-center justify-center gap-2 sm:w-auto sm:gap-3">
              <button
                type="button"
                onClick={onStart}
                className="ui-transition touch-manipulation inline-flex min-h-[54px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#eba027] px-3 py-3 text-[16px] font-bold leading-snug text-[#1e1510] shadow-[0_8px_28px_rgba(24,14,8,0.55)] active:scale-[0.98] hover:bg-[#f5b444] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff6e6] sm:flex-initial sm:gap-2.5 sm:px-10 sm:py-3.5 sm:text-lg cursor-pointer"
              >
                <Play className="h-4 w-4 shrink-0 fill-current sm:h-5 sm:w-5" aria-hidden="true" />
                <span>দৌড়াও!</span>
              </button>

              <button
                type="button"
                onClick={() => setDrawer('outfits')}
                className="ui-transition touch-manipulation inline-flex min-h-[54px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#fdf3e3]/28 bg-[#1e1510]/88 px-3.5 py-3 text-sm font-semibold leading-snug text-[#fff6e6] active:scale-[0.98] hover:bg-[#2e2018] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffcf54] sm:gap-2 sm:px-4 cursor-pointer"
              >
                <Shirt className="h-4 w-4 shrink-0 text-[#ffcf54]" aria-hidden="true" />
                <span>পোশাক</span>
              </button>

              <button
                type="button"
                onClick={() => setDrawer('settings')}
                aria-label="গ্রাফিক্স মান"
                className="ui-transition touch-manipulation inline-flex min-h-[54px] w-11 shrink-0 items-center justify-center rounded-xl border border-[#fdf3e3]/28 bg-[#1e1510]/88 text-[#fff6e6] active:scale-[0.98] hover:bg-[#2e2018] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffcf54] sm:w-[54px] cursor-pointer"
              >
                <SlidersHorizontal className="h-5 w-5 text-[#ffcf54]" aria-hidden="true" />
              </button>
            </div>

            <div className="flex max-w-full flex-nowrap items-center justify-center gap-x-2 text-[11px] font-medium text-[#fff6e6]/90 sm:gap-x-3 sm:text-sm">
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap">
                <Package className="h-3.5 w-3.5 shrink-0 text-[#ffcf54]" aria-hidden="true" />
                <span className="font-mono-num text-[#ffcf54]">
                  {hud.bankParcels.toLocaleString()}
                </span>
              </span>
              <span className="shrink-0 text-[#fff6e6]/45" aria-hidden="true">·</span>
              <span className="truncate whitespace-nowrap py-0.5 leading-snug">
                সোয়াইপ ← → · ↑ লাফ · ↓ স্লাইড
              </span>
            </div>
          </div>
        </>
      )}

      {/* INTRO SPEECH BUBBLE — Ammu shouts "Farhan!" */}
      {hud.phase === 'intro' && hud.speechBubble?.visible && (
        <div
          className="fixed z-30 -translate-x-1/2 -translate-y-full pointer-events-none"
          style={{
            left: `${hud.speechBubble.xPct}%`,
            top: `${hud.speechBubble.yPct}%`,
          }}
        >
          <div className="relative whitespace-nowrap rounded-2xl border-[3px] border-[#1e1510] bg-[#fff8ea] px-4 py-1.5 sm:px-5 sm:py-2 shadow-[0_6px_0_rgba(30,21,16,0.92)]">
            <span className="font-display block py-0.5 text-2xl font-bold leading-snug text-[#c92842] sm:text-3xl">
              {hud.speechBubble.text}
            </span>
            {/* Comic speech bubble pointer tail */}
            <div
              className="absolute -bottom-3 left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 border-b-[3px] border-r-[3px] border-[#1e1510] bg-[#fff8ea]"
              aria-hidden="true"
            />
          </div>
        </div>
      )}

      {/* PLAYING HUD */}
      {hud.phase === 'playing' && (
        <>
          <div className="hud-safe-top flex w-full items-start justify-between gap-2.5 sm:gap-3">
            {/* Perimeter Score Cluster */}
            <div className="min-w-0 max-w-[calc(100%-6.75rem)] rounded-xl border border-[#fdf3e3]/15 bg-[#1e1510]/84 px-3 py-2 sm:max-w-none sm:px-4 sm:py-2.5">
              <div className="flex items-baseline gap-1.5 whitespace-nowrap">
                <span className="font-mono-num text-xl font-semibold leading-none text-[#fff6e6] sm:text-3xl">
                  {hud.score.toLocaleString()}
                </span>
                <span className="hidden text-[11px] font-medium text-[#fdf3e3]/70 sm:inline">
                  পয়েন্ট
                </span>
                {hud.multiplier > 1 && (
                  <span className="font-mono-num text-xs font-semibold text-[#ffcf54] sm:text-sm">
                    {hud.multiplier}×
                  </span>
                )}
              </div>
              <div className="mt-1 flex items-center gap-x-1.5 truncate whitespace-nowrap py-0.5 text-[11px] leading-snug text-[#fdf3e3]/78 sm:mt-1.5 sm:gap-x-2 sm:text-xs">
                <span className="font-semibold text-[#ffe0a3]">{hud.roomLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">{hud.distance} মি.</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num inline-flex items-center gap-0.5 text-[#ffcf54]">
                  <Package className="h-3 w-3 shrink-0" aria-hidden="true" />
                  {hud.parcels}
                </span>
                {hud.streak > 0 && (
                  <span className="hidden sm:inline-flex items-center gap-2">
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num text-[#ffcf54]">
                      {hud.streak} কম্বো
                    </span>
                  </span>
                )}
              </div>
              {hud.streak > 0 && (
                <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[#fdf3e3]/15">
                  <div
                    className="h-full bg-[#eba027] transition-[width] duration-75"
                    style={{ width: `${Math.round(hud.streakProgress * 100)}%` }}
                  />
                </div>
              )}
              {/* Ammu close warning bar after a stumble */}
              {hud.ammuClose && (
                <div className="mt-2 border-t border-[#fdf3e3]/12 pt-1.5">
                  <div className="py-0.5 text-[11px] font-bold leading-snug text-[#ff8866]">
                    আম্মু কাছেই!
                  </div>
                  <div className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-[#fdf3e3]/15">
                    <div
                      className="h-full bg-[#e64a3b] transition-[width] duration-75"
                      style={{ width: `${Math.round(hud.ammuDangerPct * 100)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Transient Pickup Banner (desktop inline) */}
            {hud.pickupBanner && (
              <div
                key={hud.pickupBannerKey}
                className="hidden sm:block self-center whitespace-nowrap rounded-xl border border-[#ffcf54]/30 bg-[#1e1510]/88 px-3.5 py-1.5 text-sm font-medium leading-snug text-[#ffcf54]"
              >
                {hud.pickupBanner}
              </div>
            )}

            {/* Right Controls + Active Power-Ups */}
            <div className="flex items-start gap-2">
              {hud.activePowerUps.length > 0 && (
                <div className="hidden sm:flex flex-col gap-1.5 mr-1">
                  {hud.activePowerUps.map((p) => {
                    const pct = Math.max(0, Math.min(100, (p.remaining / p.duration) * 100));
                    return (
                      <div
                        key={p.type}
                        className="flex min-w-[110px] items-center gap-2 rounded-lg bg-[#1e1510]/84 px-2.5 py-1.5 border border-[#fdf3e3]/15"
                      >
                        <PowerUpIcon type={p.type} />
                        <div className="flex-1">
                          <div className="flex items-center justify-between text-[11px] font-medium leading-snug text-[#fff6e6]/90">
                            <span>{powerUpLabel(p.type)}</span>
                            <span className="font-mono-num text-[#fdf3e3]/70">
                              {Math.ceil(p.remaining)} সে.
                            </span>
                          </div>
                          <div className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-[#fdf3e3]/15">
                            <div
                              className={`h-full ${
                                p.type === 'shield'
                                  ? 'bg-[#8be067]'
                                  : p.type === 'magnet'
                                    ? 'bg-[#f57c56]'
                                    : p.type === 'pickle'
                                      ? 'bg-[#ff9436]'
                                      : 'bg-[#ffcf54]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={onToggleMute}
                aria-label={hud.muted ? 'শব্দ চালু করুন' : 'শব্দ বন্ধ করুন'}
                className="pointer-events-auto ui-transition touch-manipulation flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#fdf3e3]/20 bg-[#1e1510]/84 text-[#fdf3e3] active:scale-95 hover:bg-[#2c1f17] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffcf54] sm:h-12 sm:w-12 cursor-pointer"
              >
                {hud.muted ? (
                  <VolumeX className="h-5 w-5 text-[#f57c56]" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-5 w-5 text-[#ffcf54]" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={onTogglePause}
                aria-label="খেলা থামান"
                className="pointer-events-auto ui-transition touch-manipulation flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#fdf3e3]/20 bg-[#1e1510]/84 text-[#fdf3e3] active:scale-95 hover:bg-[#2c1f17] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffcf54] sm:h-12 sm:w-12 cursor-pointer"
              >
                <Pause className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Bottom Perimeter: Sandal Warning, Mobile Toast, Tutorial prompt & Mobile Active Power-Ups */}
          <div className="hud-safe-bottom flex flex-col items-center gap-2">
            {hud.sandalWarningLane !== null && (
              <div className="animate-pulse max-w-full whitespace-nowrap rounded-xl border-2 border-[#ff5a47] bg-[#2a100c]/92 px-4 py-1.5 text-center text-xs font-bold leading-snug text-[#ffd275] shadow-[0_8px_24px_rgba(255,70,50,0.4)] sm:text-sm">
                স্যান্ডেল আসছে ({sandalLaneLabel(hud.sandalWarningLane)}) · পাশ বদলাও বা স্লাইড করো!
              </div>
            )}

            {hud.pickupBanner && (
              <div
                key={`m-${hud.pickupBannerKey}`}
                className="sm:hidden max-w-full truncate whitespace-nowrap rounded-xl border border-[#ffcf54]/35 bg-[#1e1510]/90 px-3.5 py-1.5 text-center text-xs font-semibold leading-snug text-[#ffcf54] shadow-[0_6px_20px_rgba(0,0,0,0.4)]"
              >
                {hud.pickupBanner}
              </div>
            )}

            {hud.tutorialPrompt && (
              <div className="max-w-full truncate whitespace-nowrap rounded-xl border border-[#ffcf54]/35 bg-[#1e1510]/88 px-4 py-2 text-center text-xs font-semibold leading-snug text-[#fff6e6] shadow-[0_8px_24px_rgba(0,0,0,0.45)] sm:text-sm">
                {hud.tutorialPrompt}
              </div>
            )}

            {hud.activePowerUps.length > 0 && (
              <div className="flex sm:hidden flex-wrap items-center justify-center gap-2">
                {hud.activePowerUps.map((p) => {
                  const pct = Math.max(0, Math.min(100, (p.remaining / p.duration) * 100));
                  return (
                    <div
                      key={p.type}
                      className="flex min-w-[104px] shrink-0 flex-col gap-1 whitespace-nowrap rounded-lg border border-[#fdf3e3]/20 bg-[#1e1510]/88 px-2.5 py-1.5 text-xs font-medium leading-snug text-[#fff6e6]"
                    >
                      <div className="flex items-center gap-1.5">
                        <PowerUpIcon type={p.type} />
                        <span>{powerUpLabel(p.type)}</span>
                        <span className="ml-auto font-mono-num text-[#fdf3e3]/80">
                          {Math.ceil(p.remaining)} সে.
                        </span>
                      </div>
                      <div className="h-1 w-full overflow-hidden rounded-full bg-[#fdf3e3]/15">
                        <div
                          className={`h-full ${
                            p.type === 'shield'
                              ? 'bg-[#8be067]'
                              : p.type === 'magnet'
                                ? 'bg-[#f57c56]'
                                : p.type === 'pickle'
                                  ? 'bg-[#ff9436]'
                                  : 'bg-[#ffcf54]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* PAUSE MODAL */}
      {hud.phase === 'paused' && (
        <div className="hud-safe-inset pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#18100b]/68">
          <div className="hud-scroll-y max-h-full w-full max-w-xs overflow-y-auto rounded-2xl border border-[#fdf3e3]/18 bg-[#231812] p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.55)] sm:p-7">
            <h2 className="font-display py-0.5 text-3xl font-bold leading-snug text-[#fff6e6]">
              বিরতি
            </h2>
            <p className="mt-1 whitespace-nowrap text-sm text-[#fdf3e3]/78">
              <span className="font-mono-num">{hud.score.toLocaleString()}</span> পয়েন্ট ·{' '}
              <span className="font-mono-num">{hud.distance}</span> মি.
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onTogglePause}
                className="ui-transition touch-manipulation inline-flex min-h-[48px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#eba027] px-5 py-2.5 text-sm font-bold leading-snug text-[#1e1510] active:scale-[0.98] hover:bg-[#f5b444] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff6e6] cursor-pointer"
              >
                <Play className="h-4 w-4 shrink-0 fill-current" aria-hidden="true" />
                <span>আবার চলো</span>
              </button>

              <button
                type="button"
                onClick={onStart}
                className="ui-transition touch-manipulation inline-flex min-h-[48px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#fdf3e3]/20 bg-[#2e2018] px-5 py-2.5 text-sm font-medium leading-snug text-[#fff6e6] active:scale-[0.98] hover:bg-[#3a281e] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>নতুন শুরু</span>
              </button>

              <button
                type="button"
                onClick={onToggleMute}
                className="ui-transition touch-manipulation inline-flex min-h-[48px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#fdf3e3]/15 bg-transparent px-5 py-2.5 text-sm font-medium leading-snug text-[#fdf3e3]/88 active:scale-[0.98] hover:bg-[#2e2018] cursor-pointer"
              >
                {hud.muted ? (
                  <>
                    <VolumeX className="h-4 w-4 shrink-0 text-[#f57c56]" aria-hidden="true" />
                    <span>শব্দ বন্ধ</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-4 w-4 shrink-0 text-[#ffcf54]" aria-hidden="true" />
                    <span>শব্দ চালু</span>
                  </>
                )}
              </button>

              <div className="mt-2 border-t border-[#fdf3e3]/12 pt-3 text-left">
                <div className="flex items-center justify-between gap-2 text-xs text-[#fdf3e3]/78">
                  <span className="font-semibold text-[#fff6e6]">গ্রাফিক্স</span>
                  {hud.activeQuality !== hud.quality && (
                    <span className="whitespace-nowrap text-[11px] text-[#ffcf54]">
                      অটো: {qualityLabel(hud.activeQuality)}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {(['low', 'medium', 'high'] as QualityLevel[]).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => onSetQuality(q)}
                      className={`touch-manipulation min-h-[42px] whitespace-nowrap rounded-lg px-1 text-xs font-semibold leading-snug ui-transition cursor-pointer ${
                        hud.quality === q
                          ? 'bg-[#eba027] text-[#1e1510]'
                          : 'border border-[#fdf3e3]/15 bg-[#2e2018] text-[#fdf3e3]/85 hover:bg-[#3a281e]'
                      }`}
                    >
                      {qualityLabel(q)}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={onGoToTitle}
                className="touch-manipulation mt-1 inline-flex min-h-[44px] w-full items-center justify-center whitespace-nowrap text-sm font-medium text-[#fdf3e3]/70 hover:text-[#fff6e6] cursor-pointer"
              >
                মূল মেনু
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER — Anchored to bottom so you clearly see Ammu scolding Farhan above! */}
      {hud.phase === 'gameover' && drawer === 'none' && (
        <div
          className="hud-safe-bottom pointer-events-auto fixed inset-x-0 bottom-0 z-30 flex justify-center pt-10"
          style={{
            background:
              'linear-gradient(0deg, rgba(24,15,10,0.84) 0%, rgba(24,15,10,0.22) 70%, rgba(24,15,10,0) 100%)',
          }}
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#fdf3e3]/22 bg-[#231812]/96 p-4 text-center shadow-[0_24px_60px_rgba(0,0,0,0.62)] sm:p-5">
            <p className="text-balance py-0.5 text-xs font-medium leading-snug text-[#ff9f7d]">
              {formatReason(hud.deathReason)}
            </p>
            <h2 className="mt-0.5 font-display whitespace-nowrap py-0.5 text-3xl font-bold leading-[1.28] text-[#ffcf54]">
              ধরা পড়েছ!
            </h2>

            <div className="mt-2.5 flex items-baseline justify-center gap-2.5">
              <span className="font-mono-num text-4xl font-semibold leading-none text-[#fff6e6]">
                {hud.score.toLocaleString()}
              </span>
              {hud.isNewBest && (
                <span className="whitespace-nowrap text-xs font-bold text-[#8be067]">
                  নতুন সেরা!
                </span>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 text-xs text-[#fdf3e3]/78">
              <span className="whitespace-nowrap">
                সেরা{' '}
                <span className="font-mono-num text-[#fff6e6]">
                  {hud.bestScore.toLocaleString()}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap text-[#fff6e6]">
                <span className="font-mono-num">{hud.distance}</span> মি.
              </span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap text-[#ffcf54]">
                <span className="font-mono-num">{hud.parcels}</span> পার্সেল
              </span>
            </div>

            {hud.completedInRun > 0 && (
              <p className="mt-1.5 py-0.5 text-xs font-semibold leading-snug text-[#8be067]">
                {hud.completedInRun}টি মিশন শেষ!
              </p>
            )}

            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={onStart}
                className="ui-transition touch-manipulation inline-flex min-h-[50px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#eba027] px-6 py-3 text-base font-bold leading-snug text-[#1e1510] active:scale-[0.98] hover:bg-[#f5b444] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff6e6] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>আবার খেলো</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDrawer(hud.completedInRun > 0 ? 'missions' : 'outfits')}
                  className="ui-transition touch-manipulation inline-flex min-h-[48px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#fdf3e3]/20 bg-[#2e2018] px-2.5 text-xs font-semibold leading-snug text-[#fff6e6] active:scale-[0.98] hover:bg-[#3a281e] sm:px-3 cursor-pointer"
                >
                  <Shirt className="h-3.5 w-3.5 shrink-0 text-[#ffcf54]" aria-hidden="true" />
                  <span>
                    পোশাক<span className="hidden sm:inline"> ও মিশন</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onGoToTitle}
                  className="ui-transition touch-manipulation inline-flex min-h-[48px] items-center justify-center whitespace-nowrap rounded-xl border border-[#fdf3e3]/15 bg-transparent px-2.5 text-xs font-medium leading-snug text-[#fdf3e3]/85 active:scale-[0.98] hover:bg-[#2e2018] sm:px-3 cursor-pointer"
                >
                  মূল মেনু
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* OUTFITS & MISSIONS DRAWER (side-aligned on wide screens so Farhan stays visible!) */}
      {(hud.phase === 'title' || hud.phase === 'gameover') && drawer !== 'none' && (
        <div
          className={`hud-safe-drawer pointer-events-auto fixed inset-0 z-40 flex items-end justify-center sm:items-center sm:justify-end sm:p-8 ${
            hud.phase === 'gameover' ? 'bg-[#18100b]/68' : 'bg-[#18100b]/36 sm:bg-transparent'
          }`}
          onClick={() => setDrawer('none')}
        >
          <div
            className="flex max-h-[82dvh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[#fdf3e3]/20 bg-[#231812]/96 text-[#fff6e6] shadow-[0_24px_60px_rgba(0,0,0,0.6)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#fdf3e3]/12 px-4 py-3.5 sm:px-5 sm:py-4">
              <div className="min-w-0">
                <h2 className="font-display truncate py-0.5 text-xl font-bold leading-snug text-[#fff6e6] sm:text-2xl">
                  {drawer === 'settings' ? 'গ্রাফিক্স মান' : 'ফারহানের পোশাক'}
                </h2>
                <div className="mt-1 flex items-center gap-1.5 whitespace-nowrap text-xs text-[#fdf3e3]/78">
                  {drawer === 'settings' ? (
                    <span>
                      চালু মান:{' '}
                      <span className="font-semibold text-[#ffcf54]">
                        {qualityLabel(hud.activeQuality)}
                      </span>
                    </span>
                  ) : (
                    <>
                      <Package className="h-3.5 w-3.5 shrink-0 text-[#ffcf54]" aria-hidden="true" />
                      <span className="font-mono-num font-semibold text-[#ffcf54]">
                        {hud.bankParcels.toLocaleString()}
                      </span>
                      <span>পার্সেল জমা</span>
                    </>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawer('none')}
                aria-label="বন্ধ করুন"
                className="touch-manipulation flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#fdf3e3]/15 bg-[#2e2018] text-[#fdf3e3] active:scale-95 hover:bg-[#3a281e] cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1 border-b border-[#fdf3e3]/12 bg-[#1b120d] p-1.5">
              <button
                type="button"
                onClick={() => setDrawer('outfits')}
                className={`touch-manipulation min-h-[44px] whitespace-nowrap rounded-lg px-1.5 text-xs font-semibold leading-snug ui-transition sm:text-sm cursor-pointer ${
                  drawer === 'outfits'
                    ? 'bg-[#eba027] text-[#1e1510]'
                    : 'text-[#fdf3e3]/78 hover:bg-[#2a1d16] hover:text-[#fff6e6]'
                }`}
              >
                পোশাক
              </button>
              <button
                type="button"
                onClick={() => setDrawer('missions')}
                className={`touch-manipulation min-h-[44px] whitespace-nowrap rounded-lg px-1.5 text-xs font-semibold leading-snug ui-transition sm:text-sm cursor-pointer ${
                  drawer === 'missions'
                    ? 'bg-[#eba027] text-[#1e1510]'
                    : 'text-[#fdf3e3]/78 hover:bg-[#2a1d16] hover:text-[#fff6e6]'
                }`}
              >
                মিশন{pendingMissionCount > 0 ? ` (${pendingMissionCount})` : ''}
              </button>
              <button
                type="button"
                onClick={() => setDrawer('settings')}
                className={`touch-manipulation min-h-[44px] whitespace-nowrap rounded-lg px-1.5 text-xs font-semibold leading-snug ui-transition sm:text-sm cursor-pointer ${
                  drawer === 'settings'
                    ? 'bg-[#eba027] text-[#1e1510]'
                    : 'text-[#fdf3e3]/78 hover:bg-[#2a1d16] hover:text-[#fff6e6]'
                }`}
              >
                গ্রাফিক্স
              </button>
            </div>

            <div className="hud-scroll-y overflow-y-auto p-4 sm:p-5">
              {drawer === 'outfits' && (
                <div className="flex flex-col gap-3">
                  {COURIER_OUTFITS.map((outfit) => {
                    const unlocked = hud.unlockedOutfits.includes(outfit.id);
                    const equipped = hud.equippedOutfit === outfit.id;
                    const canAfford = hud.bankParcels >= outfit.cost;

                    return (
                      <div
                        key={outfit.id}
                        className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 sm:px-4 ${
                          equipped
                            ? 'border-[#ffcf54]/60 bg-[#302218]'
                            : 'border-[#fdf3e3]/14 bg-[#1c130e]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md border border-[#fdf3e3]/25"
                            aria-hidden="true"
                          >
                            <div
                              className="absolute inset-0"
                              style={{ backgroundColor: outfit.swatchPrimary }}
                            />
                            <div
                              className="absolute inset-x-0 bottom-0 h-3.5"
                              style={{ backgroundColor: outfit.swatchAccent }}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="truncate py-0.5 text-sm font-semibold leading-snug text-[#fff6e6]">
                              {outfit.name}
                            </div>
                            <div className="whitespace-nowrap text-xs text-[#fdf3e3]/68">
                              {equipped
                                ? 'পরা আছে'
                                : unlocked
                                  ? 'সংগ্রহে আছে'
                                  : `${outfit.cost} পার্সেল`}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onBuyOrEquipOutfit(outfit.id)}
                          disabled={equipped || (!unlocked && !canAfford)}
                          className={`ui-transition touch-manipulation inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 text-xs font-bold leading-snug ${
                            equipped
                              ? 'border border-[#ffcf54]/40 bg-[#ffcf54]/14 text-[#ffcf54] cursor-default'
                              : unlocked
                                ? 'bg-[#fdf3e3] text-[#1e1510] hover:bg-[#ffcf54] cursor-pointer'
                                : canAfford
                                  ? 'bg-[#eba027] text-[#1e1510] hover:bg-[#f5b444] cursor-pointer'
                                  : 'border border-[#fdf3e3]/12 bg-[#2a1f18] text-[#fdf3e3]/40 cursor-not-allowed'
                          }`}
                        >
                          {equipped ? (
                            <>
                              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>পরা আছে</span>
                            </>
                          ) : unlocked ? (
                            <span>পরো</span>
                          ) : (
                            <span>
                              খোলো · <span className="font-mono-num">{outfit.cost}</span>
                            </span>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {drawer === 'missions' && (
                <div className="flex flex-col gap-2.5">
                  {hud.missions.map((mission) => {
                    const pct = Math.max(
                      0,
                      Math.min(100, (mission.progress / mission.target) * 100),
                    );
                    return (
                      <div
                        key={mission.id}
                        className={`rounded-xl border px-4 py-3 ${
                          mission.completed
                            ? 'border-[#8be067]/35 bg-[#1d2318]'
                            : 'border-[#fdf3e3]/14 bg-[#1c130e]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <span
                            className={`py-0.5 text-sm font-medium leading-snug ${
                              mission.completed ? 'text-[#c9f0b3]' : 'text-[#fff6e6]'
                            }`}
                          >
                            {mission.label}
                          </span>
                          <span className="shrink-0 whitespace-nowrap font-mono-num text-xs font-semibold text-[#ffcf54]">
                            {mission.completed ? (
                              <span className="inline-flex items-center gap-1 font-sans text-[#8be067]">
                                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                সম্পন্ন
                              </span>
                            ) : (
                              `+${mission.reward}`
                            )}
                          </span>
                        </div>

                        <div className="mt-2 flex items-center gap-3">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#fdf3e3]/14">
                            <div
                              className={`h-full transition-[width] duration-200 ${
                                mission.completed ? 'bg-[#8be067]' : 'bg-[#eba027]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="font-mono-num text-xs text-[#fdf3e3]/72">
                            {mission.progress}/{mission.target}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              {drawer === 'settings' && (
                <div className="flex flex-col gap-4">
                  {/* Quality Settings */}
                  <div className="rounded-xl border border-[#fdf3e3]/14 bg-[#1c130e] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="py-0.5 text-sm font-semibold leading-snug text-[#fff6e6]">
                        গ্রাফিক্স মান
                      </span>
                      {hud.activeQuality !== hud.quality && (
                        <span className="whitespace-nowrap text-xs font-medium text-[#ffcf54]">
                          অটো: {qualityLabel(hud.activeQuality)}
                        </span>
                      )}
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      {(['low', 'medium', 'high'] as QualityLevel[]).map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => onSetQuality(q)}
                          className={`touch-manipulation min-h-[44px] whitespace-nowrap rounded-lg px-2 text-sm font-semibold leading-snug ui-transition cursor-pointer ${
                            hud.quality === q
                              ? 'bg-[#eba027] text-[#1e1510]'
                              : 'border border-[#fdf3e3]/16 bg-[#2a1d16] text-[#fdf3e3]/85 hover:bg-[#3a281e]'
                          }`}
                        >
                          {qualityLabel(q)}
                        </button>
                      ))}
                    </div>
                    <label className="mt-3 flex min-h-[46px] cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#fdf3e3]/10 bg-[#241913] px-3 text-xs leading-snug text-[#fdf3e3]/85">
                      <span>FPS কমলে অটো কমাবে</span>
                      <input
                        type="checkbox"
                        checked={hud.autoQuality}
                        onChange={(e) => onSetAutoQuality(e.target.checked)}
                        className="h-4 w-4 shrink-0 accent-[#eba027] cursor-pointer"
                      />
                    </label>
                  </div>

                  <PWAInstallButton />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


