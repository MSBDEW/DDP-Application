import type { Action, GameState } from '../game/economy';
export interface DataStore {
  getState(): GameState;
  dispatch(a: Action): string | undefined;
  subscribe(fn: () => void): () => void;
  reset(): void;
  /** 'shared' = one city for every device (artifact database); 'local' = this browser only. */
  mode?: 'shared' | 'local';
  status?: 'loading' | 'live' | 'slow' | 'readonly' | 'error' | 'outdated';
  ready?: boolean;
}
