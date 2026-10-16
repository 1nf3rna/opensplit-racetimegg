import { useEffect, useRef, useState } from "react";

import {
  CheckTokens,
  ConnectRace,
  DisconnectRace,
} from "../../../wailsjs/go/app/App";
import { EventsOn } from "../../../wailsjs/runtime";
import { RaceConnectionState } from "../../types/racetime";
import { moduleLogger } from "../logger";

const log = moduleLogger("RACE_CONNECTION");

type Props = {
  race: string;
  setRace: (race: string) => void;
  resetRaceState: () => void;
};

export function useRaceConnection({ race, setRace, resetRaceState }: Props) {
  const [connection, setConnection] = useState<RaceConnectionState>({
    connected: false,
    reason: "",
  });
  const [isConnecting, setIsConnecting] = useState(false);
  const connecting = useRef(false);

  useEffect(() => {
    return EventsOn("racetime:connection", (state: RaceConnectionState) => {
      setConnection(state);
    });
  }, []);

  const connect = async (url: string) => {
    if (connecting.current) return;
    connecting.current = true;
    setIsConnecting(true);
    setConnection({ connected: false, reason: "" });
    setRace(url);

    try {
      log.info(`connecting to race=${url}`);
      if (!(await CheckTokens())) {
        throw new Error(
          "Unable to authenticate with racetime.gg. Please log in again.",
        );
      }
      await ConnectRace(url);
    } catch (err) {
      log.error("failed to connect websocket", err);
      setConnection({
        connected: false,
        reason: `Could not connect: ${err}`,
      });
    } finally {
      connecting.current = false;
      setIsConnecting(false);
    }
  };

  const handleBack = async () => {
    if (connecting.current) return;
    log.info("disconnecting from race");
    await DisconnectRace();
    setRace("");
    resetRaceState();
  };

  return {
    connection,
    isConnecting,
    handleSelectRace: connect,
    handleReconnect: () => connect(race),
    handleBack,
  };
}
