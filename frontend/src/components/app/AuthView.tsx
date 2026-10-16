import { ConnectionState, RaceConnectionState } from "../../types/racetime";
import ConnectionStatus from "./ConnectionStatus";

type Props = {
  connection: ConnectionState;
  raceConnection: RaceConnectionState;
  onLogin: () => Promise<void>;
};

export default function AuthView({
  connection,
  raceConnection,
  onLogin,
}: Props) {
  return (
    <div id="Auth">
      <div
        style={{
          display: "flex",
          width: "100%",
          justifyContent: "center",
          marginTop: "20px",
        }}
      >
        <ConnectionStatus
          connection={connection}
          raceConnection={raceConnection}
        />
      </div>

      <button onClick={onLogin}>Racetime.gg Auth</button>
    </div>
  );
}
