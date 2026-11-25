export function DialogueBox({
  speaker,
  children,
}: {
  speaker?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="pixel-border bg-cream mx-4 rounded-sm px-4 py-3 text-sm leading-relaxed">
      {speaker && <div className="font-pixel text-purple-dark mb-2 text-[10px]">{speaker}</div>}
      <p>{children}</p>
    </div>
  );
}
