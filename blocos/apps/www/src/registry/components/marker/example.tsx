import { Marker, MarkerContent, MarkerIcon } from "@blocos/blocks-ui/components/marker";
import { CalendarCheckIcon, UserPlusIcon } from "lucide-react";

export default function Example() {
  return (
    <div className="flex w-full flex-col gap-5">
      <Marker variant="separator">
        <MarkerContent>Hoje</MarkerContent>
      </Marker>
      <Marker>
        <MarkerIcon>
          <UserPlusIcon />
        </MarkerIcon>
        <MarkerContent>Rafael Nunes entrou na conversa</MarkerContent>
      </Marker>
      <Marker variant="border">
        <MarkerIcon>
          <CalendarCheckIcon />
        </MarkerIcon>
        <MarkerContent>Visita marcada para quinta, 10h</MarkerContent>
      </Marker>
    </div>
  );
}
