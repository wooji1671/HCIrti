/**
 * Mobile-first shell. On phones it fills the viewport; on larger screens it
 * centers a 402px-wide column matching the Figma frames (iPhone 17, 402x874).
 */
export function PhoneFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh justify-center">
      <main className="bg-lavender relative flex min-h-dvh w-full max-w-[var(--phone-width)] flex-col overflow-x-hidden shadow-2xl">
        {children}
      </main>
    </div>
  );
}
