import connected from "../../assets/images/broadcast_icon_connected.png";
import disconnected from "../../assets/images/broadcast_icon_disconnected.png";
import { BrowserOpenURL } from "../../../wailsjs/runtime";
import { Entrant } from "../../types/racetime";
import { formatDuration } from "../racetimeGG";
import EntrantComment from "./EntrantComment";

type Props = {
  entrants: Entrant[];
  hideResults: boolean;
  commentsHidden: boolean;
};

export default function EntrantList({
  entrants,
  hideResults,
  commentsHidden,
}: Props) {
  return (
    <div className="entrantList">
      <div className="entrantGrid" role="table" aria-label="Entrants">
        {entrants.map((entrant) => {
          const streamURL =
            entrant.user.twitch_channel ||
            (entrant.user.twitch_name
              ? `https://www.twitch.tv/${encodeURIComponent(entrant.user.twitch_name)}`
              : "");

          return (
            <div key={entrant.user.id} className="entrantRow" role="row">
              <span role="cell" className="entrantStream">
                <button
                  type="button"
                  className="entrantStreamButton"
                  disabled={!streamURL}
                  aria-label={`Open ${entrant.user.name}'s stream`}
                  title={
                    streamURL
                      ? `Open ${entrant.user.name}'s stream`
                      : "No stream linked"
                  }
                  onClick={() => {
                    if (streamURL) BrowserOpenURL(streamURL);
                  }}
                >
                  <img
                    src={
                      entrant.stream_live || entrant.stream_override
                        ? connected
                        : disconnected
                    }
                    alt={
                      entrant.stream_live
                        ? "Streaming live"
                        : entrant.stream_override
                          ? "Streaming requirement waived"
                          : "Not streaming"
                    }
                    width={16}
                    height={16}
                    className={
                      entrant.stream_live || entrant.stream_override
                        ? "streamIcon"
                        : "streamIcon streamIconOffline"
                    }
                  />
                </button>
              </span>

              <span role="cell" className="entrantAvatar">
                {entrant.user.avatar && (
                  <img
                    src={entrant.user.avatar}
                    width={24}
                    height={24}
                    alt=""
                  />
                )}
              </span>

              <span role="cell" className="entrantPlace">
                {!hideResults && entrant.place_ordinal}
              </span>

              <span role="cell" className="entrantName">
                {entrant.user.name}
              </span>

              <span
                role="cell"
                className="entrantStatus"
                title={!hideResults ? entrant.status.help_text : undefined}
              >
                {!hideResults && entrant.status.verbose_value}
              </span>

              <span role="cell" className="entrantTime">
                {!hideResults && formatDuration(entrant.finish_time)}
              </span>

              <span role="cell" className="entrantRating" title="Rating">
                {entrant.score ?? ""}
              </span>

              <span role="cell" className="entrantComment">
                {!hideResults && (entrant.has_comment || entrant.comment) && (
                  <EntrantComment
                    text={
                      commentsHidden
                        ? "Comments are hidden until the race ends."
                        : entrant.comment || "Comment unavailable."
                    }
                  />
                )}
              </span>
            </div>
          );
        })}
      </div>

      <div className="entrantSummary">{entrants.length} entrants</div>
    </div>
  );
}
