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
    <div
      className="pixel bg-lavender relative flex min-h-dvh flex-1 flex-col bg-[length:auto_112%] bg-[center_bottom] bg-no-repeat"
      style={{ backgroundImage: `url(/scenes/${scene.background}.png)` }}
    >
      <div className="font-pixel absolute top-3 left-4 text-[8px] text-white drop-shadow-[1px_1px_0_#1f1a33]">
        {scene.chapter[g.locale]}
      </div>
      <div className="font-pixel absolute top-3 right-4 text-[8px] text-white drop-shadow-[1px_1px_0_#1f1a33]">
        {answered}/{total}
      </div>

      {scene.kind === "narrative" ? (
        // Narrative: dialogue sits at the bottom, over the scene.
        <div className="mt-auto flex flex-col gap-4 pb-6">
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
        </div>
      ) : (
        // Question: prompt as a speech bubble at the top, choices at the bottom,
        // characters visible in between (Figma 27:365).
        <>
          <div className="pt-10">
            <DialogueBox speaker={scene.speaker?.[g.locale]}>
              {fill(scene.prompt[g.locale], g.name)}
            </DialogueBox>
          </div>
          <div className="mt-auto flex flex-col gap-3 pt-24 pb-5">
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
          </div>
        </>
      )}
    </div>
  );
}
