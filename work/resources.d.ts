declare const resources: Record<string,string>;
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
    triggerUlt: () => void;
    returnToLobby: () => void;
    saveMeta: () => void;
  }
}
