import type { MouseEvent, ReactNode } from "react";
import { Link, paths, useRoute } from "../lib/router.tsx";

type FeedbackLinkProps = {
  children: ReactNode;
  text?: string;
  className?: string;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
};

function currentLocation() {
  return `${window.location.pathname}${window.location.search}`;
}

export function FeedbackLink({ children, text, className, onClick }: FeedbackLinkProps) {
  const route = useRoute();
  const from = route.name === "feedback" ? route.from : currentLocation();
  return (
    <Link className={className} href={paths.feedback(from, text)} onClick={onClick}>
      {children}
    </Link>
  );
}
