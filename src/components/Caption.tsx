/** Narration shown at the bottom of a scene, in the pixel font with an outline. */
export function Caption({ children }: { children: React.ReactNode }) {
  return (
    <p className="font-pixel px-6 text-[10px] leading-[1.9] text-white uppercase [text-shadow:1px_1px_0_#1f1a33,-1px_1px_0_#1f1a33,1px_-1px_0_#1f1a33,-1px_-1px_0_#1f1a33,2px_2px_0_#1f1a33]">
      {children}
    </p>
  );
}

export function NextButton({ onClick, label = "NEXT>>" }: { onClick: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="font-pixel self-end px-5 py-3 text-xs text-white [text-shadow:2px_2px_0_#1f1a33,-1px_-1px_0_#1f1a33,1px_-1px_0_#1f1a33,-1px_1px_0_#1f1a33] active:translate-y-[2px]"
    >
      {label}
    </button>
  );
}
