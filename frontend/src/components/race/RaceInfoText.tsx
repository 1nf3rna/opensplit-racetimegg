import { useEffect, useState } from "react";

import { BrowserOpenURL } from "../../../wailsjs/runtime";
import { moduleLogger } from "../logger";

const log = moduleLogger("RACE_INFO");
const emoteCache = new Map<string, Record<string, string>>();

type Props = {
  race: string;
  info?: string;
};

export default function RaceInfoText({ race, info }: Props) {
  const category = race.split("/").filter(Boolean)[0];
  const [emotes, setEmotes] = useState<Record<string, string>>({});

  useEffect(() => {
    const cached = emoteCache.get(category);
    setEmotes(cached ?? {});
    if (!category || cached) return;

    const controller = new AbortController();
    (async () => {
      try {
        const response = await fetch(
          `https://racetime.gg/${encodeURIComponent(category)}/data`,
          { signal: controller.signal },
        );
        if (!response.ok) {
          throw new Error(`Unexpected status code ${response.status}`);
        }
        const data = await response.json();
        if (controller.signal.aborted) return;
        const images: Record<string, string> = {};
        for (const [name, source] of Object.entries(data.emotes ?? {})) {
          if (typeof source !== "string") continue;
          const url = new URL(source, "https://racetime.gg");
          if (url.protocol === "https:" || url.protocol === "http:") {
            images[name] = url.href;
          }
        }
        emoteCache.set(category, images);
        setEmotes(images);
      } catch (error) {
        if (!controller.signal.aborted) {
          log.error("Could not load category emotes", error);
        }
      }
    })();
    return () => controller.abort();
  }, [category]);

  if (!info) return null;

  const names = Object.keys(emotes)
    .sort((a, b) => b.length - a.length)
    .map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  // Match URLs first so names inside a URL remain part of the clickable link.
  const pattern = new RegExp(
    `(https?:\\/\\/[^\\s]+${names.length ? `|\\b(?:${names.join("|")})\\b` : ""})`,
    "g",
  );

  return (
    <div className="raceInfoText">
      {info.split(pattern).map((part, index) => {
        if (/^https?:\/\//.test(part)) {
          return (
            <a
              key={index}
              href={part}
              onClick={(event) => {
                event.preventDefault();
                BrowserOpenURL(part);
              }}
            >
              {part}
            </a>
          );
        }
        if (Object.prototype.hasOwnProperty.call(emotes, part)) {
          return (
            <img
              key={index}
              className="raceInfoEmote"
              src={emotes[part]}
              alt={part}
              title={part}
            />
          );
        }
        return part;
      })}
    </div>
  );
}
