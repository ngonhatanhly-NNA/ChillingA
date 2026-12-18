import { useEffect, useRef, useState } from 'react';
import {
  Clock,
  Coins,
  Flame,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Store,
  Trash2,
  TrendingUp,
  Utensils,
} from 'lucide-react';
import {
  DECOR_CATALOG,
  DECOR_ORDER,
  GARNISH_CATALOG,
  GARNISH_ORDER,
  SAUCE_CATALOG,
  SAUCE_ORDER,
  TOPPING_CATALOG,
  TOPPING_ORDER,
} from '../buffet_shop/buffetCatalog';
import {
  BuffetCanvasEngine,
  createInitialBuffetState,
  getExtraFryerCost,
  getFryerSpeedUpgradeCost,
} from '../buffet_shop/buffetEngine';
import type { BuffetShopState } from '../buffet_shop/types';

interface BuffetShopViewProps {
  storageKey?: string;
  rng?: () => number;
}

export function BuffetShopView({ storageKey, rng }: BuffetShopViewProps = {}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<BuffetCanvasEngine | null>(null);

  const [shopState, setShopState] = useState<BuffetShopState>(() =>
    createInitialBuffetState(),
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const engine = new BuffetCanvasEngine(canvas, {
      storageKey,
      rng,
      onStateChange: (nextState) => setShopState(nextState),
    });
    engineRef.current = engine;
    engine.start();

    return () => {
      engine.stop();
      engineRef.current = null;
    };
  }, [storageKey, rng]);

  const tierName =
    shopState.shopTier === 1
      ? 'Xe đẩy đầu hẻm'
      : shopState.shopTier === 2
        ? 'Quán vỉa hè mái che'
        : 'Tiệm Buffet đông khách';

  const extraFryerCost = getExtraFryerCost(shopState.fryerSlotsCount);
  const speedUpgradeCost = getFryerSpeedUpgradeCost(shopState.fryerSpeedLevel);
  const lockedToppings = TOPPING_ORDER.filter(
    (id) => !shopState.unlockedToppings.includes(id),
  );

  return (
    <div className="space-y-4">
      {/* Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/8 bg-[#151a24] p-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              data-testid="buffet-day"
              className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/12 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200"
            >
              <Store className="h-3 w-3" />
              Ngày {shopState.day} · {tierName}
            </span>
          </div>
          <h3 className="mt-1 text-base font-bold text-slate-100">
            Quầy Buffet Viên Chiên Đêm
          </h3>
          <p className="text-xs text-slate-400">
            Thả viên vào nồi chiên đến khi chín vàng, gắp ra đĩa, rưới sốt &amp; giao đúng order!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div
            data-testid="buffet-coins"
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-400/12 px-3 py-1.5 font-semibold text-amber-200"
          >
            <Coins className="h-4 w-4 text-amber-300" />
            <span>Quỹ: {shopState.coins}k</span>
          </div>
          <div
            data-testid="buffet-revenue"
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 font-semibold text-emerald-200"
          >
            <TrendingUp className="h-4 w-4" />
            <span>
              Doanh thu: {shopState.dailyRevenue}k / {shopState.dailyGoalCoins}k
            </span>
          </div>
          <div
            data-testid="buffet-rating"
            className="inline-flex items-center gap-1 rounded-xl border border-yellow-400/25 bg-yellow-400/10 px-2.5 py-1.5 font-semibold text-yellow-200"
          >
            <Star className="h-3.5 w-3.5 fill-yellow-300 text-yellow-300" />
            <span>{shopState.rating.toFixed(1)}</span>
          </div>
          <div className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 font-mono text-slate-200">
            <Clock className="h-3.5 w-3.5 text-sky-300" />
            <span>{Math.ceil(shopState.dayTimeRemaining)}s</span>
          </div>
        </div>
      </div>

      {/* Main Canvas & Kitchen Workspace */}
      <div className="grid items-start gap-4 xl:grid-cols-[1fr_360px]">
        <div className="space-y-3 rounded-2xl border border-white/8 bg-[#151a24] p-4">
          <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#14111c]">
            <canvas
              ref={canvasRef}
              aria-label="Quầy Tiệm Buffet Viên"
              className="block aspect-[740/410] w-full cursor-pointer touch-none"
            />

            {/* Day Intro Story Modal */}
            {shopState.phase === 'story_intro' && (
              <div
                role="dialog"
                aria-label={shopState.storyTitle}
                data-testid="buffet-story-modal"
                className="absolute inset-x-3 bottom-3 rounded-2xl border border-amber-400/40 bg-[#14111d]/95 p-4 shadow-2xl shadow-black/70 backdrop-blur-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <h4 className="text-sm font-bold text-amber-200">
                      {shopState.storyTitle}
                    </h4>
                    <p className="text-xs leading-relaxed text-slate-200">
                      {shopState.storyBody}
                    </p>
                    <p className="text-[11px] font-medium text-emerald-300">
                      Mục tiêu hôm nay: Đạt {shopState.dailyGoalCoins}k doanh thu.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.beginDay()}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Bắt đầu mở quán!
                  </button>
                </div>
              </div>
            )}

            {/* End-of-Day Summary Overlay */}
            {shopState.phase === 'day_summary' && (
              <div
                role="dialog"
                aria-label={`Tổng kết Ngày ${shopState.day}`}
                data-testid="buffet-summary-modal"
                className="absolute inset-3 flex flex-col justify-between overflow-y-auto rounded-2xl border border-emerald-400/35 bg-[#121622]/95 p-4 shadow-2xl shadow-black/75 backdrop-blur-sm"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-base font-bold text-amber-200">
                      Tổng kết Ngày {shopState.day}
                    </h4>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        shopState.dailyRevenue >= shopState.dailyGoalCoins
                          ? 'bg-emerald-500/20 text-emerald-200'
                          : 'bg-white/10 text-slate-300'
                      }`}
                    >
                      {shopState.dailyRevenue >= shopState.dailyGoalCoins
                        ? 'Đạt mục tiêu (+30k thưởng)!'
                        : 'Chưa đạt mục tiêu hôm nay'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 rounded-xl border border-white/8 bg-white/[0.03] p-2.5 text-xs">
                    <div>
                      <div className="text-slate-400">Doanh thu</div>
                      <div className="font-bold text-emerald-300">
                        {shopState.dailyRevenue}k
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Khách đã phục vụ</div>
                      <div className="font-bold text-slate-100">
                        {shopState.customersServedToday} (Chuẩn:{' '}
                        {shopState.perfectOrdersToday})
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Đánh giá quán</div>
                      <div className="font-bold text-amber-300">
                        ★ {shopState.rating.toFixed(1)}
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-slate-300">
                    Dùng tiền quỹ <strong>{shopState.coins}k</strong> ở Cửa hàng
                    nâng cấp bên phải để mở thêm món mới, nồi chiên &amp; trang
                    trí trước khi sang ngày mới!
                  </p>
                </div>

                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => engineRef.current?.proceedToNextDay()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Sang Ngày {shopState.day + 1}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Feedback & Quick Reset Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/6 bg-[#10151d] px-3.5 py-2.5 text-xs">
            <span data-testid="buffet-message" className="text-slate-200">
              {shopState.lastEventMessage}
            </span>
            <button
              type="button"
              onClick={() => engineRef.current?.resetShop()}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-white/10"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Chơi lại từ Ngày 1
            </button>
          </div>

          {/* Active Fryers & Customer Serve Buttons */}
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-white/8 bg-[#10151d] p-3">
              <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-amber-200">
                <Flame className="h-3.5 w-3.5" />
                Nồi chiên ({shopState.fryerSlotsCount} nồi · Tốc độ Lv.
                {shopState.fryerSpeedLevel})
              </h4>
              <div className="grid grid-cols-2 gap-2">
                {shopState.fryers
                  .filter((f) => f.unlocked)
                  .map((fryer) => (
                    <div
                      key={fryer.id}
                      className={`rounded-lg border p-2 text-xs ${
                        shopState.selectedFryerId === fryer.id
                          ? 'border-amber-400/50 bg-amber-400/[0.08]'
                          : 'border-white/8 bg-[#151a24]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => engineRef.current?.selectFryer(fryer.id)}
                          className="font-semibold text-slate-200 hover:text-amber-200"
                        >
                          Nồi {fryer.id + 1} ({fryer.items.length}/4)
                        </button>
                        <span
                          className={`text-[10px] font-semibold ${
                            fryer.items.length === 0
                              ? 'text-slate-500'
                              : fryer.doneness === 'golden'
                                ? 'text-amber-300'
                                : fryer.doneness === 'burnt'
                                  ? 'text-rose-400'
                                  : 'text-sky-300'
                          }`}
                        >
                          {fryer.items.length === 0
                            ? 'Trống'
                            : fryer.doneness === 'golden'
                              ? 'Chín vàng!'
                              : fryer.doneness === 'burnt'
                                ? 'CHÁY!'
                                : 'Đang chiên'}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-1">
                        <button
                          type="button"
                          disabled={fryer.items.length === 0}
                          onClick={() =>
                            engineRef.current?.plateFromFryer(fryer.id)
                          }
                          className="flex-1 rounded-md bg-amber-500/85 px-2 py-1 text-[11px] font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-35"
                        >
                          Gắp ra đĩa
                        </button>
                        <button
                          type="button"
                          aria-label={`Đổ bỏ Nồi ${fryer.id + 1}`}
                          disabled={fryer.items.length === 0}
                          onClick={() =>
                            engineRef.current?.discardFryer(fryer.id)
                          }
                          className="rounded-md bg-white/8 p-1 text-slate-300 hover:bg-rose-500/20 hover:text-rose-300 disabled:opacity-35"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            <div className="rounded-xl border border-white/8 bg-[#10151d] p-3">
              <h4 className="mb-2 text-xs font-semibold text-emerald-200">
                Giao đĩa cho khách đang chờ ({shopState.customers.length}/3)
              </h4>
              {shopState.customers.length === 0 ? (
                <p className="text-xs text-slate-400">
                  {shopState.phase === 'open'
                    ? 'Đang chờ khách mới ghé quầy...'
                    : 'Nhấn "Bắt đầu mở quán!" để đón khách.'}
                </p>
              ) : (
                <div className="space-y-1.5">
                  {shopState.customers.map((cust, index) => (
                    <button
                      key={cust.id}
                      type="button"
                      disabled={
                        shopState.phase !== 'open' ||
                        shopState.tray.items.length === 0
                      }
                      onClick={() => engineRef.current?.serveCustomerAt(index)}
                      className="flex w-full items-center justify-between rounded-lg border border-white/8 bg-[#151a24] px-2.5 py-1.5 text-left text-xs transition hover:border-emerald-400/40 disabled:opacity-45"
                    >
                      <span className="font-medium text-slate-100">
                        Giao {cust.customerName}
                      </span>
                      <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                        +{cust.basePrice}k
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Panel: Khay Buffet, Nước chấm & Rau, hoặc Cửa hàng Cuối ngày */}
        <aside className="space-y-4 rounded-2xl border border-white/8 bg-[#151a24] p-4">
          {shopState.phase === 'day_summary' ? (
            <div data-testid="buffet-upgrade-shop" className="space-y-3">
              <div>
                <h4 className="text-xs font-semibold tracking-wider text-amber-300 uppercase">
                  Cửa hàng nâng cấp Cuối ngày
                </h4>
                <p className="text-[11px] text-slate-400">
                  Tiền quỹ hiện có: <strong>{shopState.coins}k</strong>
                </p>
              </div>

              <div className="space-y-1.5">
                <button
                  type="button"
                  disabled={
                    extraFryerCost === null || shopState.coins < extraFryerCost
                  }
                  onClick={() => engineRef.current?.buyFryerSlot()}
                  className="flex w-full items-center justify-between rounded-xl border border-amber-400/25 bg-amber-400/[0.08] px-3 py-2 text-left text-xs text-amber-100 disabled:opacity-45"
                >
                  <span>
                    {extraFryerCost === null
                      ? 'Đã đủ 4 nồi chiên'
                      : `Mua Nồi chiên ${shopState.fryerSlotsCount + 1}`}
                  </span>
                  {extraFryerCost !== null && (
                    <span className="font-mono text-[11px]">
                      {extraFryerCost}k
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  disabled={
                    speedUpgradeCost === null ||
                    shopState.coins < speedUpgradeCost
                  }
                  onClick={() => engineRef.current?.buyFryerSpeed()}
                  className="flex w-full items-center justify-between rounded-xl border border-sky-400/25 bg-sky-400/[0.08] px-3 py-2 text-left text-xs text-sky-100 disabled:opacity-45"
                >
                  <span>
                    {speedUpgradeCost === null
                      ? 'Tốc độ chiên tối đa'
                      : `Tăng tốc độ chiên (Lv.${shopState.fryerSpeedLevel + 1})`}
                  </span>
                  {speedUpgradeCost !== null && (
                    <span className="font-mono text-[11px]">
                      {speedUpgradeCost}k
                    </span>
                  )}
                </button>
              </div>

              {lockedToppings.length > 0 && (
                <div>
                  <h5 className="mb-1.5 text-[11px] font-semibold text-slate-400 uppercase">
                    Mở khóa Topping mới
                  </h5>
                  <div className="space-y-1.5">
                    {lockedToppings.map((tid) => {
                      const top = TOPPING_CATALOG[tid];
                      return (
                        <button
                          key={tid}
                          type="button"
                          disabled={shopState.coins < top.unlockCost}
                          onClick={() =>
                            engineRef.current?.buyToppingUnlock(tid)
                          }
                          className="flex w-full items-center justify-between rounded-xl border border-white/8 bg-[#10151d] px-3 py-1.5 text-left text-xs text-slate-200 hover:border-emerald-400/35 disabled:opacity-45"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Lock className="h-3 w-3 text-amber-300" />
                            {top.name} (Bán {top.sellPrice}k)
                          </span>
                          <span className="font-mono text-[11px] text-amber-200">
                            {top.unlockCost}k
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <h5 className="mb-1.5 text-[11px] font-semibold text-slate-400 uppercase">
                  Trang trí quán
                </h5>
                <div className="space-y-1.5">
                  {DECOR_ORDER.map((did) => {
                    const dec = DECOR_CATALOG[did];
                    const owned = shopState.decorUnlocked.includes(did);
                    return (
                      <button
                        key={did}
                        type="button"
                        disabled={owned || shopState.coins < dec.cost}
                        onClick={() => engineRef.current?.buyDecor(did)}
                        className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/8 bg-[#10151d] px-3 py-2 text-left text-xs text-slate-200 disabled:opacity-50"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold">{dec.name}</div>
                          <div className="truncate text-[10px] text-slate-400">
                            {dec.description}
                          </div>
                        </div>
                        <span className="shrink-0 font-mono text-[11px] text-amber-200">
                          {owned ? 'Đã có' : `${dec.cost}k`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Topping Tray */}
              <div>
                <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-300 uppercase">
                  <Utensils className="h-3.5 w-3.5 text-amber-300" />
                  Khay Topping (Click thả vào Nồi {shopState.selectedFryerId + 1})
                </h4>
                <div className="grid grid-cols-2 gap-1.5">
                  {shopState.unlockedToppings.map((tid) => {
                    const top = TOPPING_CATALOG[tid];
                    return (
                      <button
                        key={tid}
                        type="button"
                        disabled={
                          shopState.phase !== 'open' ||
                          shopState.coins < top.cost
                        }
                        onClick={() => engineRef.current?.dropTopping(tid)}
                        className="flex items-center justify-between gap-1.5 rounded-xl border border-white/8 bg-[#10151d] px-2.5 py-2 text-left text-xs transition hover:border-amber-400/40 disabled:opacity-45"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className="h-3 w-3 shrink-0 rounded-full border border-black/40"
                            style={{ backgroundColor: top.color }}
                          />
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-slate-100">
                              {top.name}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              Nhập {top.cost}k · Bán {top.sellPrice}k
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Serving Tray Summary + Sauces + Garnishes */}
              <div className="space-y-3 border-t border-white/8 pt-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-slate-200">
                    Đĩa phục vụ ({shopState.tray.items.length} viên)
                  </h4>
                  <button
                    type="button"
                    disabled={
                      shopState.tray.items.length === 0 &&
                      shopState.tray.sauces.length === 0 &&
                      shopState.tray.garnishes.length === 0
                    }
                    onClick={() => engineRef.current?.clearTray()}
                    className="rounded-lg border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-slate-300 hover:bg-rose-500/20 hover:text-rose-200 disabled:opacity-35"
                  >
                    Bỏ đĩa
                  </button>
                </div>

                <div>
                  <span className="mb-1.5 block text-[11px] text-slate-400">
                    Nước chấm
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {SAUCE_ORDER.map((sid) => {
                      const s = SAUCE_CATALOG[sid];
                      const active = shopState.tray.sauces.includes(sid);
                      return (
                        <button
                          key={sid}
                          type="button"
                          aria-pressed={active}
                          disabled={shopState.phase !== 'open'}
                          onClick={() => engineRef.current?.toggleSauce(sid)}
                          className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition ${
                            active
                              ? 'border-amber-400/50 bg-amber-400/18 text-amber-100'
                              : 'border-white/8 bg-[#10151d] text-slate-300 hover:border-white/20'
                          }`}
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: s.color }}
                          />
                          <span>{s.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="mb-1.5 block text-[11px] text-slate-400">
                    Rau ăn kèm
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {GARNISH_ORDER.map((gid) => {
                      const g = GARNISH_CATALOG[gid];
                      const active = shopState.tray.garnishes.includes(gid);
                      return (
                        <button
                          key={gid}
                          type="button"
                          aria-pressed={active}
                          disabled={shopState.phase !== 'open'}
                          onClick={() => engineRef.current?.toggleGarnish(gid)}
                          className={`rounded-lg border px-2 py-1.5 text-center text-[11px] transition ${
                            active
                              ? 'border-emerald-400/50 bg-emerald-400/18 text-emerald-100'
                              : 'border-white/8 bg-[#10151d] text-slate-300 hover:border-white/20'
                          }`}
                        >
                          {g.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
