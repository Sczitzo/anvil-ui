import * as React from "react";
import { Badge } from "./badge";
import { Button } from "./button";
import { Card } from "./card";
import { Tabs, type TabItemData } from "./tabs";

export type BlockTabItem = TabItemData;

export interface MarketingHeroProps {
  badge: string;
  headline: string;
  lead: string;
  primaryCta: string;
  secondaryCta: string;
  snippets: BlockTabItem[];
  onPrimary?: () => void;
  onSecondary?: () => void;
  cardTitle?: string;
}

export function MarketingHero({
  badge,
  headline,
  lead,
  primaryCta,
  secondaryCta,
  snippets,
  onPrimary,
  onSecondary,
  cardTitle = "Install or Copy via CLI",
}: MarketingHeroProps) {
  const [tabIdx, setTabIdx] = React.useState(0);

  return (
    <section className="av-hero">
      <div className="av-hero__copy">
        <Badge>{badge}</Badge>
        <h1 className="av-hero__title">{headline}</h1>
        <p className="av-hero__lead">{lead}</p>
        <div className="av-hero__actions">
          <Button variant="primary" size="lg" onClick={onPrimary}>
            {primaryCta}
          </Button>
          <Button variant="outline" size="lg" onClick={onSecondary}>
            {secondaryCta}
          </Button>
        </div>
      </div>
      <Card title={cardTitle} elevated>
        <Tabs
          groupLabel="Install snippets"
          items={snippets}
          activeIndex={tabIdx}
          onChange={setTabIdx}
        />
      </Card>
    </section>
  );
}
