declare const resources: Record<string,string>;
declare const paladinPack: {
  names: string[], parent: number[], offsets: number[], inverse: string,
  low: string, high: string, texture: string,
  clips: Record<string, { id: string, seconds: number, frames: number, data: string }>
};
declare const heroPacks: Record<string, typeof paladinPack | string>;
declare var webkitAudioContext: typeof AudioContext | undefined;
interface Navigator { readonly standalone?: boolean }
interface Window {
  __FROSTFALL__?: {
    getGame: () => ReturnType<typeof createGame>;
    getMeta: () => ReturnType<typeof createGame.createMeta>;
    stats: () => ReturnType<ReturnType<typeof createView>['stats']> | null;
    audioState: () => ReturnType<ReturnType<typeof createAudioEngine>['getState']> | null;
    startMode: (mode: string) => void;
    selectRealm: (id: string) => void;
    selectClass: (id: string) => void;
    openShop: () => void;
    openGear: () => void;
    openCodex: () => void;
    openSettings: () => void;
    setHeroQuality: (quality: 'auto' | 'high' | 'lite') => void;
    setPaladinQuality: (quality: 'auto' | 'high' | 'lite') => void;
    triggerUlt: () => void;
    returnToLobby: () => void;
    saveMeta: () => void;
  }
}
