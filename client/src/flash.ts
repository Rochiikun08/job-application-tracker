export interface FlashState {
    flash: string;
  }
  
  export function flashState(flash: string): FlashState {
    return { flash };
  }
  
  // Location state is untyped, so check before trusting it
  export function readFlash(state: unknown): string | null {
    if (typeof state === "object" && state !== null && "flash" in state) {
      const value = (state as FlashState).flash;
      return typeof value === "string" ? value : null;
    }
    return null;
  }