import {
  QUICK_SHIFT_RECORDS_KEY,
  loadQuickShiftRecords,
  validQuickShiftRecords,
} from './quick-shift-rules.ts';
import {
  QUICK_SHIFT_CONTINUE_KEY,
  loadQuickShiftContinue,
  validQuickShiftContinue,
} from './quick-shift.ts';
import {
  WEAPON_UNLOCKS_KEY,
  loadWeaponUnlocks,
  migrateWeaponUnlocks,
  validWeaponUnlocks,
} from './weapon-unlocks.ts';
import { BOSS_REMIXES_KEY, loadBossRemixes, validBossRemixes } from './boss-remix-rules.ts';
import { RUN_REWARDS_KEY, loadRunRewards, validRunRewards } from './run-rewards.ts';
import { GOAL_RUN_KEY, loadGoalRun, validGoalRun } from './goal-run.ts';
import {
  TRACKED_GOAL_KEY,
  loadTrackedGoal,
  validTrackedGoal,
  trackedGoal,
} from './tracked-goal.ts';
import { loadCheckpoint } from './rules.ts';
import {
  FINALE_PROGRESS_KEY,
  loadFinaleProgress,
  validFinaleProgress,
} from './finale-progression.ts';
import {
  UPRISING_RECORDS_KEY,
  loadUprisingRecords,
  validUprisingRecords,
} from './uprising-model.ts';
import { SECURITY_KEY, loadSecurityProfile, validSecurityProfile } from './security.ts';
import { SHAFT_PROFILE_KEY, loadShaftProfile, validShaftProfile } from './maintenance-trials.ts';
import { RECOIL_TRIALS_KEY, loadRecoilProfile, validRecoilProfile } from './recoil-trial-rules.ts';
import { GAUNTLET_KEY, loadGauntletRecords, validGauntletRecords } from './gauntlet-rules.ts';
import {
  RECOIL_GHOSTS_KEY,
  loadRecoilGhosts,
  serializeRecoilGhosts,
  validRecoilGhosts,
} from './recoil-race-rules.ts';
import {
  DISCOVERIES_KEY,
  WORKSHOP_BUILD_KEY,
  discoverBuild,
  loadDiscoveries,
  workshopBuild,
} from './workshop-build.ts';
import { LOGBOOK_KEY, loadLogbook, migrateLogbook } from './logbook-progress.ts';
import { COMMENDATIONS_KEY, loadCommendations } from './commendations.ts';
import { COSMETICS_KEY, loadCosmetics } from './cosmetics.ts';
import {
  APPEARANCE_SEEN_KEY,
  APPEARANCE_ITEMS_SEEN_KEY,
  loadSeenAppearances,
  loadSeenAppearanceItems,
} from './appearance-notices.ts';
import { ARCHIVE_KEY, migrateArchive, validArchive, encounterArchive } from './archive.ts';
import { MILESTONES_KEY, loadMilestones, validMilestones, unlockGoals } from './longevity.ts';
import { VICTORIES_KEY, loadEncounters } from './practice.ts';
import { RUN_HISTORY_KEY, loadRunHistory } from './run-history.ts';
import { DAILY_BESTS_KEY, dailyForDate, dailyFromSeed, isUnsupportedDailySeed } from './daily.ts';
import { BLUEPRINTS_KEY, loadBlueprints, validBlueprintSlots } from './blueprints.ts';
import {
  PRACTICE_RECORDS_KEY,
  loadPracticeRecords,
  validPracticeRecords,
} from './practice-records.ts';

export const PROGRESS_KEY = 'rf-progress-v1';
export const CHECKPOINT_KEY = 'rf-checkpoint-v5';
export const DAILY_CHECKPOINT_KEY = 'rf-daily-checkpoint-v1';
export const DAILY_REWARDS_KEY = 'rf-daily-rewards-v1';
export function attemptKey(seed: string) {
  return dailyFromSeed(seed) || isUnsupportedDailySeed(seed) ? DAILY_CHECKPOINT_KEY : CHECKPOINT_KEY;
}
export function rewardKey(seed: string) {
  return attemptKey(seed) === DAILY_CHECKPOINT_KEY ? DAILY_REWARDS_KEY : RUN_REWARDS_KEY;
}
// Nine tools across three courses can retain 27 full-resolution race ghosts.
// Keep their original frame budget while leaving a strict import-size bound.
export const BACKUP_LIMIT = 2 * 1024 * 1024;
export const BACKUP_TOO_LARGE = 'This backup is too large (maximum ' + BACKUP_LIMIT / 1024 / 1024 + ' MB).';
export const PROGRESS_KEYS = [
  QUICK_SHIFT_CONTINUE_KEY,
  QUICK_SHIFT_RECORDS_KEY,
  FINALE_PROGRESS_KEY,
  BOSS_REMIXES_KEY,
  WEAPON_UNLOCKS_KEY,
  RUN_REWARDS_KEY,
  DAILY_REWARDS_KEY,
  GOAL_RUN_KEY,
  TRACKED_GOAL_KEY,
  UPRISING_RECORDS_KEY,
  CHECKPOINT_KEY,
  DAILY_CHECKPOINT_KEY,
  DISCOVERIES_KEY,
  LOGBOOK_KEY,
  COMMENDATIONS_KEY,
  COSMETICS_KEY,
  APPEARANCE_SEEN_KEY,
  APPEARANCE_ITEMS_SEEN_KEY,
  ARCHIVE_KEY,
  MILESTONES_KEY,
  VICTORIES_KEY,
  RUN_HISTORY_KEY,
  DAILY_BESTS_KEY,
  WORKSHOP_BUILD_KEY,
  BLUEPRINTS_KEY,
  PRACTICE_RECORDS_KEY,
  SHAFT_PROFILE_KEY,
  RECOIL_TRIALS_KEY,
  RECOIL_GHOSTS_KEY,
  SECURITY_KEY,
  GAUNTLET_KEY,
] as const;
export type ProgressValues = Record<(typeof PROGRESS_KEYS)[number], unknown>;
export type SaveState = 'saved' | 'saving' | 'unavailable' | 'conflict' | 'unreadable';
type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export type ProgressLock = <T>(action: () => T) => Promise<T>;
interface StoredProgress {
  version: 1;
  revision: string;
  values: ProgressValues;
  previous?: ProgressValues;
  previousRaw?: string | null;
}
export interface ProgressBackup {
  format: 'recoil-foundry-progress';
  version: 1;
  createdAt: string;
  gameVersion: string;
  values: ProgressValues;
}
const object = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
const copy = <T>(v: T): T => structuredClone(v);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const keysOnly = (v: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(v).every((k) => keys.includes(k));
function safeTree(v: unknown, depth = 0): boolean {
  if (depth > 24) return false;
  if (v && typeof v === 'object')
    return Object.entries(v).every(
      ([k, x]) => !['__proto__', 'prototype', 'constructor'].includes(k) && safeTree(x, depth + 1),
    );
  return typeof v !== 'number' || Number.isFinite(v);
}
function dailyRecords(raw: unknown): Record<string, number> {
  if (!object(raw)) return {};
  return Object.fromEntries(
    Object.entries(raw).filter(([seed, time]) => {
      const date = /^RF-D[1-9]\d*-(\d{4}-\d{2}-\d{2})$/.exec(seed)?.[1];
      return date && dailyForDate(date) && Number.isSafeInteger(time) && (time as number) > 0;
    }),
  ) as Record<string, number>;
}
export function mergeDailyRecords(raw: unknown, current: Record<string, number>) {
  const archived = Object.entries(dailyRecords(raw))
    .filter(([seed]) => !dailyFromSeed(seed))
    .sort(([a], [b]) => b.slice(-10).localeCompare(a.slice(-10)))
    .slice(0, Math.max(0, 2000 - Object.keys(current).length));
  return Object.fromEntries([...archived, ...Object.entries(current)]);
}
function normalize(read: (key: string) => unknown): ProgressValues {
  const shared = loadCheckpoint(
    read(CHECKPOINT_KEY) ?? read('rf-checkpoint-v4') ?? read('rf-checkpoint-v3'),
  );
  // A pre-split profile has one room-entry save. Move it inside the existing
  // profile transaction, including archived Daily dates, on the first write.
  const legacyDaily = shared && attemptKey(shared.seed) === DAILY_CHECKPOINT_KEY ? shared : null;
  const daily = loadCheckpoint(read(DAILY_CHECKPOINT_KEY)) ?? legacyDaily;
  const checkpoint = legacyDaily ? null : shared;
  const rewards = loadRunRewards(read(RUN_REWARDS_KEY));
  const legacyLedger = rewards && rewardKey(rewards.seed) === DAILY_REWARDS_KEY ? rewards : null;
  const discovered = discoverBuild(discoverBuild(
    loadDiscoveries(read(DISCOVERIES_KEY)),
    checkpoint?.mods ?? [],
    checkpoint?.legacyMods,
  ), daily?.mods ?? [], daily?.legacyMods);
  const earned = loadCommendations(read(COMMENDATIONS_KEY));
  const victories = loadEncounters(read(VICTORIES_KEY));
  const history = loadRunHistory(read(RUN_HISTORY_KEY));
  const book = migrateLogbook(read(LOGBOOK_KEY), checkpoint ?? daily, history, victories);
  const values: ProgressValues = {
    [QUICK_SHIFT_CONTINUE_KEY]: loadQuickShiftContinue(read(QUICK_SHIFT_CONTINUE_KEY)),
    [QUICK_SHIFT_RECORDS_KEY]: loadQuickShiftRecords(read(QUICK_SHIFT_RECORDS_KEY)),
    [FINALE_PROGRESS_KEY]: loadFinaleProgress(read(FINALE_PROGRESS_KEY)),
    [WEAPON_UNLOCKS_KEY]: migrateWeaponUnlocks(
      read(WEAPON_UNLOCKS_KEY),
      checkpoint ?? daily,
      history,
      book,
      earned,
      loadSecurityProfile(read(SECURITY_KEY)).unlocked > 0,
      victories.map((v) => v.kind),
    ),
    [BOSS_REMIXES_KEY]: loadBossRemixes(read(BOSS_REMIXES_KEY)),
    [RUN_REWARDS_KEY]: legacyLedger ? null : rewards,
    [DAILY_REWARDS_KEY]: loadRunRewards(read(DAILY_REWARDS_KEY)) ?? legacyLedger,
    [GOAL_RUN_KEY]: loadGoalRun(read(GOAL_RUN_KEY)),
    [TRACKED_GOAL_KEY]: loadTrackedGoal(read(TRACKED_GOAL_KEY)),
    [CHECKPOINT_KEY]: checkpoint,
    [DAILY_CHECKPOINT_KEY]: daily,
    [UPRISING_RECORDS_KEY]: loadUprisingRecords(read(UPRISING_RECORDS_KEY)),
    [DISCOVERIES_KEY]: discovered,
    [LOGBOOK_KEY]: book,
    [COMMENDATIONS_KEY]: earned,
    [COSMETICS_KEY]: loadCosmetics(read(COSMETICS_KEY), earned),
    [APPEARANCE_SEEN_KEY]: loadSeenAppearances(read(APPEARANCE_SEEN_KEY), earned),
    [APPEARANCE_ITEMS_SEEN_KEY]: loadSeenAppearanceItems(read(APPEARANCE_ITEMS_SEEN_KEY), earned),
    [ARCHIVE_KEY]: encounterArchive(migrateArchive(read(ARCHIVE_KEY), discovered, book, earned), [
      ...loadBossRemixes(read(BOSS_REMIXES_KEY)).seen.map((id) => 'remix:' + id),
      ...unlockGoals(
        book,
        earned,
        victories.map((v) => v.kind),
        read(MILESTONES_KEY),
      )
        .filter((g) => g.unlocked)
        .map((g) => 'mod:' + g.id + ':unlocked'),
    ]),
    [MILESTONES_KEY]: loadMilestones(read(MILESTONES_KEY)),
    [VICTORIES_KEY]: victories,
    [RUN_HISTORY_KEY]: history,
    [DAILY_BESTS_KEY]: dailyRecords(read(DAILY_BESTS_KEY)),
    [WORKSHOP_BUILD_KEY]: workshopBuild(read(WORKSHOP_BUILD_KEY), discovered),
    [BLUEPRINTS_KEY]: loadBlueprints(read(BLUEPRINTS_KEY)),
    [PRACTICE_RECORDS_KEY]: loadPracticeRecords(read(PRACTICE_RECORDS_KEY)),
    [SHAFT_PROFILE_KEY]: loadShaftProfile(read(SHAFT_PROFILE_KEY)),
    [RECOIL_TRIALS_KEY]: loadRecoilProfile(read(RECOIL_TRIALS_KEY)),
    [RECOIL_GHOSTS_KEY]: serializeRecoilGhosts(read(RECOIL_GHOSTS_KEY)),
    [GAUNTLET_KEY]: loadGauntletRecords(read(GAUNTLET_KEY)),
    [SECURITY_KEY]: loadSecurityProfile(
      read(SECURITY_KEY),
      !!checkpoint?.overtime ||
        !!loadLogbook(read(LOGBOOK_KEY)).escaped ||
        !!loadLogbook(read(LOGBOOK_KEY)).shutdown ||
        history.some((r) => r.outcome === 'won'),
    ),
  };
  if (
    !trackedGoal(
      {
        weapons: loadWeaponUnlocks(values[WEAPON_UNLOCKS_KEY]),
        security: loadSecurityProfile(values[SECURITY_KEY]),
        book: loadLogbook(values[LOGBOOK_KEY]),
        earned,
        victories: victories.map((v) => v.kind),
        discovered,
        revealed: migrateArchive(values[ARCHIVE_KEY], discovered, book, earned).encountered,
        milestones: values[MILESTONES_KEY],
      },
      values[TRACKED_GOAL_KEY],
    )
  )
    values[TRACKED_GOAL_KEY] = null;
  return values;
}
export function validateProgress(raw: unknown): ProgressValues | null {
  try {
    if (
      !object(raw) ||
      !safeTree(raw) ||
      !keysOnly(raw, PROGRESS_KEYS) ||
      !PROGRESS_KEYS.every(
        (k) =>
          k === QUICK_SHIFT_CONTINUE_KEY ||
          k === DAILY_CHECKPOINT_KEY ||
          k === DAILY_REWARDS_KEY ||
          k === QUICK_SHIFT_RECORDS_KEY ||
          k === FINALE_PROGRESS_KEY ||
          k === BOSS_REMIXES_KEY ||
          k === WEAPON_UNLOCKS_KEY ||
          k === RUN_REWARDS_KEY ||
          k === GOAL_RUN_KEY ||
          k === TRACKED_GOAL_KEY ||
          k === UPRISING_RECORDS_KEY ||
          k === BLUEPRINTS_KEY ||
          k === PRACTICE_RECORDS_KEY ||
          k === SHAFT_PROFILE_KEY ||
          k === RECOIL_TRIALS_KEY ||
          k === RECOIL_GHOSTS_KEY ||
          k === GAUNTLET_KEY ||
          k === SECURITY_KEY ||
          k === APPEARANCE_SEEN_KEY ||
          k === APPEARANCE_ITEMS_SEEN_KEY ||
          k === ARCHIVE_KEY ||
          k === MILESTONES_KEY ||
          Object.hasOwn(raw, k),
      )
    )
      return null;
    if (Object.hasOwn(raw, FINALE_PROGRESS_KEY) && !validFinaleProgress(raw[FINALE_PROGRESS_KEY]))
      return null;
    if (Object.hasOwn(raw, BOSS_REMIXES_KEY) && !validBossRemixes(raw[BOSS_REMIXES_KEY]))
      return null;
    if (Object.hasOwn(raw, WEAPON_UNLOCKS_KEY) && !validWeaponUnlocks(raw[WEAPON_UNLOCKS_KEY]))
      return null;
    if (Object.hasOwn(raw, RUN_REWARDS_KEY) && !validRunRewards(raw[RUN_REWARDS_KEY])) return null;
    if (Object.hasOwn(raw, DAILY_REWARDS_KEY) && raw[DAILY_REWARDS_KEY] !== null) {
      const ledger = loadRunRewards(raw[DAILY_REWARDS_KEY]);
      if (!ledger || !validRunRewards(raw[DAILY_REWARDS_KEY]) || rewardKey(ledger.seed) !== DAILY_REWARDS_KEY) return null;
    }
    if (Object.hasOwn(raw, GOAL_RUN_KEY) && !validGoalRun(raw[GOAL_RUN_KEY])) return null;
    if (Object.hasOwn(raw, TRACKED_GOAL_KEY) && !validTrackedGoal(raw[TRACKED_GOAL_KEY]))
      return null;
    if (
      Object.hasOwn(raw, QUICK_SHIFT_CONTINUE_KEY) &&
      raw[QUICK_SHIFT_CONTINUE_KEY] !== null &&
      !validQuickShiftContinue(raw[QUICK_SHIFT_CONTINUE_KEY])
    )
      return null;
    if (
      Object.hasOwn(raw, QUICK_SHIFT_RECORDS_KEY) &&
      !validQuickShiftRecords(raw[QUICK_SHIFT_RECORDS_KEY])
    )
      return null;
    const checkpoint = raw[CHECKPOINT_KEY];
    if (
      Object.hasOwn(raw, UPRISING_RECORDS_KEY) &&
      !validUprisingRecords(raw[UPRISING_RECORDS_KEY])
    )
      return null;
    if (Object.hasOwn(raw, ARCHIVE_KEY) && !validArchive(raw[ARCHIVE_KEY])) return null;
    if (Object.hasOwn(raw, MILESTONES_KEY) && !validMilestones(raw[MILESTONES_KEY])) return null;
    // Older profiles have not acknowledged the Appearance section yet.
    if (
      Object.hasOwn(raw, APPEARANCE_SEEN_KEY) &&
      (!Array.isArray(raw[APPEARANCE_SEEN_KEY]) ||
        !same(
          raw[APPEARANCE_SEEN_KEY],
          loadSeenAppearances(raw[APPEARANCE_SEEN_KEY], loadCommendations(raw[COMMENDATIONS_KEY])),
        ))
    )
      return null;
    if (Object.hasOwn(raw, SECURITY_KEY) && !validSecurityProfile(raw[SECURITY_KEY])) return null;
    if (
      Object.hasOwn(raw, APPEARANCE_ITEMS_SEEN_KEY) &&
      (!Array.isArray(raw[APPEARANCE_ITEMS_SEEN_KEY]) ||
        !same(
          raw[APPEARANCE_ITEMS_SEEN_KEY],
          loadSeenAppearanceItems(
            raw[APPEARANCE_ITEMS_SEEN_KEY],
            loadCommendations(raw[COMMENDATIONS_KEY]),
          ),
        ))
    )
      return null;
    if (Object.hasOwn(raw, SHAFT_PROFILE_KEY) && !validShaftProfile(raw[SHAFT_PROFILE_KEY]))
      return null;
    if (Object.hasOwn(raw, RECOIL_TRIALS_KEY) && !validRecoilProfile(raw[RECOIL_TRIALS_KEY]))
      return null;
    if (Object.hasOwn(raw, RECOIL_GHOSTS_KEY) && !validRecoilGhosts(raw[RECOIL_GHOSTS_KEY]))
      return null;
    if (Object.hasOwn(raw, GAUNTLET_KEY) && !validGauntletRecords(raw[GAUNTLET_KEY])) return null;
    // Pre-blueprint profiles and backups migrate to six empty slots.
    if (Object.hasOwn(raw, BLUEPRINTS_KEY) && !validBlueprintSlots(raw[BLUEPRINTS_KEY]))
      return null;
    if (
      Object.hasOwn(raw, PRACTICE_RECORDS_KEY) &&
      !validPracticeRecords(raw[PRACTICE_RECORDS_KEY])
    )
      return null;
    const saved = loadCheckpoint(checkpoint);
    if (checkpoint !== null && !saved) return null;
    if (Object.hasOwn(raw, DAILY_CHECKPOINT_KEY) && raw[DAILY_CHECKPOINT_KEY] !== null) {
      const daily = loadCheckpoint(raw[DAILY_CHECKPOINT_KEY]);
      if (!daily || attemptKey(daily.seed) !== DAILY_CHECKPOINT_KEY) return null;
      if (saved && attemptKey(saved.seed) === DAILY_CHECKPOINT_KEY) return null;
    }
    const arrays = [
      [DISCOVERIES_KEY, loadDiscoveries(raw[DISCOVERIES_KEY])],
      [COMMENDATIONS_KEY, loadCommendations(raw[COMMENDATIONS_KEY])],
      [VICTORIES_KEY, loadEncounters(raw[VICTORIES_KEY])],
      [RUN_HISTORY_KEY, loadRunHistory(raw[RUN_HISTORY_KEY])],
    ] as const;
    if (
      arrays.some(
        ([key, clean]) =>
          !Array.isArray(raw[key]) || (raw[key] as unknown[]).length !== clean.length,
      )
    )
      return null;
    const book = raw[LOGBOOK_KEY],
      cleanBook = loadLogbook(book);
    if (
      !object(book) ||
      !keysOnly(book, [
        'version',
        'enemies',
        'areas',
        'escaped',
        'stories',
        'disconnects',
        'shutdown',
        'annex',
      ]) ||
      book.version !== 1 ||
      typeof book.escaped !== 'boolean'
    )
      return null;
    for (const key of ['enemies', 'areas', 'stories', 'disconnects'] as const) {
      if (book[key] === undefined && ['stories', 'disconnects'].includes(key)) continue;
      if (!Array.isArray(book[key]) || book[key].length !== (cleanBook[key]?.length ?? 0))
        return null;
    }
    if (book.shutdown !== undefined && book.shutdown !== true) return null;
    if (book.annex !== undefined && book.annex !== true) return null;
    const cosmetics = raw[COSMETICS_KEY],
      cleanCosmetics = loadCosmetics(cosmetics, loadCommendations(raw[COMMENDATIONS_KEY]));
    if (
      !object(cosmetics) ||
      !keysOnly(cosmetics, ['gun', 'outfit']) ||
      cosmetics.gun !== cleanCosmetics.gun ||
      cosmetics.outfit !== cleanCosmetics.outfit
    )
      return null;
    if (
      !object(raw[DAILY_BESTS_KEY]) ||
      Object.keys(raw[DAILY_BESTS_KEY]).length > 2000 ||
      !same(raw[DAILY_BESTS_KEY], dailyRecords(raw[DAILY_BESTS_KEY]))
    )
      return null;
    const workshop = raw[WORKSHOP_BUILD_KEY];
    if (
      !Array.isArray(workshop) ||
      !same(workshop, workshopBuild(workshop, loadDiscoveries(raw[DISCOVERIES_KEY])))
    )
      return null;
    return normalize((k) => raw[k]);
  } catch {
    return null;
  }
}
export function parseProgressBackup(text: string): ProgressBackup {
  if (new TextEncoder().encode(text).byteLength > BACKUP_LIMIT) throw new Error(BACKUP_TOO_LARGE);
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('This file is not a valid JSON backup.');
  }
  if (
    !object(raw) ||
    raw.format !== 'recoil-foundry-progress' ||
    raw.version !== 1 ||
    !keysOnly(raw, ['format', 'version', 'createdAt', 'gameVersion', 'values']) ||
    typeof raw.gameVersion !== 'string' ||
    raw.gameVersion.length > 40 ||
    typeof raw.createdAt !== 'string' ||
    !Number.isFinite(Date.parse(raw.createdAt))
  )
    throw new Error('This is not a supported Recoil Foundry backup.');
  const values = validateProgress(raw.values);
  if (!values) throw new Error('The backup contains invalid progress. Nothing was changed.');
  return {
    format: 'recoil-foundry-progress',
    version: 1,
    createdAt: raw.createdAt,
    gameVersion: raw.gameVersion,
    values,
  };
}
export function progressSummary(values: ProgressValues) {
  const save = loadCheckpoint(values[CHECKPOINT_KEY]);
  const daily = loadCheckpoint(values[DAILY_CHECKPOINT_KEY]);
  const recoil = loadRecoilProfile(values[RECOIL_TRIALS_KEY]);
  const quick = loadQuickShiftContinue(values[QUICK_SHIFT_CONTINUE_KEY]);
  return {
    run: [save ? `Campaign · Room ${save.stage + 1}${save.security ? ' · Security ' + save.security.level : ''}${save.overtime ? ' · Overtime' : ''}${save.reward ? ' · upgrade waiting' : ''}` : '',
      daily ? `Daily ${daily.seed.slice(-10)} · Room ${daily.stage + 1}` : '',
      quick ? `Quick Shift · Room ${quick.state.round + 1} / 5` : '',
    ].filter(Boolean).join(' · ') || 'No saved run',
    upgrades: loadDiscoveries(values[DISCOVERIES_KEY]).length,
    victories: loadEncounters(values[VICTORIES_KEY]).length,
    commendations: loadCommendations(values[COMMENDATIONS_KEY]).length,
    runs: loadRunHistory(values[RUN_HISTORY_KEY]).length,
    blueprints: loadBlueprints(values[BLUEPRINTS_KEY]).filter(Boolean).length,
    practiceRecords: loadPracticeRecords(values[PRACTICE_RECORDS_KEY]).length,
    shaftTrials: loadShaftProfile(values[SHAFT_PROFILE_KEY]).unlocks.length,
    recoilTrials: recoil.clears.length,
    recoilRecords: recoil.records.length,
    recoilGhosts: loadRecoilGhosts(values[RECOIL_GHOSTS_KEY]).length,
    quickRun: quick ? quick.state.round + 1 : null,
    quickRecords: loadQuickShiftRecords(values[QUICK_SHIFT_RECORDS_KEY]).filter(
      (r) => r.outcome === 'won',
    ).length,
    gauntletRecords: loadGauntletRecords(values[GAUNTLET_KEY]).length,
    bossRemixes: loadBossRemixes(values[BOSS_REMIXES_KEY]).seen.length,
    security: loadSecurityProfile(values[SECURITY_KEY]).unlocked,
  };
}

// All progress lives in one atomic localStorage value. Import never writes a
// subset of the profile. Browser Web Locks serialize competing tab commits.
export class ProgressStore {
  state: SaveState = 'saved';
  dirty = false;
  onChange: () => void = () => {};
  private storage: () => StorageLike;
  private lock: ProgressLock;
  private values: ProgressValues;
  private previous?: ProgressValues;
  private previousRaw?: string | null;
  private unreadable = false;
  private expected: string | null | undefined;
  private queue: Promise<boolean> = Promise.resolve(true);
  private pending = 0;
  restoring = false;
  private serial = 0;
  private revision: () => string;
  constructor(
    storage: () => StorageLike,
    lock: ProgressLock = async (action) => action(),
    revision: () => string = () => crypto.randomUUID(),
  ) {
    this.storage = storage;
    this.revision = revision;
    this.lock = lock;
    this.values = normalize(() => null);
    const readStored = (key: string) => {
      try {
        return storage().getItem(key);
      } catch {
        this.expected = undefined;
        throw new Error('Storage unavailable');
      }
    };
    try {
      this.expected = readStored(PROGRESS_KEY);
      if (this.expected !== null) {
        const raw = JSON.parse(this.expected);
        const values =
          raw?.version === 1 && typeof raw.revision === 'string'
            ? validateProgress(raw.values)
            : null;
        if (!values) {
          this.unreadable = true;
          this.state = 'unreadable';
          return;
        }
        this.values = values;
        this.previous = raw.previous ? (validateProgress(raw.previous) ?? undefined) : undefined;
        this.previousRaw =
          typeof raw.previousRaw === 'string' || raw.previousRaw === null
            ? raw.previousRaw
            : undefined;
      } else {
        const legacy = new Map<string, unknown>();
        let unreadable = false;
        for (const key of [...PROGRESS_KEYS, 'rf-checkpoint-v4', 'rf-checkpoint-v3']) {
          const raw = readStored(key);
          if (raw !== null) {
            try {
              legacy.set(key, JSON.parse(raw));
            } catch {
              unreadable = true;
            }
          }
        }
        const oldSlot = legacy.get(CHECKPOINT_KEY) ?? legacy.get('rf-checkpoint-v4') ?? legacy.get('rf-checkpoint-v3');
        if (oldSlot != null && !loadCheckpoint(oldSlot)) unreadable = true;
        this.values = normalize((k) => legacy.get(k));
        if (unreadable) {
          this.state = 'unreadable';
          this.unreadable = true;
        }
      }
    } catch {
      this.state =
        this.expected !== undefined && this.expected !== null ? 'unreadable' : 'unavailable';
      this.unreadable = this.state === 'unreadable';
    }
  }
  owns(key: string) {
    return (PROGRESS_KEYS as readonly string[]).includes(key);
  }
  read(key: string): unknown {
    return this.owns(key) ? copy(this.values[key as keyof ProgressValues]) : null;
  }
  snapshot() {
    return copy(this.values);
  }
  get canUndo() {
    return !!this.previous || this.previousRaw !== undefined;
  }
  get canRestore() {
    return this.expected !== undefined && this.state !== 'conflict';
  }
  get blocked() {
    return this.state === 'conflict' || this.unreadable || this.expected === undefined;
  }
  private notify(state: SaveState) {
    this.state = state;
    this.onChange();
  }
  checkExternal() {
    if (this.pending || this.state === 'unreadable') return;
    try {
      if (this.storage().getItem(PROGRESS_KEY) !== this.expected) this.notify('conflict');
    } catch {
      this.notify('unavailable');
    }
  }
  write(key: string, value: unknown): Promise<boolean> {
    if (!this.owns(key) || this.restoring) return Promise.resolve(false);
    this.values[key as keyof ProgressValues] = copy(value);
    this.dirty = true;
    return this.enqueue(copy(this.values));
  }
  retry() {
    return this.enqueue(copy(this.values));
  }
  settled() {
    return this.queue;
  }
  backup(gameVersion: string) {
    const values = validateProgress(this.values);
    if (!values)
      throw new Error(
        'This tab’s progress could not be validated for export. Reload to read the saved copy.',
      );
    const payload =
      {
        format: 'recoil-foundry-progress',
        version: 1,
        createdAt: new Date().toISOString(),
        gameVersion,
        values,
      } satisfies ProgressBackup;
    const encoded = JSON.stringify(payload);
    if (new TextEncoder().encode(encoded).byteLength > BACKUP_LIMIT) throw new Error(BACKUP_TOO_LARGE);
    return encoded;
  }
  restore(backup: ProgressBackup) {
    const valid = validateProgress(backup.values);
    if (!valid || backup.format !== 'recoil-foundry-progress' || backup.version !== 1)
      return Promise.resolve(false);
    return this.enqueue(valid, true);
  }
  undo() {
    return this.canUndo
      ? this.enqueue(copy(this.previous ?? this.values), true, true)
      : Promise.resolve(false);
  }
  private enqueue(values: ProgressValues, restore = false, undo = false) {
    if (this.restoring || (restore ? !this.canRestore : this.blocked)) {
      this.onChange();
      return Promise.resolve(false);
    }
    const serial = ++this.serial;
    if (restore) this.restoring = true;
    const unreadable = this.unreadable;
    let restoredUnreadable = false;
    this.pending++;
    this.notify('saving');
    this.queue = this.queue
      .then(() =>
        this.lock(() => {
          if (this.state === 'conflict') return false;
          if (this.storage().getItem(PROGRESS_KEY) !== this.expected) {
            this.notify('conflict');
            return false;
          }
          if (undo && this.previousRaw !== undefined) {
            if (this.previousRaw === null) this.storage().removeItem(PROGRESS_KEY);
            else this.storage().setItem(PROGRESS_KEY, this.previousRaw);
            this.expected = this.previousRaw;
            this.previousRaw = undefined;
            this.previous = undefined;
            this.values = normalize(() => null);
            this.unreadable = restoredUnreadable = true;
            this.dirty = false;
            return true;
          }
          const previous = restore
            ? undo || unreadable
              ? undefined
              : copy(this.values)
            : this.previous;
          const previousRaw = restore ? (unreadable ? this.expected : undefined) : this.previousRaw;
          const record: StoredProgress = {
            version: 1,
            revision: this.revision(),
            values,
            ...(previous ? { previous } : {}),
            ...(previousRaw !== undefined ? { previousRaw } : {}),
          };
          const raw = JSON.stringify(record);
          this.storage().setItem(PROGRESS_KEY, raw);
          this.expected = raw;
          this.previous = previous;
          this.previousRaw = previousRaw;
          if (restore) {
            this.values = copy(values);
            this.unreadable = false;
          }
          if (serial === this.serial) this.dirty = false;
          return true;
        }),
      )
      .catch(() => {
        this.notify('unavailable');
        return false;
      })
      .then((ok) => {
        this.pending--;
        if (restore) this.restoring = false;
        if (ok && !this.pending) this.notify(restoredUnreadable ? 'unreadable' : 'saved');
        return ok;
      });
    return this.queue;
  }
}
