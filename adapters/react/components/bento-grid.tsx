import * as React from "react";
import { Badge } from "./badge";
import { Card } from "./card";

export interface BentoTileData {
  title: string;
  badge: string;
  summary: string;
  wide?: boolean;
}

export interface BentoGridProps {
  tiles: BentoTileData[];
}

export function BentoGrid({ tiles }: BentoGridProps) {
  return (
    <section className="av-bento">
      {tiles.map((tile) => (
        <Card
          key={tile.title}
          title={tile.title}
          className={`av-bento__tile${
            tile.wide ? " av-bento__tile--wide" : ""
          }`}
        >
          <div className="av-row av-row--between">
            <Badge>{tile.badge}</Badge>
          </div>
          <p>{tile.summary}</p>
        </Card>
      ))}
    </section>
  );
}
