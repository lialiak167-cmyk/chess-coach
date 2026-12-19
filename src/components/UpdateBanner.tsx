import { create } from 'zustand';

/** Set by main.tsx when the service worker finds a newer version. */
export const useUpdate = create<{ ready: boolean; apply: () => void }>(() => ({ ready: false, apply: () => undefined }));

export function UpdateBanner() {
  const { ready, apply } = useUpdate();
  if (!ready) return null;
  return (
    <button className="update-banner" onClick={apply}>
      <span>🎁</span>
      <span className="grow">New version — tap to update</span>
      <b>Update</b>
    </button>
  );
}
