declare const resources: Record<string,string>;
interface Navigator { readonly standalone?: boolean }
interface Window {
  __FROSTFALL__?: {
    getGame: () => ReturnType<typeof createGame>;
    getMeta: () => ReturnType<typeof createGame.createMeta>;
    stats: () => ReturnType<ReturnType<typeof createView>['stats']> | null;
    startMode: (mode: string) => void;
    selectClass: (id: string) => void;
    openShop: () => void;
    returnToLobby: () => void;
    saveMeta: () => void;
  }
}
