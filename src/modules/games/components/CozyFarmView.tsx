import { useEffect, useRef, useState } from 'react';
import {
  Award,
  CloudRain,
  Coins,
  Droplets,
  Expand,
  Hammer,
  Info,
  Lock,
  Package,
  RotateCcw,
  Scissors,
  Shovel,
  Sparkles,
  Sprout,
  Sun,
  Trash2,
  Wand2,
} from 'lucide-react';
import { FarmCanvasEngine } from '../farm/FarmCanvasEngine';
import {
  BUILDING_CATALOG,
  BUILDING_ORDER,
  CROP_CATALOG,
  CROP_ORDER,
  LARGE_WATERING_CAN_COST,
  createInitialFarmState,
  getLandExpansionCost,
  getStorageSellMultiplier,
} from '../farm/farmLogic';
import { STORY_CHAPTERS, getActiveQuest } from '../farm/farmStory';
import type {
  BuildingType,
  CropType,
  FarmState,
  FarmTool,
} from '../farm/farmTypes';

const TOOL_ITEMS: Array<{
  id: FarmTool;
  label: string;
  hint: string;
  icon: typeof Sprout;
  activeClass: string;
}> = [
  {
    id: 'smart',
    label: 'Smart Click',
    hint: 'Tự động: Dọn -> Xới -> Gieo -> Tưới -> Thu',
    icon: Wand2,
    activeClass: 'border-amber-400/55 bg-amber-400/20 text-amber-200',
  },
  {
    id: 'till',
    label: 'Cuốc đất',
    hint: 'Xới đất chưa canh tác',
    icon: Shovel,
    activeClass: 'border-orange-400/50 bg-orange-400/18 text-orange-200',
  },
  {
    id: 'plant',
    label: 'Gieo hạt',
    hint: 'Gieo hạt giống đã chọn',
    icon: Sprout,
    activeClass: 'border-emerald-400/50 bg-emerald-400/18 text-emerald-200',
  },
  {
    id: 'water',
    label: 'Tưới nước',
    hint: 'Tưới ẩm giúp cây lớn',
    icon: Droplets,
    activeClass: 'border-sky-400/50 bg-sky-400/18 text-sky-200',
  },
  {
    id: 'harvest',
    label: 'Thu hoạch',
    hint: 'Thu cây chín / trứng / len',
    icon: Scissors,
    activeClass: 'border-yellow-400/50 bg-yellow-400/18 text-yellow-200',
  },
  {
    id: 'demolish',
    label: 'Tháo dỡ',
    hint: 'Gỡ công trình (hoàn 50% xu)',
    icon: Trash2,
    activeClass: 'border-rose-400/50 bg-rose-400/18 text-rose-200',
  },
];

interface CozyFarmViewProps {
  storageKey?: string;
}

export function CozyFarmView({ storageKey }: CozyFarmViewProps = {}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<FarmCanvasEngine | null>(null);

  const [farmState, setFarmState] = useState<FarmState>(() =>
    createInitialFarmState(),
  );
  const [feedback, setFeedback] = useState<string>(
    'Bật Smart Click hoặc chọn công cụ rồi click lên ô đất để bắt đầu khôi phục nông trại!',
  );
  const [hoverHint, setHoverHint] = useState<string | null>(null);
  const [shopTab, setShopTab] = useState<'seeds' | 'buildings'>('seeds');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const engine = new FarmCanvasEngine(canvas, {
      storageKey,
      onStateChange: (nextState) => setFarmState(nextState),
      onFeedback: (msg) => setFeedback(msg),
      onHoverHint: (hint) => setHoverHint(hint),
    });
    engineRef.current = engine;
    engine.start();

    return () => {
      engine.stop();
      engineRef.current = null;
    };
  }, [storageKey]);

  const matureCount = farmState.plots.filter(
    (plot) => plot.stage === 'mature',
  ).length;
  const activeCount = farmState.plots.filter(
    (plot) => plot.crop !== null,
  ).length;
  const orderCrop = CROP_CATALOG[farmState.dailyOrder.crop];
  const expansionCost = getLandExpansionCost(farmState.rows);
  const chapterMeta = STORY_CHAPTERS[farmState.story.chapter];
  const activeQuest = getActiveQuest(farmState.story);
  const sellBonusPercent = Math.round(
    (getStorageSellMultiplier(farmState) - 1) * 100,
  );

  return (
    <div className="space-y-4">
      {/* Top Story & Quest HUD */}
      <div className="grid gap-3 lg:grid-cols-[1.2fr_1fr]">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/8 bg-[#151a24] p-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                data-testid="farm-chapter"
                className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200"
              >
                <Award className="h-3 w-3" />
                {chapterMeta.name}
              </span>
              <span className="rounded-full bg-white/8 px-2 py-0.5 text-[11px] text-slate-300">
                Cấp {farmState.story.level} · {farmState.story.exp} EXP
              </span>
            </div>
            <h3 className="mt-1.5 text-base font-bold text-slate-100">
              Nông trại thư giãn · Stardew Style
            </h3>
            <p className="text-xs text-slate-400">{chapterMeta.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div
              data-testid="farm-weather"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 font-medium ${
                farmState.weather === 'rainy'
                  ? 'border-sky-400/35 bg-sky-400/12 text-sky-200'
                  : 'border-amber-400/25 bg-amber-400/10 text-amber-200'
              }`}
            >
              {farmState.weather === 'rainy' ? (
                <>
                  <CloudRain className="h-3.5 w-3.5" />
                  <span>Mưa (Tự tưới)</span>
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5" />
                  <span>Nắng ấm</span>
                </>
              )}
            </div>
            <div
              data-testid="farm-coins"
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-400/12 px-3 py-1.5 font-semibold text-amber-200"
            >
              <Coins className="h-4 w-4 text-amber-300" />
              <span>{farmState.coins} xu</span>
            </div>
          </div>
        </div>

        {/* Active Story Quest Box */}
        <div
          data-testid="farm-quest-card"
          className="flex flex-col justify-between rounded-2xl border border-amber-400/25 bg-gradient-to-br from-amber-400/[0.08] via-[#151a24] to-[#12161f] p-4"
        >
          {activeQuest ? (
            <>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold tracking-wider text-amber-300 uppercase">
                    Nhiệm vụ cốt truyện
                  </span>
                  <h4 className="text-sm font-bold text-slate-100">
                    {activeQuest.title}
                  </h4>
                  <p className="mt-0.5 text-xs text-slate-300">
                    {activeQuest.description}
                  </p>
                </div>
                <span className="shrink-0 rounded-lg bg-amber-400/20 px-2 py-1 font-mono text-[11px] font-semibold text-amber-200">
                  {farmState.story.questProgress}/{activeQuest.targetCount}
                </span>
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-3">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-amber-400 transition-all"
                    style={{
                      width: `${Math.min(100, Math.round((farmState.story.questProgress / activeQuest.targetCount) * 100))}%`,
                    }}
                  />
                </div>
                <span className="text-[11px] text-emerald-300">
                  Thưởng: +{activeQuest.rewardCoins} xu · +
                  {activeQuest.rewardExp} EXP
                </span>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-semibold text-emerald-300 uppercase">
                  Hoàn thành toàn bộ Chương 1–3
                </span>
                <p className="mt-0.5 text-sm font-bold text-slate-100">
                  Nông trại Huyền thoại mùa màng!
                </p>
                <p className="text-xs text-slate-400">
                  Tự do mở rộng, hoàn thành đơn hàng nhanh &amp; trang trí theo ý thích.
                </p>
              </div>
              <Sparkles className="h-6 w-6 text-amber-300" />
            </div>
          )}
        </div>
      </div>

      {/* Main layout: Canvas + Side Controls */}
      <div className="grid items-start gap-4 xl:grid-cols-[1fr_340px]">
        <div className="space-y-3 rounded-2xl border border-white/8 bg-[#151a24] p-4">
          <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#11211b]">
            <canvas
              ref={canvasRef}
              aria-label="Sân nông trại Cozy Farm"
              className="block aspect-[740/500] w-full cursor-pointer touch-none"
            />

            {/* Stardew-style bottom dialog for Intro / Quest / Chapter celebrations */}
            {farmState.story.pendingModal && (
              <div
                role="dialog"
                aria-label={farmState.story.pendingModal.title}
                data-testid="farm-story-modal"
                className="absolute inset-x-3 bottom-3 rounded-2xl border border-amber-300/45 bg-[#121722]/95 p-4 shadow-2xl shadow-black/60 backdrop-blur-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <h4 className="text-sm font-bold text-amber-200">
                      {farmState.story.pendingModal.title}
                    </h4>
                    <p className="text-xs leading-relaxed text-slate-200">
                      {farmState.story.pendingModal.body}
                    </p>
                    {farmState.story.pendingModal.rewardText && (
                      <p className="text-[11px] font-medium text-emerald-300">
                        {farmState.story.pendingModal.rewardText}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.closeStoryModal()}
                    className="shrink-0 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
                  >
                    {farmState.story.pendingModal.kind === 'intro'
                      ? 'Bắt đầu khôi phục!'
                      : 'Tuyệt vời!'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 1-Line Contextual Hover Guide & Action Toast */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/6 bg-[#10151d] px-3.5 py-2.5 text-xs">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <Info className="h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span
                data-testid={hoverHint ? 'farm-hover-hint' : 'farm-feedback'}
                className={
                  hoverHint ? 'text-amber-100' : 'text-slate-200'
                }
              >
                {hoverHint ?? feedback}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => engineRef.current?.waterAll()}
                className="inline-flex items-center gap-1 rounded-lg border border-sky-400/30 bg-sky-400/12 px-2.5 py-1 text-[11px] font-medium text-sky-200 hover:bg-sky-400/20"
              >
                <Droplets className="h-3.5 w-3.5" />
                Tưới tất cả
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.harvestAll()}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-400/30 bg-amber-400/12 px-2.5 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-400/20"
              >
                <Scissors className="h-3.5 w-3.5" />
                Thu hoạch hết
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.resetFarm()}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-white/10"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Làm mới
              </button>
            </div>
          </div>

          {/* Mini stats bar */}
          <div className="flex flex-wrap items-center gap-3 px-1 text-[11px] text-slate-400">
            <span>
              Đang trồng: <strong className="text-slate-200">{activeCount}/{farmState.plots.length}</strong>
            </span>
            <span>·</span>
            <span>
              Chín: <strong className="text-amber-300">{matureCount}</strong>
            </span>
            <span>·</span>
            <span>
              Trứng: <strong className="text-slate-200">{farmState.animalInventory.egg}</strong> · Len:{' '}
              <strong className="text-slate-200">{farmState.animalInventory.wool}</strong>
            </span>
            {sellBonusPercent > 0 && (
              <>
                <span>·</span>
                <span className="text-emerald-300">
                  Kho chứa: +{sellBonusPercent}% giá bán
                </span>
              </>
            )}
          </div>
        </div>

        {/* Right Side Panel: Tools, Seeds / Buildings Shop, Daily Order & Land Upgrades */}
        <aside className="space-y-4 rounded-2xl border border-white/8 bg-[#151a24] p-4">
          {/* Tools Grid (Smart Click + Manual Tools) */}
          <div>
            <h4 className="mb-2 text-xs font-semibold tracking-wider text-slate-400 uppercase">
              Thao tác {farmState.wateringTier >= 2 ? '· Bình tưới 3 ô' : ''}
            </h4>
            <div className="grid grid-cols-3 gap-1.5">
              {TOOL_ITEMS.map((tool) => {
                const Icon = tool.icon;
                const active = farmState.selectedTool === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    aria-pressed={active}
                    onMouseEnter={() => setHoverHint(tool.hint)}
                    onMouseLeave={() => setHoverHint(null)}
                    onClick={() => engineRef.current?.setTool(tool.id)}
                    className={`flex flex-col items-center gap-1 rounded-xl border px-1.5 py-2 text-center transition ${
                      active
                        ? tool.activeClass
                        : 'border-white/8 bg-[#10151d] text-slate-300 hover:border-white/15'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span className="text-[11px] font-semibold leading-tight">
                      {tool.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Seeds / Buildings Tab Switcher */}
          <div>
            <div className="mb-2 grid grid-cols-2 gap-1 rounded-xl bg-[#0e1218] p-1 text-xs">
              <button
                type="button"
                onClick={() => setShopTab('seeds')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 font-semibold transition ${
                  shopTab === 'seeds'
                    ? 'bg-emerald-500/20 text-emerald-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Sprout className="h-3.5 w-3.5" />
                Hạt giống (6)
              </button>
              <button
                type="button"
                onClick={() => setShopTab('buildings')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 font-semibold transition ${
                  shopTab === 'buildings'
                    ? 'bg-amber-500/20 text-amber-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Hammer className="h-3.5 w-3.5" />
                Công trình (7)
              </button>
            </div>

            {shopTab === 'seeds' ? (
              <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
                {CROP_ORDER.map((cropId: CropType) => {
                  const crop = CROP_CATALOG[cropId];
                  const active = farmState.selectedSeed === cropId;
                  const count = farmState.inventory[cropId] ?? 0;
                  return (
                    <button
                      key={cropId}
                      type="button"
                      aria-pressed={active}
                      onMouseEnter={() =>
                        setHoverHint(
                          `${crop.name}: Mua ${crop.seedCost} xu, thu bán ${crop.harvestValue} xu sau ${crop.growthSeconds}s.`,
                        )
                      }
                      onMouseLeave={() => setHoverHint(null)}
                      onClick={() => {
                        engineRef.current?.setSeed(cropId);
                        if (farmState.selectedTool !== 'smart') {
                          engineRef.current?.setTool('plant');
                        }
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-left text-xs transition ${
                        active
                          ? 'border-emerald-400/45 bg-emerald-400/12 text-slate-100'
                          : 'border-white/8 bg-[#10151d] text-slate-300 hover:border-white/15'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 font-semibold">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: crop.primaryColor }}
                          />
                          {crop.name}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Mua {crop.seedCost} · Bán {crop.harvestValue} xu ·{' '}
                          {crop.growthSeconds}s
                        </div>
                      </div>
                      <span className="rounded-lg bg-white/6 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
                {BUILDING_ORDER.map((bId: BuildingType) => {
                  const def = BUILDING_CATALOG[bId];
                  const unlocked = farmState.story.chapter >= def.unlockChapter;
                  const active =
                    farmState.selectedTool === 'build' &&
                    farmState.selectedBuilding === bId;
                  return (
                    <button
                      key={bId}
                      type="button"
                      disabled={!unlocked}
                      aria-pressed={active}
                      onMouseEnter={() =>
                        setHoverHint(`${def.name} (${def.cost} xu): ${def.description}`)
                      }
                      onMouseLeave={() => setHoverHint(null)}
                      onClick={() => engineRef.current?.setBuildingChoice(bId)}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-left text-xs transition ${
                        active
                          ? 'border-amber-400/50 bg-amber-400/15 text-amber-100'
                          : unlocked
                            ? 'border-white/8 bg-[#10151d] text-slate-300 hover:border-white/20'
                            : 'border-white/6 bg-[#0d1118] text-slate-500 opacity-60'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 font-semibold">
                          {!unlocked && <Lock className="h-3 w-3" />}
                          <span>{def.name}</span>
                        </div>
                        <div className="truncate text-[10px] text-slate-400">
                          {def.description}
                        </div>
                      </div>
                      <span className="shrink-0 rounded-md bg-white/8 px-2 py-0.5 font-mono text-[10px] text-amber-200">
                        {unlocked ? `${def.cost} xu` : `Ch.${def.unlockChapter}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Daily Order */}
          <div
            data-testid="farm-daily-order"
            className="rounded-xl border border-white/8 bg-[#10151d] p-3"
          >
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1 font-semibold text-amber-200">
                <Package className="h-3.5 w-3.5" />
                Đơn hàng nhanh
              </span>
              <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-semibold text-amber-100">
                +{farmState.dailyOrder.bonusCoins} xu
              </span>
            </div>
            <p className="text-xs text-slate-200">
              Thu{' '}
              <strong>
                {farmState.dailyOrder.progressCount}/
                {farmState.dailyOrder.requiredCount} {orderCrop.name}
              </strong>{' '}
              <span className="text-slate-400">
                (Đã xong {farmState.ordersCompleted})
              </span>
            </p>
          </div>

          {/* Upgrade Buttons */}
          <div className="space-y-1.5 border-t border-white/8 pt-3">
            <button
              type="button"
              disabled={
                farmState.wateringTier >= 2 ||
                farmState.coins < LARGE_WATERING_CAN_COST
              }
              onClick={() => engineRef.current?.buyWateringCanUpgrade()}
              className="flex w-full items-center justify-between rounded-xl border border-sky-400/25 bg-sky-400/[0.08] px-3 py-2 text-left text-xs text-sky-100 transition hover:bg-sky-400/15 disabled:opacity-45"
            >
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Droplets className="h-3.5 w-3.5 text-sky-300" />
                {farmState.wateringTier >= 2
                  ? 'Đã có Bình tưới lớn'
                  : 'Nâng Bình tưới (3 ô)'}
              </span>
              {farmState.wateringTier < 2 && (
                <span className="font-mono text-[11px] text-amber-200">
                  {LARGE_WATERING_CAN_COST} xu
                </span>
              )}
            </button>

            <button
              type="button"
              disabled={
                expansionCost === null || farmState.coins < expansionCost
              }
              onClick={() => engineRef.current?.buyLandExpansion()}
              className="flex w-full items-center justify-between rounded-xl border border-emerald-400/25 bg-emerald-400/[0.08] px-3 py-2 text-left text-xs text-emerald-100 transition hover:bg-emerald-400/15 disabled:opacity-45"
            >
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Expand className="h-3.5 w-3.5 text-emerald-300" />
                {expansionCost === null
                  ? 'Đất đã tối đa'
                  : 'Mở rộng thêm +5 ô đất'}
              </span>
              {expansionCost !== null && (
                <span className="font-mono text-[11px] text-amber-200">
                  {expansionCost} xu
                </span>
              )}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
