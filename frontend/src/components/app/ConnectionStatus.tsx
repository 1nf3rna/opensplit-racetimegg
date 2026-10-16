import {
  ConnectionState,
  ConnectionStatus as ConnectionStatusType,
  RaceConnectionState,
} from "../../types/racetime";

type Props = {
  connection: ConnectionState;
  raceConnection?: RaceConnectionState;
};

function getStatusColor(state: ConnectionStatusType) {
  switch (state) {
    case ConnectionStatusType.Disconnected:
      return "red";

    case ConnectionStatusType.Connected:
      return "#00FF00";

    case ConnectionStatusType.Reconnecting:
      return "yellow";

    case ConnectionStatusType.WaitingForGame:
      return "orange";
  }
}

export default function ConnectionStatus({
  connection,
  raceConnection,
}: Props) {
  const states: ConnectionState[] = [connection];
  if (raceConnection) {
    states.push({
      connection_status: raceConnection.connected
        ? ConnectionStatusType.Connected
        : ConnectionStatusType.Disconnected,
      message: `racetime.gg ${raceConnection.connected ? "Connected" : "Disconnected"}`,
    });
  }

  return (
    <div className="status">
      <table>
        <tbody>
          {states.map((state, index) => (
            <tr key={index}>
              <td>
                <div
                  style={{
                    backgroundColor: getStatusColor(state.connection_status),
                    borderRadius: "20px",
                    height: "15px",
                    width: "15px",
                  }}
                />
              </td>

              <td>{state.message}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
