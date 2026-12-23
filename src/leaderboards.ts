// Playgama season leaderboard ("vr-best"): higher score = faster lap.
// Platform-only; every call fails soft so local play is untouched.
import type bridge from "@playgama/bridge";
const sdk = (window as any).bridge as typeof bridge | undefined;

const LB_ID = "vr-best";
const OFFSET = 1_000_000; // score = OFFSET - ms; safe for any lap under ~16 min
export const scoreFor = (ms: number) => Math.max(1, Math.round(OFFSET - ms));

export interface LbRow { rank: number; name: string; score: number; }

export async function submitBest(ms: number): Promise<boolean> {
  if (!Number.isFinite(ms) || ms <= 0 || !sdk?.leaderboards) return false;
  try {
    await sdk.leaderboards.setScore(LB_ID, scoreFor(ms));
    return true;
  } catch {
    return false; // unsupported platform / offline: silent no-op
  }
}

export async function fetchTop(): Promise<LbRow[]> {
  if (!sdk?.leaderboards) return [];
  try {
    const rows = await sdk.leaderboards.getEntries(LB_ID);
    return (rows || []).slice(0, 5).map((r) => ({
      rank: Number(r.rank) || 0,
      name: r.name || "Driver",
      score: Number(r.score) || 0,
    }));
  } catch {
    return [];
  }
}
