import { Avatar, AvatarFallback } from "@blocos/blocks-ui/components/avatar";
import { Bubble, BubbleContent } from "@blocos/blocks-ui/components/bubble";
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageGroup,
  MessageHeader,
} from "@blocos/blocks-ui/components/message";

export default function Example() {
  return (
    <MessageGroup className="w-full gap-4">
      <Message>
        <MessageAvatar>
          <Avatar>
            <AvatarFallback>MD</AvatarFallback>
          </Avatar>
        </MessageAvatar>
        <MessageContent>
          <MessageHeader>Marina Duarte</MessageHeader>
          <Bubble variant="muted">
            <BubbleContent>Pode me mandar o valor da mensalidade?</BubbleContent>
          </Bubble>
          <MessageFooter>09:41</MessageFooter>
        </MessageContent>
      </Message>
      <Message align="end">
        <MessageAvatar>
          <Avatar>
            <AvatarFallback>EI</AvatarFallback>
          </Avatar>
        </MessageAvatar>
        <MessageContent>
          <MessageHeader>Estúdio Ipê</MessageHeader>
          <Bubble align="end">
            <BubbleContent>Claro: R$ 249,90 por mês.</BubbleContent>
          </Bubble>
          <MessageFooter>09:42 · Lida</MessageFooter>
        </MessageContent>
      </Message>
    </MessageGroup>
  );
}
