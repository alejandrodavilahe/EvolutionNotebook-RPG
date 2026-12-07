export {}

declare global {
  interface Window {
    steam: {
      status(): Promise<{ available: boolean; appId: number; name?: string; error?: string | null }>
      unlock(id: string): Promise<{ ok: boolean; error?: string | null }>
    }
    shell: { toggleFullscreen(): Promise<boolean> }
  }
}
