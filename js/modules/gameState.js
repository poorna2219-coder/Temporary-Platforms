import { GAME_STATES } from '../config/constants.js';

const VALID_STATES = new Set(Object.values(GAME_STATES));

/**
 * GameStateManager coordinates high-level game lifecycle transitions across:
 * MAIN_MENU, PLAYING, PAUSED, LEVEL_COMPLETE, and GAME_OVER.
 */
export class GameStateManager {
  constructor(initialState = GAME_STATES.MAIN_MENU) {
    if (!VALID_STATES.has(initialState)) {
      throw new Error(`Invalid initial game state: ${initialState}`);
    }

    this.currentState = initialState;
    this.previousState = null;
    this.metadata = {};
    this.listeners = new Set();
  }

  getState() {
    return this.currentState;
  }

  is(state) {
    return this.currentState === state;
  }

  setState(nextState, metadata = {}) {
    if (!VALID_STATES.has(nextState)) {
      throw new Error(`Attempted transition to unknown state: ${nextState}`);
    }

    if (this.currentState === nextState) {
      this.metadata = { ...this.metadata, ...metadata };
      return false;
    }

    this.previousState = this.currentState;
    this.currentState = nextState;
    this.metadata = { ...metadata };

    for (const listener of this.listeners) {
      listener(this.currentState, this.previousState, this.metadata);
    }

    return true;
  }

  subscribe(listener) {
    if (typeof listener !== 'function') {
      throw new Error('State listener must be a function.');
    }
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}
