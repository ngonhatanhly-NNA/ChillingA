import type {
  BuildingType,
  CropType,
  FarmQuestDefinition,
  QuestActionKind,
  StoryChapterId,
  StoryProgress,
} from './farmTypes';

export interface StoryChapterMeta {
  id: StoryChapterId;
  name: string;
  subtitle: string;
  unlockSummary: string;
}

export const STORY_CHAPTERS: Record<StoryChapterId, StoryChapterMeta> = {
  1: {
    id: 1,
    name: 'Chương 1: Khởi đầu xanh',
    subtitle: 'Dọn dẹp cỏ hoang, gieo những mầm cây đầu tiên và thắp sáng góc vườn.',
    unlockSummary: 'Mở khóa: Đèn lồng, Hàng rào, Đường đá & Vòi phun nước.',
  },
  2: {
    id: 2,
    name: 'Chương 2: Trang trại trù phú',
    subtitle: 'Phát triển chăn nuôi và tự động hóa tưới tiêu cho nông trại.',
    unlockSummary: 'Mở khóa: Chuồng gà (Trứng tươi) & Kho chứa (+20% giá bán).',
  },
  3: {
    id: 3,
    name: 'Chương 3: Huyền thoại mùa màng',
    subtitle: 'Đưa nông trại thừa kế trở thành khu vườn trù phú bậc nhất thị trấn.',
    unlockSummary: 'Mở khóa: Chuồng cừu (Len cao cấp) & danh hiệu Huyền thoại.',
  },
};

export const STORY_INTRO_MODAL = {
  kind: 'intro' as const,
  title: 'Mảnh nông trại thừa kế bên rìa thị trấn',
  body: 'Bạn vừa nhận lại mảnh nông trại cũ phủ đầy cỏ dại và đá cuội từ ông nội. Hãy từng bước xới đất, trồng trọt, dựng chuồng trại qua 3 Chương để khôi phục sức sống cho khu vườn!',
  rewardText: 'Mẹo: Bật "Smart Click" để click 1 chạm Dọn -> Xới -> Gieo -> Tưới -> Thu hoạch!',
};

export const FARM_QUESTS: FarmQuestDefinition[] = [
  // Chapter 1
  {
    id: 'q1_carrot',
    chapter: 1,
    title: 'Thu hoạch 3 Cà rốt đầu mùa',
    description: 'Trồng, tưới ẩm và thu hoạch 3 củ Cà rốt chín vàng.',
    action: 'harvest_crop',
    targetCrop: 'carrot',
    targetCount: 3,
    rewardCoins: 25,
    rewardExp: 30,
  },
  {
    id: 'q1_clear',
    chapter: 1,
    title: 'Dọn 2 ô đất hoang',
    description: 'Click vào các ô có đá hoặc cỏ dại ở hàng cuối để mở đất sạch.',
    action: 'clear_obstacle',
    targetCount: 2,
    rewardCoins: 25,
    rewardExp: 35,
  },
  {
    id: 'q1_decor',
    chapter: 1,
    title: 'Xây 1 Đèn lồng hoặc Đường đá',
    description: 'Chọn công trình trang trí và đặt lên 1 ô đất trống để làm đẹp vườn.',
    action: 'build_type',
    targetBuildings: ['lantern', 'stone_path', 'fence'],
    targetCount: 1,
    rewardCoins: 45,
    rewardExp: 50,
  },
  // Chapter 2
  {
    id: 'q2_sprinkler',
    chapter: 2,
    title: 'Tự động hóa với Vòi phun nước',
    description: 'Đặt 1 Vòi phun nước (Sprinkler) để tự tưới 8 ô xung quanh.',
    action: 'build_type',
    targetBuildings: ['sprinkler'],
    targetCount: 1,
    rewardCoins: 50,
    rewardExp: 60,
  },
  {
    id: 'q2_coop',
    chapter: 2,
    title: 'Xây 1 Chuồng gà',
    description: 'Đặt Chuồng gà lên khu vườn để bắt đầu chăn nuôi lấy trứng.',
    action: 'build_type',
    targetBuildings: ['coop'],
    targetCount: 1,
    rewardCoins: 40,
    rewardExp: 65,
  },
  {
    id: 'q2_eggs',
    chapter: 2,
    title: 'Thu hoạch 2 Trứng gà tươi',
    description: 'Chờ chuồng gà đẻ trứng rồi click thu hoạch để bán kiếm vàng.',
    action: 'collect_produce',
    targetCount: 2,
    rewardCoins: 60,
    rewardExp: 80,
  },
  // Chapter 3
  {
    id: 'q3_barn',
    chapter: 3,
    title: 'Xây 1 Chuồng cừu & Kho chứa',
    description: 'Xây dựng Chuồng cừu hoặc Kho chứa để nâng tầm nông trại.',
    action: 'build_type',
    targetBuildings: ['barn', 'storage'],
    targetCount: 1,
    rewardCoins: 80,
    rewardExp: 100,
  },
  {
    id: 'q3_mushroom',
    chapter: 3,
    title: 'Thu hoạch 2 Nấm phát sáng',
    description: 'Trồng và thu hoạch giống cây quý hiếm nhất khu vườn.',
    action: 'harvest_crop',
    targetCrop: 'glow_mushroom',
    targetCount: 2,
    rewardCoins: 120,
    rewardExp: 150,
  },
];

export function createInitialStoryProgress(): StoryProgress {
  return {
    chapter: 1,
    questIndex: 0,
    questProgress: 0,
    completedQuestIds: [],
    hasSeenIntro: false,
    exp: 0,
    level: 1,
    pendingModal: { ...STORY_INTRO_MODAL },
  };
}

export function getActiveQuest(
  story: StoryProgress,
): FarmQuestDefinition | null {
  return FARM_QUESTS[story.questIndex] ?? null;
}

export function computeFarmerLevel(exp: number): number {
  return Math.max(1, Math.floor(exp / 100) + 1);
}

export interface QuestAdvanceEvent {
  kind: QuestActionKind;
  crop?: CropType;
  building?: BuildingType;
  amount?: number;
}

/**
 * Check if a gameplay event advances the active quest, awarding coins/EXP and unlocking chapters.
 */
export function advanceStoryQuest(
  story: StoryProgress,
  event: QuestAdvanceEvent,
): { story: StoryProgress; rewardCoins: number; completedQuest: FarmQuestDefinition | null } {
  const quest = getActiveQuest(story);
  if (!quest || quest.action !== event.kind) {
    return { story, rewardCoins: 0, completedQuest: null };
  }

  if (quest.action === 'harvest_crop' && quest.targetCrop !== event.crop) {
    return { story, rewardCoins: 0, completedQuest: null };
  }

  if (
    quest.action === 'build_type' &&
    quest.targetBuildings &&
    (!event.building || !quest.targetBuildings.includes(event.building))
  ) {
    return { story, rewardCoins: 0, completedQuest: null };
  }

  const increment = Math.max(1, event.amount ?? 1);
  const nextProgress = story.questProgress + increment;

  if (nextProgress < quest.targetCount) {
    return {
      story: {
        ...story,
        questProgress: nextProgress,
      },
      rewardCoins: 0,
      completedQuest: null,
    };
  }

  // Quest completed!
  const nextIndex = story.questIndex + 1;
  const nextQuest = FARM_QUESTS[nextIndex] ?? null;
  const nextExp = story.exp + quest.rewardExp;
  const nextLevel = computeFarmerLevel(nextExp);
  const nextChapter: StoryChapterId = nextQuest
    ? nextQuest.chapter
    : 3;
  const chapterAdvanced = nextQuest !== null && nextQuest.chapter > story.chapter;
  const allFinished = nextQuest === null;

  const modalTitle = allFinished
    ? 'Chúc mừng! Huyền thoại mùa màng!'
    : chapterAdvanced
      ? `Hoàn thành ${STORY_CHAPTERS[story.chapter].name}!`
      : `Hoàn thành: ${quest.title}`;

  const modalBody = allFinished
    ? 'Bạn đã khôi phục hoàn toàn nông trại thừa kế trở thành biểu tượng trù phú của cả thị trấn! Hãy tiếp tục mở rộng và trang trí tự do.'
    : chapterAdvanced
      ? `Tuyệt vời! Bạn đã bước sang ${STORY_CHAPTERS[nextChapter].name}. ${STORY_CHAPTERS[nextChapter].unlockSummary}`
      : `Nhiệm vụ tiếp theo: ${nextQuest.title} — ${nextQuest.description}`;

  return {
    story: {
      ...story,
      chapter: nextChapter,
      questIndex: nextIndex,
      questProgress: 0,
      completedQuestIds: [...story.completedQuestIds, quest.id],
      exp: nextExp,
      level: nextLevel,
      pendingModal: {
        kind: chapterAdvanced || allFinished ? 'chapter_complete' : 'quest_complete',
        title: modalTitle,
        body: modalBody,
        rewardText: `+${quest.rewardCoins} xu · +${quest.rewardExp} EXP`,
      },
    },
    rewardCoins: quest.rewardCoins,
    completedQuest: quest,
  };
}
