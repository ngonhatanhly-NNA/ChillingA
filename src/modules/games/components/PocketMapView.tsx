import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Cookie,
  Footprints,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { PocketMapCanvasEngine } from '../pocket_map/PocketMapCanvasEngine';
import { CREATURE_PIXEL_SPRITES } from '../pocket_map/creatureSprites';
import {
  CREATURE_DEX,
  TREASURE_CHESTS,
  createInitialPocketMapState,
  getCreatureById,
  getEffectiveCatchRate,
} from '../pocket_map/pocketMapLogic';
import type { PocketMapState } from '../pocket_map/pocketMapTypes';

interface CreaturePixelIconProps {
  creatureId: string;
  caught: boolean;
  size?: number;
}

function CreaturePixelIcon({
  creatureId,
  caught,
  size = 32,
}: CreaturePixelIconProps) {
  const sprite = CREATURE_PIXEL_SPRITES[creatureId];
  if (!sprite) {
    return null;
  }
  const rows = sprite.matrix.length;
  const cols = sprite.matrix[0]?.length ?? 8;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${cols} ${rows}`}
      aria-hidden="true"
      className="shrink-0"
    >
      {sprite.matrix.map((rowStr, r) =>
        rowStr.split('').map((ch, c) => {
          const fill = sprite.palette[ch];
          if (ch === '.' || !fill) {
            return null;
          }
          return (
            <rect
              key={`${r}-${c}`}
              x={c}
              y={r}
              width={1}
              height={1}
              fill={caught ? fill : '#1e293b'}
            />
          );
        }),
      )}
    </svg>
  );
}

interface PocketMapViewProps {
  storageKey?: string;
  rng?: () => number;
}

export function PocketMapView({ storageKey, rng }: PocketMapViewProps = {}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<PocketMapCanvasEngine | null>(null);

  const [mapState, setMapState] = useState<PocketMapState>(() =>
    createInitialPocketMapState(),
  );
  const [selectedDexId, setSelectedDexId] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const engine = new PocketMapCanvasEngine(canvas, {
      storageKey,
      rng,
      onStateChange: (nextState) => setMapState(nextState),
    });
    engineRef.current = engine;
    engine.start();

    return () => {
      engine.stop();
      engineRef.current = null;
    };
  }, [storageKey, rng]);

  const activeCreature = mapState.activeEncounter
    ? getCreatureById(mapState.activeEncounter.creatureId)
    : null;

  const hpRatio = mapState.activeEncounter
    ? mapState.activeEncounter.hp / mapState.activeEncounter.maxHp
    : 1;

  const effectiveRate =
    activeCreature && mapState.activeEncounter
      ? Math.round(
          getEffectiveCatchRate(
            activeCreature,
            mapState.activeEncounter.berryBoosted,
            mapState.activeEncounter.attempts,
            hpRatio,
          ) * 100,
        )
      : 0;

  const discoveredCount = Object.keys(mapState.collection).length;
  const selectedDexCreature = selectedDexId
    ? getCreatureById(selectedDexId)
    : null;
  const selectedDexCaught =
    selectedDexId !== null && Boolean(mapState.collection[selectedDexId]);

  return (
    <div className="space-y-4">
      {/* Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/8 bg-[#151a24] p-4">
        <div>
          <h3 className="text-base font-bold text-slate-100">
            Thung lũng Pocket · Khám phá Đa Sinh Thái
          </h3>
          <p className="text-xs text-slate-400">
            Di chuyển bằng <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-[10px]">WASD</kbd> /{' '}
            <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-[10px]">Mũi tên</kbd>, nhặt rương kho báu &amp; sưu tập 10 loài pixel-art.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/30 bg-sky-400/12 px-3 py-1.5 font-semibold text-sky-200">
            <Footprints className="h-4 w-4" />
            <span data-testid="pocket-steps">{mapState.stepsCount} bước</span>
          </div>
          <div
            data-testid="pocket-bag"
            className="inline-flex items-center gap-2 rounded-xl border border-amber-400/25 bg-amber-400/10 px-3 py-1.5 text-amber-200"
          >
            <span>
              Bóng: {mapState.bag.orbs} · Bánh: {mapState.bag.treats}
            </span>
          </div>
          <div
            data-testid="pocket-dex-count"
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 font-semibold text-emerald-200"
          >
            <BookOpen className="h-4 w-4" />
            <span>
              Bộ sưu tập: {discoveredCount}/{CREATURE_DEX.length}
            </span>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 font-mono text-[11px] text-slate-300">
            Rương: {mapState.openedChestIds.length}/{TREASURE_CHESTS.length}
          </div>
        </div>
      </div>

      {/* Main Grid: Canvas + Pokédex Sidebar */}
      <div className="grid items-start gap-4 xl:grid-cols-[1fr_330px]">
        <div className="space-y-3 rounded-2xl border border-white/8 bg-[#151a24] p-4">
          <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0d1915]">
            <canvas
              ref={canvasRef}
              aria-label="Bản đồ Pocket Map"
              className="block aspect-[640/440] w-full"
            />
          </div>

          {activeCreature && mapState.activeEncounter ? (
            <div
              data-testid="pocket-encounter-panel"
              className="rounded-xl border border-amber-400/35 bg-gradient-to-r from-amber-400/10 via-[#141a24] to-sky-400/10 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-[#0e141d]">
                    <CreaturePixelIcon
                      creatureId={activeCreature.id}
                      caught={true}
                      size={36}
                    />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-100">
                        {activeCreature.name}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          activeCreature.rarity === 'Huyền thoại'
                            ? 'bg-purple-500/25 text-purple-200'
                            : activeCreature.rarity === 'Hiếm'
                              ? 'bg-sky-500/25 text-sky-200'
                              : 'bg-emerald-500/20 text-emerald-200'
                        }`}
                      >
                        {activeCreature.rarity} · Hệ {activeCreature.element}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-300">
                      {activeCreature.description}
                    </p>
                  </div>
                </div>

                <div className="min-w-36 space-y-1 text-right">
                  <div className="text-[11px] text-slate-300">
                    HP hoang dã:{' '}
                    <strong>
                      {mapState.activeEncounter.hp}/
                      {mapState.activeEncounter.maxHp}
                    </strong>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-emerald-400 transition-all"
                      style={{ width: `${Math.round(hpRatio * 100)}%` }}
                    />
                  </div>
                  <div className="text-[11px] font-semibold text-amber-200">
                    Cơ hội bắt: {effectiveRate}%
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => engineRef.current?.catchCreature()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Ném bóng bắt
                </button>
                <button
                  type="button"
                  disabled={
                    mapState.activeEncounter.berryBoosted ||
                    mapState.bag.treats <= 0
                  }
                  onClick={() => engineRef.current?.feedBerry()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/30 bg-rose-400/12 px-3 py-1.5 text-xs font-medium text-rose-200 transition hover:bg-rose-400/20 disabled:opacity-45"
                >
                  <Cookie className="h-3.5 w-3.5" />
                  Cho ăn bánh (+30%) [{mapState.bag.treats}]
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.flee()}
                  className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/10"
                >
                  Bỏ qua
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/6 bg-[#10151d] px-3.5 py-2.5">
              <p
                data-testid="pocket-message"
                className="min-w-0 flex-1 text-xs text-slate-200"
              >
                {mapState.lastMessage}
              </p>

              <div
                aria-label="Phím điều hướng Pocket Map"
                className="flex items-center gap-1.5"
              >
                <button
                  type="button"
                  aria-label="Đi sang trái"
                  onClick={() => engineRef.current?.step('left')}
                  className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-200 hover:bg-white/12"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                </button>
                <div className="flex flex-col gap-1">
                  <button
                    type="button"
                    aria-label="Đi lên"
                    onClick={() => engineRef.current?.step('up')}
                    className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-200 hover:bg-white/12"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Đi xuống"
                    onClick={() => engineRef.current?.step('down')}
                    className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-200 hover:bg-white/12"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  aria-label="Đi sang phải"
                  onClick={() => engineRef.current?.step('right')}
                  className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-200 hover:bg-white/12"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Mini Pokédex Sidebar */}
        <aside className="space-y-3 rounded-2xl border border-white/8 bg-[#151a24] p-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
                Pokédex Mini ({discoveredCount}/{CREATURE_DEX.length})
              </h4>
              <p className="text-[11px] text-slate-500">
                Chọn sinh vật để xem chi tiết
              </p>
            </div>
            <button
              type="button"
              onClick={() => engineRef.current?.resetProgress()}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] text-slate-300 hover:bg-white/10"
            >
              <RotateCcw className="h-3 w-3" />
              Đặt lại
            </button>
          </div>

          {selectedDexCreature && (
            <div className="rounded-xl border border-sky-400/25 bg-[#101622] p-3 text-xs">
              <div className="flex items-center gap-2.5">
                <CreaturePixelIcon
                  creatureId={selectedDexCreature.id}
                  caught={selectedDexCaught}
                  size={34}
                />
                <div>
                  <div className="font-semibold text-slate-100">
                    {selectedDexCaught
                      ? selectedDexCreature.name
                      : '??? (Chưa bắt được)'}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {selectedDexCreature.rarity} · Hệ{' '}
                    {selectedDexCreature.element}
                  </div>
                </div>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-300">
                {selectedDexCaught
                  ? selectedDexCreature.description
                  : `Sinh sống chủ yếu tại vùng ${
                      selectedDexCreature.habitat === 'forest'
                        ? 'Rừng thông'
                        : selectedDexCreature.habitat === 'lake'
                          ? 'Bờ hồ'
                          : 'Bãi cỏ'
                    }.`}
              </p>
            </div>
          )}

          <ul className="max-h-96 space-y-1.5 overflow-y-auto pr-1">
            {CREATURE_DEX.map((creature) => {
              const entry = mapState.collection[creature.id];
              const caught = Boolean(entry);
              const selected = selectedDexId === creature.id;
              return (
                <li key={creature.id}>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedDexId((prev) =>
                        prev === creature.id ? null : creature.id,
                      )
                    }
                    className={`flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left text-xs transition ${
                      selected
                        ? 'border-sky-400/45 bg-sky-400/10'
                        : caught
                          ? 'border-emerald-400/25 bg-emerald-400/[0.06]'
                          : 'border-white/6 bg-[#10151d] opacity-75'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <CreaturePixelIcon
                        creatureId={creature.id}
                        caught={caught}
                        size={26}
                      />
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-slate-100">
                          {caught ? creature.name : '??? (Chưa gặp)'}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {creature.rarity} · Hệ {creature.element}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-md bg-white/6 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                      {entry ? `x${entry.caughtCount}` : '—'}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>
    </div>
  );
}
