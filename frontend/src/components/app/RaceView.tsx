import { useRef, useState } from "react";

import {
  ConnectionState,
  Entrant,
  RaceActions as RaceActionsType,
  RaceInfo,
  RaceConnectionState,
} from "../../types/racetime";
import ChatPanel from "../chat/ChatPanel";
import EntrantList from "../race/EntrantList";
import RaceActions from "../race/RaceActions";
import RaceInfoText from "../race/RaceInfoText";
import ConnectionStatus from "./ConnectionStatus";

type Props = {
  race: string;

  raceInfo?: RaceInfo;

  entrants: Entrant[];

  connection: ConnectionState;
  raceConnection: RaceConnectionState;
  isConnecting: boolean;
  onReconnect: () => Promise<void>;

  actions: RaceActionsType;

  hideResults: boolean;
  setHideResults: (value: boolean) => void;

  readyVisible: boolean;
  doneVisible: boolean;
  forfeitVisible: boolean;

  showJoin: boolean;
  showReady: boolean;
  showDone: boolean;
  showForfeit: boolean;
  showComment: boolean;

  onBack: () => Promise<void>;

  onJoin: () => Promise<void>;
  onLeave: () => Promise<void>;

  onReady: () => Promise<void>;
  onDone: () => Promise<void>;
  onForfeit: () => Promise<void>;

  textEntry: string;
  setTextEntry: (value: string) => void;

  onSend: () => Promise<void>;
};

export default function RaceView({
  race,
  raceInfo,
  entrants,

  connection,
  raceConnection,
  isConnecting,
  onReconnect,

  actions,

  hideResults,
  setHideResults,

  readyVisible,
  doneVisible,
  forfeitVisible,

  showJoin,
  showReady,
  showDone,
  showForfeit,
  showComment,

  onBack,

  onJoin,
  onLeave,

  onReady,
  onDone,
  onForfeit,

  textEntry,
  setTextEntry,
  onSend,
}: Props) {
  const [chatWidth, setChatWidth] = useState(55);
  const [isResizing, setIsResizing] = useState(false);
  const panelsRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ pointerId: number; offset: number } | null>(null);
  const raceEnded =
    raceInfo?.EndedAt != null ||
    raceInfo?.CancelledAt != null ||
    raceInfo?.Status === "finished" ||
    raceInfo?.Status === "cancelled";

  const resizeChat = (width: number) => {
    setChatWidth(Math.max(20, Math.min(80, width)));
  };

  return (
    <div id="RaceWindow">
      <div className="raceHeader" />

      <div
        ref={panelsRef}
        className={isResizing ? "raceMain resizing" : "raceMain"}
        style={{
          gridTemplateColumns: `minmax(0, ${chatWidth}fr) 10px minmax(0, ${100 - chatWidth}fr)`,
        }}
      >
        <div className="raceLeft">
          <div className="raceInfoBlock">
            <div className="raceInfoRow">
              <span className="label">Game:</span>

              <span className="value">{raceInfo?.Game}</span>
            </div>

            <div className="raceInfoRow">
              <span className="label">Race:</span>

              <span className="value">{race}</span>
            </div>

            <div className="raceInfoRow">
              <span className="label">Goal:</span>

              <span className="value">{raceInfo?.Goal}</span>
            </div>

            <div className="raceInfoRow">
              <span className="label">Info:</span>

              <div className="value">
                <RaceInfoText race={race} info={raceInfo?.Info} />
              </div>
            </div>
          </div>

          <ChatPanel messages={raceInfo?.Text ?? []} />
          {!raceConnection.connected && raceConnection.reason && (
            <div className="raceDisconnectReason" role="alert">
              {raceConnection.reason}
            </div>
          )}
        </div>

        <div
          className="racePanelDivider"
          role="separator"
          aria-label="Resize chat and entrant list"
          aria-orientation="vertical"
          aria-valuemin={20}
          aria-valuemax={80}
          aria-valuenow={Math.round(chatWidth)}
          aria-valuetext={`${Math.round(chatWidth)}% chat, ${Math.round(100 - chatWidth)}% entrants`}
          tabIndex={0}
          title="Drag to resize, or use the Left and Right arrow keys. Double-click to reset."
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            event.preventDefault();
            event.currentTarget.focus();
            event.currentTarget.setPointerCapture(event.pointerId);
            dragRef.current = {
              pointerId: event.pointerId,
              offset:
                event.clientX -
                event.currentTarget.getBoundingClientRect().left,
            };
            setIsResizing(true);
          }}
          onPointerMove={(event) => {
            const drag = dragRef.current;
            const panels = panelsRef.current;
            if (!drag || drag.pointerId !== event.pointerId || !panels) return;
            const bounds = panels.getBoundingClientRect();
            const availableWidth =
              bounds.width - event.currentTarget.offsetWidth;
            if (availableWidth > 0) {
              resizeChat(
                ((event.clientX - bounds.left - drag.offset) / availableWidth) *
                  100,
              );
            }
          }}
          onPointerUp={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              event.currentTarget.releasePointerCapture(event.pointerId);
            }
            dragRef.current = null;
            setIsResizing(false);
          }}
          onPointerCancel={() => {
            dragRef.current = null;
            setIsResizing(false);
          }}
          onLostPointerCapture={() => {
            dragRef.current = null;
            setIsResizing(false);
          }}
          onDoubleClick={() => setChatWidth(55)}
          onKeyDown={(event) => {
            if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key))
              return;
            event.preventDefault();
            resizeChat(
              event.key === "Home"
                ? 20
                : event.key === "End"
                  ? 80
                  : chatWidth + (event.key === "ArrowLeft" ? -2 : 2),
            );
          }}
        />

        <div className="entrantPanel">
          <div className="raceStatusPanel">
            <button
              className="backButton"
              onClick={onBack}
              disabled={isConnecting}
            >
              Back to Races
            </button>

            <ConnectionStatus
              connection={connection}
              raceConnection={raceConnection}
            />
          </div>

          <div className="raceStatusPanel">
            <div className="timerDisplay">{raceInfo?.StatusVerbose}</div>

            <div className="timerStatus">{raceInfo?.StatusHelpText}</div>

            <div>Ranked: {raceInfo?.Ranked ? "Yes" : "No"}</div>

            <div>
              Auto Start: {raceInfo?.AutoStart ? "Enabled" : "Disabled"}
            </div>
          </div>

          <EntrantList
            entrants={entrants}
            hideResults={hideResults}
            commentsHidden={Boolean(raceInfo?.HideComments && !raceEnded)}
          />
        </div>
      </div>

      <RaceActions
        actions={actions}
        hideResults={hideResults}
        setHideResults={setHideResults}
        readyVisible={readyVisible}
        doneVisible={doneVisible}
        forfeitVisible={forfeitVisible}
        showJoin={showJoin}
        showReady={showReady}
        showDone={showDone}
        showForfeit={showForfeit}
        showComment={showComment}
        connected={raceConnection.connected}
        onJoin={onJoin}
        onLeave={onLeave}
        onReady={onReady}
        onDone={onDone}
        onForfeit={onForfeit}
      />

      {!raceConnection.connected && (
        <div className="reconnectBar">
          <button onClick={onReconnect} disabled={isConnecting}>
            {isConnecting ? "Connecting…" : "Reconnect"}
          </button>
        </div>
      )}

      <div className="chatInputBar">
        <input
          value={textEntry}
          onChange={(e) => setTextEntry(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && raceConnection.connected) {
              e.preventDefault();
              onSend();
            }
          }}
        />

        <button onClick={onSend} disabled={!raceConnection.connected}>
          Send
        </button>
      </div>
    </div>
  );
}
