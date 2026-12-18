import type { StoryNode } from '../types';

export const DAY_01_STORY_NODES: Record<string, StoryNode> = {
  d01_awakening: {
    id: 'd01_awakening',
    day: 1,
    title: 'Tỉnh giấc dưới vòm tro',
    location: 'Cryo-Vault 09 · Bề mặt hoang tàn',
    type: 'dialogue',
    lines: [
      {
        speaker: 'ARIA-7',
        speakerTitle: 'Hệ thống dẫn đường cổ đại',
        portraitType: 'system',
        text: 'Tín hiệu sinh học ổn định... Chào mừng trở lại, Người Sống Sót. Đã 412 năm kể từ Đêm Tro Tàn.',
      },
      {
        speaker: 'ARIA-7',
        speakerTitle: 'Hệ thống dẫn đường cổ đại',
        portraitType: 'system',
        text: 'Mái vòm ngoài Cryo-Vault 09 đã sụp một phần. Thảm rêu phát quang phủ kín tuyến tàu điện cũ, nhưng lõi năng lượng Sector 01 vẫn còn nhịp đập.',
      },
      {
        speaker: 'Bạn',
        speakerTitle: 'Lữ khách Aether',
        portraitType: 'hero',
        text: 'Không khí đầy bụi điện từ và tro lạnh... Khoan, bên cạnh khoang ngủ có một sinh vật cơ khí đang phát tín hiệu cộng hưởng!',
      },
    ],
    nextNodeId: 'd01_pet_bond',
  },

  d01_pet_bond: {
    id: 'd01_pet_bond',
    day: 1,
    title: 'Giao ước Bio-Mech',
    location: 'Khoang cộng hưởng · Cryo-Vault 09',
    type: 'pet_select',
    lines: [
      {
        speaker: 'ARIA-7',
        speakerTitle: 'Hệ thống dẫn đường cổ đại',
        portraitType: 'system',
        text: 'Đồng đội Bio-Mech của bạn đã khởi động. Mỗi sinh vật mang một lõi nguyên tố riêng để hỗ trợ phá khiên (Break) trong chiến đấu.',
      },
      {
        speaker: 'Bạn',
        speakerTitle: 'Lữ khách Aether',
        portraitType: 'hero',
        text: 'Tốt lắm, chúng ta sẽ cùng băng qua Sector 01 để mở đường tới Haven Spire!',
      },
    ],
    nextNodeId: 'd01_sector_01_explore',
  },

  d01_sector_01_explore: {
    id: 'd01_sector_01_explore',
    day: 1,
    title: 'Ngã ba Sector 01',
    location: 'Sector 01 · Cầu vượt Sunken Neon',
    type: 'choice',
    lines: [
      {
        speaker: 'ARIA-7',
        speakerTitle: 'Hệ thống dẫn đường cổ đại',
        portraitType: 'system',
        text: 'Cảnh báo: Phát hiện tổ hợp tuần tra cơ khí phía trước. Trong đống đổ nát bên phải có hộp tiếp tế còn sáng đèn xanh.',
      },
      {
        speaker: 'Bạn',
        speakerTitle: 'Lữ khách Aether',
        portraitType: 'hero',
        text: 'Chọn hướng tiếp cận ngay lúc này sẽ quyết định lợi thế đầu trận.',
      },
    ],
    choices: [
      {
        id: 'salvage_cache',
        label: 'Thu hồi hộp linh kiện (+30 Scrap)',
        hint: 'An toàn bổ sung tài nguyên nâng cấp tại Armory.',
        nextNodeId: 'd01_patrol_skirmish',
        grantScrap: 30,
        setFlag: 'day1_salvaged_cache',
      },
      {
        id: 'scan_weakness',
        label: 'Quét điểm yếu từ trên cao (+35 EXP)',
        hint: 'Ghi nhận dữ liệu cấu trúc Rust Drone & Scavenger Bot.',
        nextNodeId: 'd01_patrol_skirmish',
        grantExp: 35,
        setFlag: 'day1_scanned_sector',
      },
    ],
  },

  d01_patrol_skirmish: {
    id: 'd01_patrol_skirmish',
    day: 1,
    title: 'Đụng độ đội tuần tra',
    location: 'Sector 01 · Hành lang Cáp Quang',
    backdrop: 'rain_bus_stop',
    type: 'battle',
    battleTitle: 'Chạm trán: Đội tuần tra Sector 01',
    battleEnemyIds: ['rust_drone', 'scavenger_bot'],
    lines: [
      {
        speaker: 'Rust Drone MK-I',
        speakerTitle: 'Đơn vị cảnh giới',
        portraitType: 'boss',
        character: 'enemy',
        side: 'right',
        text: 'BZZT— PHÁT HIỆN XÂM NHẬP TRÁI PHÉP. KÍCH HOẠT KHIÊN BẢO VỆ!',
      },
      {
        speaker: 'ARIA-7',
        speakerTitle: 'Mẹo chiến thuật',
        portraitType: 'system',
        character: 'system',
        side: 'right',
        text: 'Dùng đòn cơ bản (0 AP) để tích AP, sau đó tung kỹ năng đúng nguyên tố điểm yếu để kích hoạt trạng thái BROKEN (1.75x sát thương)!',
      },
    ],
    returnToWorldOnEnd: true,
  },

  d01_boss_gate: {
    id: 'd01_boss_gate',
    day: 1,
    title: 'Hộ vệ Cổng Đỏ',
    location: 'Cửa ngõ Haven Spire · Sector 01',
    type: 'battle',
    battleTitle: 'BOSS: Sector Sentinel MK-IV',
    battleEnemyIds: ['sector_sentinel'],
    lines: [
      {
        speaker: 'Sector Sentinel MK-IV',
        speakerTitle: 'Boss Sector 01',
        portraitType: 'boss',
        text: 'CHỈ THỊ TỐI CAO: KHÔNG AI ĐƯỢC PHÉP TIẾN VÀO HAVEN SPIRE. HỆ THỐNG LÒ NHIỆT SẴN SÀNG THANH TRỪNG.',
      },
      {
        speaker: 'Bạn',
        speakerTitle: 'Lữ khách Aether',
        portraitType: 'hero',
        text: '5 lớp khiên bảo vệ... Hãy phối hợp cùng đồng đội Bio-Mech đánh vỡ lõi của nó!',
      },
    ],
    nextNodeId: 'd01_hub_unlock',
  },

  d01_hub_unlock: {
    id: 'd01_hub_unlock',
    day: 1,
    title: 'Ánh đèn Haven Spire',
    location: 'Haven Spire · Trạm Căn Cứ Trung Tâm',
    type: 'unlock',
    lines: [
      {
        speaker: 'ARIA-7',
        speakerTitle: 'Hệ thống dẫn đường cổ đại',
        portraitType: 'system',
        text: 'Tuyệt vời! Sector Sentinel MK-IV đã ngưng hoạt động. Cổng năng lượng tới Haven Spire chính thức mở khóa!',
      },
      {
        speaker: 'Bạn',
        speakerTitle: 'Lữ khách Aether',
        portraitType: 'hero',
        text: 'Từ căn cứ này, mình có thể rèn vũ khí ở Armory, tuần tra lại Sector 01 kiếm Scrap và chuẩn bị cho những tập tiếp theo.',
      },
    ],
    rewardScrap: 60,
    rewardExp: 50,
    unlockSectorId: 'sector_01_hub',
    setFlag: 'day01_completed',
  },
};

export const DAY_01_START_NODE_ID = 'd01_awakening';
