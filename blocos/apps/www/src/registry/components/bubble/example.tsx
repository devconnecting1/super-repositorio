import { Bubble, BubbleContent, BubbleGroup, BubbleReactions } from "@blocos/blocks-ui/components/bubble";

export default function Example() {
  return (
    <div className="flex w-full flex-col gap-4">
      <BubbleGroup>
        <Bubble variant="muted">
          <BubbleContent>Oi! A visita de quinta está confirmada?</BubbleContent>
        </Bubble>
      </BubbleGroup>
      <BubbleGroup>
        <Bubble align="end">
          <BubbleContent>Está sim, às 10h.</BubbleContent>
        </Bubble>
        <Bubble align="end">
          <BubbleContent>Te espero na portaria do Edifício Jatobá.</BubbleContent>
          <BubbleReactions align="start">
            <span role="img" aria-label="Marina curtiu">
              👍
            </span>
          </BubbleReactions>
        </Bubble>
      </BubbleGroup>
    </div>
  );
}
