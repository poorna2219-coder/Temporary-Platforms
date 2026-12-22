const STORAGE_KEY = 'neon_void_progression_v1';

export const ACHIEVEMENTS = Object.freeze({
  FIRST_RIFT: { id: 'FIRST_RIFT', title: 'RIFT WALKER', desc: 'Complete your first sector.' },
  FLAWLESS: { id: 'FLAWLESS', title: 'UNTOUCHABLE', desc: 'Clear a sector with 0 deaths.' },
  SPEED_RUNNER: { id: 'SPEED_RUNNER', title: 'HYPER VELOCITY', desc: 'Clear a sector in under 18s.' },
  ARCHITECT: { id: 'ARCHITECT', title: 'MINIMALIST', desc: 'Clear a sector using 3 or fewer platforms.' },
  THREE_STAR: { id: 'THREE_STAR', title: 'DIMENSION MASTER', desc: 'Earn a 3-star rating on any sector.' },
});

/**
 * ProgressionManager calculates sector scores, 3-star ratings,
 * best score/time records, and challenge achievements.
 */
export class ProgressionManager {
  constructor() {
    this.records = this._load();
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { sectors: {}, achievements: [], unlockedIds: [1] };
      const parsed = JSON.parse(raw);
      return {
        sectors: parsed.sectors || {},
        achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
        unlockedIds: Array.isArray(parsed.unlockedIds) && parsed.unlockedIds.length > 0
          ? parsed.unlockedIds
          : [1],
      };
    } catch {
      return { sectors: {}, achievements: [], unlockedIds: [1] };
    }
  }

  _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.records));
    } catch {
      // Ignore storage errors
    }
  }

  getSectorRecord(sectorId) {
    return this.records.sectors[sectorId] || { bestScore: 0, bestTime: null, bestStars: 0 };
  }

  isLevelUnlocked(sectorId) {
    return this.records.unlockedIds.includes(sectorId);
  }

  unlockLevel(sectorId) {
    if (!this.records.unlockedIds.includes(sectorId)) {
      this.records.unlockedIds.push(sectorId);
      this._save();
    }
  }

  /**
   * Evaluate a completed sector run, update best records, and unlock achievements.
   */
  evaluateRun({ sectorId, completionTime, platformsCreated, platformsUsed, deaths }) {
    const portalPoints = 500;
    const speedBonus = Math.max(0, Math.round((45 - completionTime) * 18));
    const efficiencyBonus =
      platformsCreated <= 3 ? 300 : platformsUsed === platformsCreated ? 150 : 50;
    const deathPenalty = deaths * 100;

    const totalScore = Math.max(100, portalPoints + speedBonus + efficiencyBonus - deathPenalty);

    let stars = 1;
    if (deaths === 0 && totalScore >= 950) {
      stars = 3;
    } else if (deaths <= 1 && totalScore >= 700) {
      stars = 2;
    }

    const prev = this.getSectorRecord(sectorId);
    const isNewBestScore = totalScore > prev.bestScore;
    const isNewBestTime = prev.bestTime === null || completionTime < prev.bestTime;

    const updated = {
      bestScore: Math.max(prev.bestScore, totalScore),
      bestTime:
        prev.bestTime === null ? completionTime : Math.min(prev.bestTime, completionTime),
      bestStars: Math.max(prev.bestStars, stars),
    };
    this.records.sectors[sectorId] = updated;
    this.unlockLevel(sectorId + 1);

    // Check achievements
    const newlyUnlocked = [];
    const tryUnlock = (ach) => {
      if (!this.records.achievements.includes(ach.id)) {
        this.records.achievements.push(ach.id);
        newlyUnlocked.push(ach);
      }
    };

    tryUnlock(ACHIEVEMENTS.FIRST_RIFT);
    if (deaths === 0) tryUnlock(ACHIEVEMENTS.FLAWLESS);
    if (completionTime < 18) tryUnlock(ACHIEVEMENTS.SPEED_RUNNER);
    if (platformsCreated <= 3) tryUnlock(ACHIEVEMENTS.ARCHITECT);
    if (stars === 3) tryUnlock(ACHIEVEMENTS.THREE_STAR);

    this._save();

    return {
      portalPoints,
      speedBonus,
      efficiencyBonus,
      deathPenalty,
      totalScore,
      stars,
      completionTime,
      bestScore: updated.bestScore,
      bestTime: updated.bestTime,
      isNewBestScore,
      isNewBestTime,
      newlyUnlocked,
    };
  }
}
