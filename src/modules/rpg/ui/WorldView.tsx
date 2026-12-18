import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Backpack,
  Compass,
  Flame,
  Hand,
  Heart,
  MapPin,
  Menu,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getItemDef } from '../data/items';
import { getMapDefinition } from '../data/maps/sector01_maps';
import { getCreatureSpeciesDef } from '../data/pets';
import type {
  CreatureSpeciesId,
  Direction,
  MapDefinition,
  MapId,
  MapObject,
  SaveData,
} from '../data/types';
import { rpgAudioVfx } from '../engine/audioVfx';
import {
  addItemsToInventory,
  expRequiredForLevel,
  getActivePetCreature,
  saveRpgData,
} from '../engine/saveStore';
import {
  canStepToTile,
  evaluateTallGrassStep,
  findFacingInteractable,
  findStepTrigger,
  getDeltaForDirection,
  pushTrailNode,
  type TrailNode,
} from '../engine/worldEngine';
import { STUDY_SPRING } from '../../study/components/studyTheme';
import { FieldMenuDrawer, type FieldMenuTab } from './FieldMenuDrawer';
import { HeroAvatarSvg, PetPortraitSvg } from './SquadAvatar';
import {
  renderExplorationScene,
  type AmbientSpore,
  type GrassBurstParticle,
} from './worldCanvasRenderer';

interface WorldViewProps {
  save: SaveData;
  onUpdateSave: (updater: (prev: SaveData) => SaveData) => void;
  onLaunchEncounter: (
    enemyIds: string[],
    title: string,
    options?: {
      isWild?: boolean;
      wildSpeciesId?: CreatureSpeciesId;
      includeKaelen?: boolean;
      nextStoryNodeId?: string;
    },
  ) => void;
  onStartDialogue: (nodeId: string) => void;
  onUpgradeArmory?: (slot: 'weapon' | 'armor' | 'core') => void;
  onResetCharacter: () => void;
  onReturnToTitle?: () => void;
}

const STEP_DURATION_MS = 148;

interface ActiveStepAnim {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  dir: Direction;
  progress: number;
  petFromX: number;
  petFromY: number;
  petToX: number;
  petToY: number;
  petDir: Direction;
  kaelFromX: number;
  kaelFromY: number;
  kaelToX: number;
  kaelToY: number;
  kaelDir: Direction;
}

function keyToDirection(key: string): Direction | null {
  switch (key.toLowerCase()) {
    case 'w':
    case 'arrowup':
      return 'up';
    case 's':
    case 'arrowdown':
      return 'down';
    case 'a':
    case 'arrowleft':
      return 'left';
    case 'd':
    case 'arrowright':
      return 'right';
    default:
      return null;
  }
}

export function WorldView({
  save,
  onUpdateSave,
  onLaunchEncounter,
  onStartDialogue,
  onUpgradeArmory,
  onResetCharacter,
  onReturnToTitle,
}: WorldViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);

  const [muted, setMuted] = useState(() => rpgAudioVfx.isMuted());
  const [zoneToast, setZoneToast] = useState<{ title: string; sub: string } | null>(
    null,
  );
  const [fieldNotice, setFieldNotice] = useState<{
    title: string;
    body: string;
    tone: 'cyan' | 'amber' | 'emerald';
  } | null>(null);
  const [facingObject, setFacingObject] = useState<MapObject | null>(null);
  const [encounterFlash, setEncounterFlash] = useState<string | null>(null);
  const [fieldMenuOpen, setFieldMenuOpen] = useState(false);
  const [fieldMenuTab, setFieldMenuTab] = useState<FieldMenuTab>('party');

  const currentMap: MapDefinition = useMemo(
    () => getMapDefinition(save.currentMapId),
    [save.currentMapId],
  );
  const activePet = useMemo(() => getActivePetCreature(save), [save]);
  const activePetDef = useMemo(
    () => getCreatureSpeciesDef(activePet.speciesId),
    [activePet.speciesId],
  );

  // Refs for smooth 60fps loop without triggering React re-renders per frame
  const saveRef = useRef(save);
  saveRef.current = save;

  const mapRef = useRef(currentMap);
  mapRef.current = currentMap;

  const keysHeldRef = useRef<Direction[]>([]);
  const tilePosRef = useRef({
    x: save.playerX,
    y: save.playerY,
    dir: save.playerDir,
  });
  const trailRef = useRef<TrailNode[]>([
    { x: Math.max(1, save.playerX - 1), y: save.playerY, dir: save.playerDir },
    { x: Math.max(1, save.playerX - 2), y: save.playerY, dir: save.playerDir },
  ]);
  const stepAnimRef = useRef<ActiveStepAnim | null>(null);
  const grassStepsRef = useRef(0);
  const lockedRef = useRef(false);
  const particlesRef = useRef<GrassBurstParticle[]>([]);
  const sporesRef = useRef<AmbientSpore[]>(
    Array.from({ length: 34 }, (_, idx) => ({
      x: (idx * 0.137) % 1,
      y: (idx * 0.293) % 1,
      vx: -0.00018 + (idx % 5) * 0.00008,
      vy: 0.00012 + (idx % 4) * 0.00009,
      radius: 1.2 + (idx % 3) * 0.85,
      alpha: 0.22 + (idx % 4) * 0.12,
      hue:
        idx % 4 === 0
          ? 'amber'
          : idx % 4 === 1
            ? 'cyan'
            : idx % 4 === 2
              ? 'rose'
              : 'emerald',
    })),
  );

  lockedRef.current = fieldMenuOpen || Boolean(encounterFlash);

  // Sync tilePosRef when save map/position changes externally (e.g., portal or load)
  useEffect(() => {
    tilePosRef.current = {
      x: save.playerX,
      y: save.playerY,
      dir: save.playerDir,
    };
    trailRef.current = [
      {
        x: Math.max(0, Math.min(currentMap.width - 1, save.playerX)),
        y: Math.max(0, Math.min(currentMap.height - 1, save.playerY)),
        dir: save.playerDir,
      },
      {
        x: Math.max(0, Math.min(currentMap.width - 1, save.playerX)),
        y: Math.max(0, Math.min(currentMap.height - 1, save.playerY)),
        dir: save.playerDir,
      },
    ];
    stepAnimRef.current = null;
  }, [save.currentMapId, currentMap.width, currentMap.height, save.playerX, save.playerY, save.playerDir]);

  // Show Zone Toast whenever entering a new map
  useEffect(() => {
    setZoneToast({ title: currentMap.name, sub: currentMap.subtitle });
    const timer = window.setTimeout(() => setZoneToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [currentMap.id, currentMap.name, currentMap.subtitle]);

  // Trigger intro_bus_stop the first time the player arrives on abandoned_bus_stop
  useEffect(() => {
    if (
      currentMap.id === 'abandoned_bus_stop' &&
      !save.storyFlags.seen_intro_bus_stop
    ) {
      onUpdateSave((prev) => ({
        ...prev,
        storyFlags: { ...prev.storyFlags, seen_intro_bus_stop: true },
      }));
      onStartDialogue('intro_bus_stop');
    }
  }, [currentMap.id, save.storyFlags.seen_intro_bus_stop, onUpdateSave, onStartDialogue]);

  // Keep facingObject updated
  const refreshFacingObject = useCallback(() => {
    const pos = tilePosRef.current;
    const obj = findFacingInteractable(
      mapRef.current,
      pos.x,
      pos.y,
      pos.dir,
      saveRef.current.storyFlags,
    );
    setFacingObject((prev) => (prev?.id === obj?.id ? prev : obj));
  }, []);

  useEffect(() => {
    refreshFacingObject();
  }, [currentMap, save.storyFlags, refreshFacingObject]);

  const showToastNotice = useCallback(
    (title: string, body: string, tone: 'cyan' | 'amber' | 'emerald' = 'cyan') => {
      setFieldNotice({ title, body, tone });
    },
    [],
  );

  useEffect(() => {
    if (!fieldNotice) {
      return;
    }
    const timer = window.setTimeout(() => setFieldNotice(null), 3800);
    return () => window.clearTimeout(timer);
  }, [fieldNotice]);

  const handlePortalTravel = useCallback(
    (destMapId: MapId, spawnX: number, spawnY: number) => {
      rpgAudioVfx.playUiClick();
      stepAnimRef.current = null;
      grassStepsRef.current = 0;
      keysHeldRef.current = [];
      onUpdateSave((prev) => ({
        ...prev,
        currentMapId: destMapId,
        playerX: spawnX,
        playerY: spawnY,
      }));
    },
    [onUpdateSave],
  );

  const handleInteract = useCallback(() => {
    if (lockedRef.current) {
      return;
    }
    const pos = tilePosRef.current;
    const obj = findFacingInteractable(
      mapRef.current,
      pos.x,
      pos.y,
      pos.dir,
      saveRef.current.storyFlags,
    );
    if (!obj) {
      return;
    }

    rpgAudioVfx.playUiClick();

    if (obj.leadsToMap) {
      const dest = getMapDefinition(obj.leadsToMap);
      handlePortalTravel(
        obj.leadsToMap,
        obj.spawnX ?? dest.spawnX,
        obj.spawnY ?? dest.spawnY,
      );
      return;
    }

    if (obj.openPetStorage) {
      setFieldMenuTab('party');
      setFieldMenuOpen(true);
      return;
    }

    if (obj.type === 'campfire') {
      rpgAudioVfx.playHealChime();
      onUpdateSave((prev) => {
        const healedPets = prev.capturedPets.map((pet) => ({
          ...pet,
          hp: pet.maxHp,
        }));
        const nextSave: SaveData = {
          ...prev,
          playerX: pos.x,
          playerY: pos.y,
          playerDir: pos.dir,
          capturedPets: healedPets,
        };
        saveRpgData(nextSave);
        return nextSave;
      });

      if (!saveRef.current.bondEventsSeen.includes('campfire_bond_01')) {
        onStartDialogue('campfire_bond_01');
        return;
      }

      showToastNotice(
        'Nghỉ ngơi bên Lửa Trại',
        'Đã hồi đầy HP cho toàn bộ Bio-Mech Pet và lưu tiến trình vào bộ nhớ cục bộ!',
        'amber',
      );
      return;
    }

    if (obj.type === 'vending') {
      const alreadyLooted = Boolean(
        obj.setFlag && saveRef.current.storyFlags[obj.setFlag],
      );
      rpgAudioVfx.playHealChime();
      onUpdateSave((prev) => {
        const healedPets = prev.capturedPets.map((pet) => ({
          ...pet,
          hp: pet.maxHp,
        }));
        const nextInventory =
          !alreadyLooted && obj.itemReward
            ? addItemsToInventory(prev.inventory, obj.itemReward)
            : prev.inventory;
        const nextFlags =
          !alreadyLooted && obj.setFlag
            ? { ...prev.storyFlags, [obj.setFlag]: true }
            : prev.storyFlags;
        return {
          ...prev,
          capturedPets: healedPets,
          inventory: nextInventory,
          storyFlags: nextFlags,
        };
      });
      showToastNotice(
        obj.label,
        alreadyLooted
          ? 'Ánh đèn máy tự động sưởi ấm đôi tay bạn. Toàn bộ đội hình đã hồi đầy HP & AP!'
          : 'Toàn đội hồi đầy HP & AP! Nhặt được +1 Med-Patch rơi trong khe lấy đồ.',
        'emerald',
      );
      return;
    }

    if (obj.type === 'chest') {
      const alreadyLooted = Boolean(
        obj.setFlag && saveRef.current.storyFlags[obj.setFlag],
      );
      if (alreadyLooted) {
        showToastNotice(obj.label, 'Rương này đã trống.', 'cyan');
        return;
      }
      rpgAudioVfx.playHealChime();
      const rewardEntries = Object.entries(obj.itemReward ?? {})
        .map(([itemId, qty]) => `${getItemDef(itemId)?.name ?? itemId} x${qty}`)
        .join(', ');
      onUpdateSave((prev) => ({
        ...prev,
        inventory: obj.itemReward
          ? addItemsToInventory(prev.inventory, obj.itemReward)
          : prev.inventory,
        storyFlags: obj.setFlag
          ? { ...prev.storyFlags, [obj.setFlag]: true }
          : prev.storyFlags,
      }));
      showToastNotice(
        `Mở ${obj.label}`,
        `Nhận được: ${rewardEntries || 'Vật phẩm sinh tồn'}.`,
        'amber',
      );
      return;
    }

    if (obj.dialogueId) {
      if (obj.dialogueId === 'kaelen_camp_chat') {
        const chatNode =
          saveRef.current.bondLevel >= 2
            ? 'kaelen_camp_chat_high'
            : 'kaelen_camp_chat_early';
        onStartDialogue(chatNode);
        return;
      }
      onStartDialogue(obj.dialogueId);
      return;
    }

    if (obj.description) {
      showToastNotice(obj.label, obj.description, 'cyan');
    }
  }, [handlePortalTravel, onStartDialogue, onUpdateSave, showToastNotice]);

  // Keyboard Listeners (WASD / Arrows / E / Space / Tab / Escape)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'Tab' || e.key === 'Escape') {
        e.preventDefault();
        setFieldMenuOpen((prev) => !prev);
        return;
      }

      if (lockedRef.current) {
        return;
      }

      if (e.key.toLowerCase() === 'e' || e.key === ' ') {
        e.preventDefault();
        handleInteract();
        return;
      }

      const dir = keyToDirection(e.key);
      if (dir) {
        e.preventDefault();
        if (!keysHeldRef.current.includes(dir)) {
          keysHeldRef.current = [dir, ...keysHeldRef.current];
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const dir = keyToDirection(e.key);
      if (dir) {
        keysHeldRef.current = keysHeldRef.current.filter((d) => d !== dir);
      }
    };

    const handleBlur = () => {
      keysHeldRef.current = [];
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [handleInteract]);

  // 60fps Exploration Loop (Smooth interpolation + HGSS follower chain + Grass encounters + Shinkai lighting)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const isJsdom =
      typeof navigator !== 'undefined' &&
      navigator.userAgent.toLowerCase().includes('jsdom');
    if (isJsdom) {
      return;
    }

    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      return;
    }
    if (!ctx) {
      return;
    }

    const resize = () => {
      const parent = canvas.parentElement;
      const w = parent ? parent.clientWidth : 860;
      const h = Math.min(540, Math.max(400, Math.round(w * 0.58)));
      canvas.width = w;
      canvas.height = h;
    };
    resize();
    window.addEventListener('resize', resize);

    let lastFrameTime = performance.now();
    let rafId = 0;

    const triggerWildEncounterTransition = (
      enemyId: string,
      speciesId: CreatureSpeciesId,
      settledX: number,
      settledY: number,
      dir: Direction,
    ) => {
      const speciesDef = getCreatureSpeciesDef(speciesId);
      rpgAudioVfx.playEncounterFlash();
      keysHeldRef.current = [];
      onUpdateSave((prev) => ({
        ...prev,
        playerX: settledX,
        playerY: settledY,
        playerDir: dir,
      }));
      setEncounterFlash(`Phát hiện ${speciesDef.codename} hoang dã!`);

      window.setTimeout(() => {
        setEncounterFlash(null);
        onLaunchEncounter([enemyId], `Hoang dã: ${speciesDef.codename}`, {
          isWild: true,
          wildSpeciesId: speciesId,
        });
      }, 420);
    };

    const startNextStepIfReady = () => {
      if (stepAnimRef.current || lockedRef.current) {
        return;
      }
      const heldDir = keysHeldRef.current[0];
      if (!heldDir) {
        return;
      }

      const pos = tilePosRef.current;
      const { dx, dy } = getDeltaForDirection(heldDir);
      const nextX = pos.x + dx;
      const nextY = pos.y + dy;

      // Always turn smoothly toward input direction
      if (pos.dir !== heldDir) {
        pos.dir = heldDir;
        refreshFacingObject();
      }

      if (
        !canStepToTile(
          mapRef.current,
          nextX,
          nextY,
          saveRef.current.storyFlags,
        )
      ) {
        return;
      }

      const prevPet = trailRef.current[0] ?? { x: pos.x, y: pos.y, dir: pos.dir };
      const prevKael = trailRef.current[1] ?? prevPet;

      const updatedTrail = pushTrailNode(trailRef.current, {
        x: pos.x,
        y: pos.y,
        dir: heldDir,
      });
      trailRef.current = updatedTrail;

      const nextPet = updatedTrail[0] ?? prevPet;
      const nextKael = updatedTrail[1] ?? prevKael;

      stepAnimRef.current = {
        fromX: pos.x,
        fromY: pos.y,
        toX: nextX,
        toY: nextY,
        dir: heldDir,
        progress: 0,
        petFromX: prevPet.x,
        petFromY: prevPet.y,
        petToX: nextPet.x,
        petToY: nextPet.y,
        petDir: nextPet.dir,
        kaelFromX: prevKael.x,
        kaelFromY: prevKael.y,
        kaelToX: nextKael.x,
        kaelToY: nextKael.y,
        kaelDir: nextKael.dir,
      };
    };

    const tick = (now: number) => {
      const dt = Math.min(50, now - lastFrameTime);
      lastFrameTime = now;

      // Update ambient Shinkai spores
      for (const s of sporesRef.current) {
        s.x = (s.x + s.vx * (dt / 16) + 1) % 1;
        s.y = (s.y + s.vy * (dt / 16) + 1) % 1;
      }

      // Update grass burst particles
      particlesRef.current = particlesRef.current
        .map((p) => ({
          ...p,
          x: p.x + p.vx * (dt / 16),
          y: p.y + p.vy * (dt / 16),
          vy: p.vy + 0.05 * (dt / 16),
          life: p.life - dt,
        }))
        .filter((p) => p.life > 0);

      startNextStepIfReady();

      let renderPlayerX = tilePosRef.current.x;
      let renderPlayerY = tilePosRef.current.y;
      let renderPlayerDir = tilePosRef.current.dir;
      let isMoving = false;
      let walkPhase = 0;

      const trailPet = trailRef.current[0] ?? {
        x: renderPlayerX,
        y: renderPlayerY,
        dir: renderPlayerDir,
      };
      const trailKael = trailRef.current[1] ?? trailPet;

      let renderPetX = trailPet.x;
      let renderPetY = trailPet.y;
      let renderPetDir = trailPet.dir;

      let renderKaelX = trailKael.x;
      let renderKaelY = trailKael.y;
      let renderKaelDir = trailKael.dir;

      const anim = stepAnimRef.current;
      if (anim) {
        anim.progress += dt / STEP_DURATION_MS;
        if (anim.progress >= 1) {
          // Settle on destination tile
          tilePosRef.current = {
            x: anim.toX,
            y: anim.toY,
            dir: anim.dir,
          };
          renderPlayerX = anim.toX;
          renderPlayerY = anim.toY;
          renderPlayerDir = anim.dir;
          renderPetX = anim.petToX;
          renderPetY = anim.petToY;
          renderPetDir = anim.petDir;
          renderKaelX = anim.kaelToX;
          renderKaelY = anim.kaelToY;
          renderKaelDir = anim.kaelDir;
          stepAnimRef.current = null;

          refreshFacingObject();

          // Check step-on portal or story trigger
          const stepTrigger = findStepTrigger(
            mapRef.current,
            anim.toX,
            anim.toY,
            saveRef.current.storyFlags,
          );
          if (stepTrigger) {
            if (stepTrigger.leadsToMap) {
              const dest = getMapDefinition(stepTrigger.leadsToMap);
              handlePortalTravel(
                stepTrigger.leadsToMap,
                stepTrigger.spawnX ?? dest.spawnX,
                stepTrigger.spawnY ?? dest.spawnY,
              );
            } else if (stepTrigger.dialogueId) {
              keysHeldRef.current = [];
              onUpdateSave((prev) => ({
                ...prev,
                playerX: anim.toX,
                playerY: anim.toY,
                playerDir: anim.dir,
                storyFlags: stepTrigger.setFlag
                  ? { ...prev.storyFlags, [stepTrigger.setFlag]: true }
                  : prev.storyFlags,
              }));
              onStartDialogue(stepTrigger.dialogueId);
            }
          } else {
            // Check Tall Grass particle & wild encounter roll
            const grassEval = evaluateTallGrassStep(
              mapRef.current,
              anim.toX,
              anim.toY,
              grassStepsRef.current,
            );
            if (grassEval.isTallGrass) {
              grassStepsRef.current = grassEval.nextSafeSteps;
              rpgAudioVfx.playGrassRustle();
              const ts = mapRef.current.tileSize;
              for (let i = 0; i < 7; i += 1) {
                particlesRef.current.push({
                  x: (anim.toX + 0.5) * ts + (Math.random() - 0.5) * 18,
                  y: (anim.toY + 0.6) * ts,
                  vx: (Math.random() - 0.5) * 2.2,
                  vy: -1.4 - Math.random() * 1.4,
                  life: 420,
                  maxLife: 420,
                  color: i % 2 === 0 ? '#34D399' : '#67E8F9',
                  size: 2 + Math.random() * 1.5,
                });
              }

              if (grassEval.encounter) {
                triggerWildEncounterTransition(
                  grassEval.encounter.enemyId,
                  grassEval.encounter.speciesId,
                  anim.toX,
                  anim.toY,
                  anim.dir,
                );
              }
            }
            // Start next queued step seamlessly if key still held
            startNextStepIfReady();
          }
        } else {
          const t = anim.progress;
          renderPlayerX = anim.fromX + (anim.toX - anim.fromX) * t;
          renderPlayerY = anim.fromY + (anim.toY - anim.fromY) * t;
          renderPlayerDir = anim.dir;
          renderPetX = anim.petFromX + (anim.petToX - anim.petFromX) * t;
          renderPetY = anim.petFromY + (anim.petToY - anim.petFromY) * t;
          renderPetDir = anim.petDir;
          renderKaelX = anim.kaelFromX + (anim.kaelToX - anim.kaelFromX) * t;
          renderKaelY = anim.kaelFromY + (anim.kaelToY - anim.kaelFromY) * t;
          renderKaelDir = anim.kaelDir;
          isMoving = true;
          walkPhase = t;
        }
      }

      const activeSpecies = getActivePetCreature(saveRef.current).speciesId;
      const facing = findFacingInteractable(
        mapRef.current,
        tilePosRef.current.x,
        tilePosRef.current.y,
        tilePosRef.current.dir,
        saveRef.current.storyFlags,
      );

      renderExplorationScene({
        ctx,
        width: canvas.width,
        height: canvas.height,
        time: now,
        map: mapRef.current,
        player: {
          x: renderPlayerX,
          y: renderPlayerY,
          dir: renderPlayerDir,
          moving: isMoving,
          walkPhase,
        },
        pet: {
          x: renderPetX,
          y: renderPetY,
          dir: renderPetDir,
          moving: isMoving,
          walkPhase,
        },
        kaelenFollower: saveRef.current.storyFlags.kael_joined
          ? {
              x: renderKaelX,
              y: renderKaelY,
              dir: renderKaelDir,
              moving: isMoving,
              walkPhase,
            }
          : null,
        avatar: saveRef.current.avatar,
        petSpeciesId: activeSpecies,
        storyFlags: saveRef.current.storyFlags,
        facingObject: facing,
        grassParticles: particlesRef.current,
        ambientSpores: sporesRef.current,
      });

      // Render crisp mini-map overlay
      const mini = minimapRef.current;
      if (mini) {
        const mCtx = mini.getContext('2d');
        if (mCtx) {
          const m = mapRef.current;
          const cell = 5;
          mini.width = m.width * cell;
          mini.height = m.height * cell;
          mCtx.clearRect(0, 0, mini.width, mini.height);
          for (let my = 0; my < m.height; my += 1) {
            for (let mx = 0; mx < m.width; mx += 1) {
              const t = m.tiles[my][mx];
              mCtx.fillStyle =
                t === 'wall'
                  ? '#334155'
                  : t === 'grass_tall'
                    ? '#10B981'
                    : t === 'water'
                      ? '#0284C7'
                      : t === 'campfire'
                        ? '#F59E0B'
                        : t === 'door'
                          ? '#06B6D4'
                          : t === 'road'
                            ? '#1E293B'
                            : '#0F172A';
              mCtx.fillRect(mx * cell, my * cell, cell, cell);
            }
          }
          // Player dot
          mCtx.fillStyle = '#FFFFFF';
          mCtx.fillRect(
            Math.round(renderPlayerX) * cell,
            Math.round(renderPlayerY) * cell,
            cell,
            cell,
          );
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [handlePortalTravel, onLaunchEncounter, onStartDialogue, onUpdateSave, refreshFacingObject]);

  const startHoldDir = (dir: Direction) => {
    if (!keysHeldRef.current.includes(dir)) {
      keysHeldRef.current = [dir, ...keysHeldRef.current];
    }
  };
  const stopHoldDir = (dir: Direction) => {
    keysHeldRef.current = keysHeldRef.current.filter((d) => d !== dir);
  };

  const expCap = expRequiredForLevel(save.level);
  const expPct = Math.min(100, Math.round((save.exp / expCap) * 100));

  return (
    <section
      aria-label="Khám phá Sector 01 — Ashes & Bond"
      className="mx-auto max-w-6xl space-y-4"
    >
      {/* Top Expedition HUD Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-cyan-400/25 border-t-cyan-300/45 bg-[#0A0D12]/90 px-4 py-3 backdrop-blur-2xl shadow-[0_14px_40px_rgba(0,0,0,0.55)]">
        <div className="flex items-center gap-3">
          <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#07090F] p-0.5">
            <HeroAvatarSvg avatar={save.avatar} size={46} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-slate-50">
                {save.avatar.name}
              </h2>
              <span className="rounded-md border border-cyan-400/35 bg-cyan-400/15 px-2 py-0.5 font-mono text-[11px] font-bold text-cyan-200">
                LV.{save.level}
              </span>
              {save.storyFlags.kael_joined && (
                <span className="inline-flex items-center gap-1 rounded-md border border-rose-400/35 bg-rose-400/12 px-2 py-0.5 font-mono text-[11px] font-semibold text-rose-200">
                  <Heart className="h-3 w-3 fill-rose-400 text-rose-300" />
                  Kaelen Bond Lv.{save.bondLevel}
                </span>
              )}
              <span className="rounded-md border border-amber-400/35 bg-amber-400/12 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-200">
                Cores: {save.inventory.capture_core ?? 0}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-400">
              <span className="text-emerald-300">{activePet.nickname}</span>
              <span>·</span>
              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400"
                  style={{ width: `${expPct}%` }}
                />
              </div>
              <span className="font-mono text-[10px]">
                {save.exp}/{expCap} EXP
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              rpgAudioVfx.playUiClick();
              setFieldMenuTab('party');
              setFieldMenuOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-400/15 px-3 py-2 text-xs font-bold text-cyan-100 transition hover:bg-cyan-400/25"
          >
            <Menu className="h-3.5 w-3.5" />
            Menu [TAB]
          </button>

          <button
            type="button"
            onClick={() => {
              rpgAudioVfx.playUiClick();
              setFieldMenuTab('inventory');
              setFieldMenuOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl glass-button px-3 py-2 text-xs text-slate-200"
          >
            <Backpack className="h-3.5 w-3.5 text-amber-300" />
            Túi Đồ
          </button>

          <button
            type="button"
            onClick={() => setMuted(rpgAudioVfx.toggleMute())}
            aria-label={muted ? 'Bật âm thanh khám phá' : 'Tắt âm thanh khám phá'}
            className="rounded-xl glass-button p-2 text-slate-200"
          >
            {muted ? (
              <VolumeX className="h-3.5 w-3.5 text-slate-400" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-cyan-300" />
            )}
          </button>
        </div>
      </div>

      {/* Interactive Top-Down Explorer Viewport */}
      <div className="relative overflow-hidden rounded-3xl border border-white/[0.12] border-t-cyan-300/35 bg-[#07090F] shadow-[0_24px_70px_rgba(0,0,0,0.75)]">
        <canvas
          ref={canvasRef}
          aria-label={`Bản đồ ${currentMap.name}`}
          className="block h-[420px] w-full sm:h-[500px]"
        />

        {/* Top-Left Companion Pill */}
        <div className="pointer-events-none absolute top-3.5 left-3.5 z-10 flex items-center gap-2 rounded-2xl border border-white/[0.12] bg-[#07090F]/75 px-3 py-1.5 backdrop-blur-xl">
          <PetPortraitSvg petId={activePet.speciesId} size={30} />
          <div className="text-[11px]">
            <p className="font-bold text-slate-100">{activePetDef.codename}</p>
            <p className="text-[10px] text-emerald-300">
              HP {activePet.hp}/{activePet.maxHp}
            </p>
          </div>
        </div>

        {/* Top-Center Zone Toast */}
        <AnimatePresence>
          {zoneToast && (
            <motion.div
              key={zoneToast.title}
              initial={{ opacity: 0, y: -14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={STUDY_SPRING}
              className="pointer-events-none absolute top-3.5 left-1/2 z-20 -translate-x-1/2 rounded-2xl border border-cyan-400/35 bg-[#07090F]/85 px-5 py-2 text-center backdrop-blur-xl shadow-[0_12px_32px_rgba(0,0,0,0.6)]"
            >
              <p className="flex items-center justify-center gap-1.5 text-xs font-bold text-cyan-100">
                <MapPin className="h-3.5 w-3.5 text-cyan-300" />
                {zoneToast.title}
              </p>
              <p className="text-[10px] text-slate-400">{zoneToast.sub}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Top-Right Glass Minimap */}
        <div className="pointer-events-none absolute top-3.5 right-3.5 z-10 rounded-2xl border border-white/[0.14] bg-[#07090F]/80 p-2 backdrop-blur-xl shadow-lg">
          <div className="mb-1 flex items-center justify-between gap-2 text-[9px] font-semibold tracking-wider text-slate-400 uppercase">
            <span className="flex items-center gap-1">
              <Compass className="h-2.5 w-2.5 text-cyan-300" />
              {currentMap.name}
            </span>
          </div>
          <canvas ref={minimapRef} className="block rounded-md border border-white/10" />
        </div>

        {/* Interaction / Story Notice Banner */}
        <AnimatePresence>
          {fieldNotice && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={STUDY_SPRING}
              className={`absolute bottom-20 left-1/2 z-20 w-[90%] max-w-md -translate-x-1/2 rounded-2xl border p-3.5 backdrop-blur-2xl shadow-2xl ${
                fieldNotice.tone === 'amber'
                  ? 'border-amber-400/45 bg-[#120F0A]/90'
                  : fieldNotice.tone === 'emerald'
                    ? 'border-emerald-400/45 bg-[#091512]/90'
                    : 'border-cyan-400/45 bg-[#08101A]/90'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {fieldNotice.tone === 'amber' ? (
                  <Flame className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                ) : (
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-50">
                    {fieldNotice.title}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-300">
                    {fieldNotice.body}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom-Center Contextual Prompt Hint */}
        <div className="pointer-events-none absolute bottom-3.5 left-1/2 z-10 -translate-x-1/2">
          {facingObject ? (
            <div className="flex items-center gap-2 rounded-full border border-cyan-300/50 bg-[#07090F]/88 px-4 py-1.5 text-xs font-semibold text-cyan-100 backdrop-blur-xl shadow-[0_0_20px_rgba(6,182,212,0.3)]">
              <kbd className="rounded bg-cyan-400/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-cyan-200">
                E / Space
              </kbd>
              <span>{facingObject.label}</span>
            </div>
          ) : (
            <div className="hidden rounded-full border border-white/[0.08] bg-[#07090F]/70 px-3.5 py-1 text-[11px] text-slate-400 backdrop-blur-md sm:block">
              WASD / Mũi tên: Di chuyển · E / Space: Tương tác · TAB: Menu
            </div>
          )}
        </div>

        {/* Bottom-Left Subtle Glass D-Pad */}
        <div className="absolute bottom-3.5 left-3.5 z-10 grid grid-cols-3 gap-1 opacity-80 transition hover:opacity-100">
          <div />
          <button
            type="button"
            aria-label="Di chuyển lên"
            onPointerDown={() => startHoldDir('up')}
            onPointerUp={() => stopHoldDir('up')}
            onPointerLeave={() => stopHoldDir('up')}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-[#07090F]/75 text-slate-200 backdrop-blur-md active:bg-cyan-400/25"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <div />
          <button
            type="button"
            aria-label="Di chuyển trái"
            onPointerDown={() => startHoldDir('left')}
            onPointerUp={() => stopHoldDir('left')}
            onPointerLeave={() => stopHoldDir('left')}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-[#07090F]/75 text-slate-200 backdrop-blur-md active:bg-cyan-400/25"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Di chuyển xuống"
            onPointerDown={() => startHoldDir('down')}
            onPointerUp={() => stopHoldDir('down')}
            onPointerLeave={() => stopHoldDir('down')}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-[#07090F]/75 text-slate-200 backdrop-blur-md active:bg-cyan-400/25"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Di chuyển phải"
            onPointerDown={() => startHoldDir('right')}
            onPointerUp={() => stopHoldDir('right')}
            onPointerLeave={() => stopHoldDir('right')}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-[#07090F]/75 text-slate-200 backdrop-blur-md active:bg-cyan-400/25"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Bottom-Right Mobile/Mouse Action Button [E] */}
        <div className="absolute right-3.5 bottom-3.5 z-10 flex items-center gap-2">
          <button
            type="button"
            aria-label="Tương tác [E]"
            onClick={handleInteract}
            className={`inline-flex items-center gap-1.5 rounded-2xl border px-4 py-2.5 text-xs font-bold backdrop-blur-xl transition ${
              facingObject
                ? 'border-cyan-300/70 bg-cyan-400/30 text-cyan-50 shadow-[0_0_24px_rgba(6,182,212,0.45)]'
                : 'border-white/15 bg-[#07090F]/75 text-slate-300'
            }`}
          >
            <Hand className="h-4 w-4" />
            [E]
          </button>
        </div>

        {/* Crisp Iris / Flash Wild Encounter Transition Overlay */}
        <AnimatePresence>
          {encounterFlash && (
            <motion.div
              initial={{ opacity: 0, scale: 1.4 }}
              animate={{ opacity: [0, 1, 0.95], scale: [1.4, 1, 0.95] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.36 }}
              className="absolute inset-0 z-30 flex items-center justify-center bg-radial from-cyan-400/35 via-[#07090F]/90 to-black backdrop-blur-sm"
            >
              <div className="rounded-3xl border border-cyan-300/60 bg-[#07090F]/90 px-8 py-5 text-center shadow-[0_0_60px_rgba(6,182,212,0.5)]">
                <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-amber-300 uppercase">
                  ANOMALY ENCOUNTER
                </p>
                <p className="mt-1 text-lg font-extrabold text-slate-50">
                  {encounterFlash}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Phase 5 Slide-Out [TAB] / [ESC] Field Menu Drawer */}
        <FieldMenuDrawer
          open={fieldMenuOpen}
          initialTab={fieldMenuTab}
          save={save}
          onClose={() => {
            setFieldMenuOpen(false);
            setMuted(rpgAudioVfx.isMuted());
          }}
          onUpdateSave={onUpdateSave}
          onUpgradeArmory={onUpgradeArmory}
          onReturnToTitle={onReturnToTitle}
          onResetCharacter={onResetCharacter}
        />
      </div>
    </section>
  );
}
