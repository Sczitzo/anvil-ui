import * as React from "react";

export interface CardProps {
  title: string;
  description?: string;
  elevated?: boolean;
  footer?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

export function Card({
  title,
  description,
  elevated = false,
  footer,
  className = "",
  children,
}: CardProps) {
  const classes = ["av-card", elevated ? "av-card--elevated" : "", className]
    .filter(Boolean)
    .join(" ");

  return (
    <article className={classes}>
      <div className="av-card__header">
        <h3 className="av-card__title">{title}</h3>
        {description ? <p className="av-card__description">{description}</p> : null}
      </div>
      <div className="av-card__body">{children}</div>
      {footer ? <div className="av-card__footer">{footer}</div> : null}
    </article>
  );
}
