import { useState } from 'react';
import { Compass, Flame, Gamepad2, Sprout } from 'lucide-react';
import { BuffetShopView } from './BuffetShopView';
import { CozyFarmView } from './CozyFarmView';
import { PocketMapView } from './PocketMapView';

export type ArcadeGameId = 'farm' | 'pocket_map' | 'buffet_shop';

const ARCADE_GAMES: Array<{
  id: ArcadeGameId;
  title: string;
  description: string;
  icon: typeof Sprout;
  accent: string;
  badge: string;
  ready: boolean;
}> = [
  {
    id: 'farm',
    title: 'Cozy Farm',
    description:
      'Khôi phục nông trại 3 chương: Smart Click, trồng 6 giống cây, nuôi gà/cừu và đặt vòi phun tự động.',
    icon: Sprout,
    accent: 'text-emerald-300 bg-emerald-400/12',
    badge: 'Đang mở',
    ready: true,
  },
  {
    id: 'pocket_map',
    title: 'Pocket Map',
    description:
      'Khám phá bản đồ 3 vùng sinh thái bằng WASD/mũi tên, mở rương và sưu tập 10 loài sinh vật pixel-art.',
    icon: Compass,
    accent: 'text-sky-300 bg-sky-400/12',
    badge: 'Đang mở',
    ready: true,
  },
  {
    id: 'buffet_shop',
    title: 'Tiệm Buffet Viên',
    description:
      'Bán viên chiên đêm kiểu Việt Nam: canh độ chín vàng, pha sốt & rau ăn kèm, mở khóa topping & nâng cấp quán.',
    icon: Flame,
    accent: 'text-amber-300 bg-amber-400/12',
    badge: 'Đang mở',
    ready: true,
  },
];

export function ArcadeLoungeShell() {
  const [activeGame, setActiveGame] = useState<ArcadeGameId>('farm');

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="rounded-3xl border border-emerald-400/20 bg-gradient-to-br from-[#162124] via-[#141a22] to-[#12161f] p-6 shadow-xl shadow-black/25">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-300">
              <Gamepad2 className="h-3.5 w-3.5" />
              Phân khu Giải trí thuần túy
            </span>
            <h2 className="text-2xl font-bold tracking-tight text-slate-100">
              Arcade Lounge
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
              Không gian mini-game 2D trên HTML5 Canvas giúp thư giãn giữa các
              phiên Pomodoro. Tách biệt hoàn toàn khỏi Study Hub và lưu save cục bộ.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-right">
            <div className="text-xs text-slate-400">Trạng thái Lounge</div>
            <div className="mt-0.5 text-sm font-semibold text-emerald-300">
              3/3 game đã sẵn sàng
            </div>
          </div>
        </div>
      </header>

      <section aria-label="Chọn mini-game" className="grid gap-4 md:grid-cols-3">
        {ARCADE_GAMES.map((game) => {
          const Icon = game.icon;
          const isActive = activeGame === game.id;
          return (
            <button
              key={game.id}
              type="button"
              onClick={() => setActiveGame(game.id)}
              aria-pressed={isActive}
              className={`rounded-2xl border p-4 text-left transition ${
                isActive
                  ? 'border-emerald-400/45 bg-emerald-400/[0.08] shadow-md shadow-black/20'
                  : 'border-white/8 bg-[#151a24] hover:border-emerald-400/25'
              }`}
            >
              <div className="mb-2.5 flex items-center justify-between">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${game.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <span className="rounded-full bg-emerald-400/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-200">
                  {game.badge}
                </span>
              </div>
              <h3 className="text-sm font-semibold text-slate-100">
                {game.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                {game.description}
              </p>
            </button>
          );
        })}
      </section>

      {activeGame === 'farm' ? (
        <CozyFarmView />
      ) : activeGame === 'pocket_map' ? (
        <PocketMapView />
      ) : (
        <BuffetShopView />
      )}
    </div>
  );
}
