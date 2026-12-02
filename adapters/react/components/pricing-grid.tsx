import * as React from "react";
import { Badge } from "./badge";
import { Button } from "./button";
import { Card } from "./card";

export interface PricingTierData {
  name: string;
  monthlyPrice: string;
  annualPrice: string;
  summary: string;
  features: string[];
  cta: string;
  featured?: boolean;
}

export interface PricingGridProps {
  tiers: PricingTierData[];
  onSelect: (tierName: string) => void;
}

export function PricingGrid({ tiers, onSelect }: PricingGridProps) {
  const [annual, setAnnual] = React.useState(false);
  const periodLabel = annual ? "/month (billed yearly)" : "/month";

  return (
    <section className="av-pricing">
      <div className="av-pricing-toggle">
        <div className="av-inline-actions" role="group" aria-label="Billing period">
          <Button
            variant={!annual ? "primary" : "outline"}
            size="sm"
            aria-pressed={!annual}
            onClick={() => setAnnual(false)}
          >
            Monthly
          </Button>
          <Button
            variant={annual ? "primary" : "outline"}
            size="sm"
            aria-pressed={annual}
            onClick={() => setAnnual(true)}
          >
            Annual (Save 20%)
          </Button>
        </div>
      </div>
      <div className="av-pricing-grid">
        {tiers.map((tier) => {
          const price = annual ? tier.annualPrice : tier.monthlyPrice;
          const cardClass = tier.featured
            ? "av-pricing-card av-pricing-card--featured"
            : "av-pricing-card";
          return (
            <Card
              key={tier.name}
              title={tier.name}
              description={tier.summary}
              className={cardClass}
              footer={
                <Button
                  variant={tier.featured ? "primary" : "outline"}
                  onClick={() => onSelect(tier.name)}
                >
                  {tier.cta}
                </Button>
              }
            >
              {tier.featured ? (
                <div className="av-row av-row--between">
                  <Badge variant="primary">Recommended</Badge>
                </div>
              ) : null}
              <div className="av-pricing-price av-tabular">
                <span>{price}</span>
                <span className="av-hint">{periodLabel}</span>
              </div>
              <ul className="av-pricing-list">
                {tier.features.map((feat) => (
                  <li key={feat}>{feat}</li>
                ))}
              </ul>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
