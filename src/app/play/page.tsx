"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ChoiceList } from "@/components/ChoiceList";
import { DialogueBox } from "@/components/DialogueBox";
import { PixelButton } from "@/components/PixelButton";
import { fill, getScene, nextSceneId } from "@/content/story";
import { progress } from "@/lib/scoring";
import { saveProgress } from "@/lib/sync";
import { useGame } from "@/store/game";

export default function PlayPage() {
  const router = useRouter();
  const g = useGame();
  const scene = getScene(g.currentSceneId);

  useEffect(() => {
    if (!g.name) router.replace("/");
  }, [g.name, router]);

  if (!scene) return null;

  function advance() {
    const next = nextSceneId(scene!.id);
    if (next) {
      g.goTo(next);
      void saveProgress({
        sessionId: g.sessionId,
        currentSceneId: next,
        answers: g.answers,
        locale: g.locale,
      }).then((id) => id && g.setSessionId(id));
    } else {
      router.push("/result");
    }
  }

  const { answered, total } = progress(g.answers);

  return (
    <div className="flex flex-1 flex-col">
      {/* Background art placeholder: /public/scenes/{scene.background}.png */}
      <div className="bg-lavender-deep relative flex-1">
        <div className="font-pixel text-ink/50 absolute top-3 left-4 text-[8px]">
          {scene.chapter[g.locale]}
        </div>
        <div className="font-pixel text-ink/50 absolute top-3 right-4 text-[8px]">
          {answered}/{total}
        </div>
      </div>

      <div className="flex flex-col gap-4 pb-6">
        {scene.kind === "narrative" ? (
          <>
            <DialogueBox speaker={scene.speaker?.[g.locale]}>
              {fill(scene.lines[Math.min(g.lineIndex, scene.lines.length - 1)][g.locale], g.name)}
            </DialogueBox>
            <div className="flex justify-end px-4">
              <PixelButton
                variant="ghost"
                onClick={() => (g.lineIndex + 1 < scene.lines.length ? g.nextLine() : advance())}
              >
                Next &gt;&gt;
              </PixelButton>
            </div>
          </>
        ) : (
          <>
            <DialogueBox speaker={scene.speaker?.[g.locale]}>
              {fill(scene.prompt[g.locale], g.name)}
            </DialogueBox>
            <ChoiceList
              choices={scene.choices}
              locale={g.locale}
              selected={g.answers[scene.id]}
              onSelect={(choiceId) => g.answer(scene.id, choiceId)}
            />
            <div className="flex justify-end px-4">
              <PixelButton variant="ghost" disabled={!g.answers[scene.id]} onClick={advance}>
                Next &gt;&gt;
              </PixelButton>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
