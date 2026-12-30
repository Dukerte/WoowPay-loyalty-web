import { hasSupabase, selectMany, rpcCall } from '../lib/supabase';
import type { Prize, UserType } from '../types';

interface DbPrize {
  id:          string;
  label:       string;
  short_label: string;
  emoji:       string;
  color:       string;
  description: string;
  weight:      number;
  enabled:     boolean;
}

const LOAD_ATTEMPTS  = 3;
const RETRY_DELAY_MS = 700;

const toPrize = (r: DbPrize): Prize => ({
  id:         r.id,
  label:      r.label,
  shortLabel: r.short_label,
  emoji:      r.emoji,
  desc:       r.description,
  color:      r.color,
  weight:     r.weight,
});

async function loadOnce(userType: UserType, code?: string): Promise<Prize[]> {
  // Per-client wheel: prizes flagged eligible_only (e.g. ₮500,000 cash)
  // are returned only for clients the admin has marked eligible.
  if (code) {
    const mine = await rpcCall<DbPrize[]>('get_prizes_for_code', { p_code: code.toUpperCase() });
    if (mine && mine.length) return mine.map(toPrize);
  }

  // No code / RPC failed: public prize list WITHOUT any eligible-only
  // prize, so a failure can never expose it to everyone.
  const rows = await selectMany<DbPrize>(
    'prizes',
    { user_type: `eq.${userType}`, enabled: 'eq.true', eligible_only: 'eq.false' },
    'sort_order.asc'
  );
  return rows.map(toPrize);
}

/**
 * Fetch the prize list + odds for a user type from Supabase (admin-editable).
 * Retries a few times, then returns [] so the caller can ask the user to try
 * again. There is deliberately no built-in prize list: one used to exist, and
 * whenever loading failed, clients won prizes WooW Pay doesn't offer.
 */
export async function fetchPrizes(userType: UserType, code?: string): Promise<Prize[]> {
  if (!hasSupabase()) return [];

  for (let attempt = 1; attempt <= LOAD_ATTEMPTS; attempt++) {
    try {
      const prizes = await loadOnce(userType, code);
      if (prizes.length) return prizes;
    } catch { /* network error — retry below */ }
    if (attempt < LOAD_ATTEMPTS) await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
  }
  return [];
}
