import "@wailsio/runtime";
import type {
  ChatMessage,
  ConnectionState,
  Entrant,
  RaceActions,
  RaceConnectionState,
  RaceInfo,
} from "./racetime";

declare module "@wailsio/runtime" {
  namespace Events {
    interface CustomEvents {
      "opensplit:connection": ConnectionState;
      "racetime:connection": RaceConnectionState;
      authExpired: string;
      chatUpdated: ChatMessage[];
      entrantsUpdated: Entrant[];
      raceActionsUpdated: RaceActions;
      raceStateUpdated: RaceInfo;
    }
  }
}
