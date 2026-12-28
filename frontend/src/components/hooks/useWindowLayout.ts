import { useEffect } from "react";

import { Window } from "@wailsio/runtime";

export function useWindowLayout(race: string) {
  useEffect(() => {
    if (race) {
      Window.SetSize(900, 700);
    } else {
      Window.SetSize(320, 580);
    }
  }, [race]);
}
