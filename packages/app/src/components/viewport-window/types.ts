import type { ReactNode, RefObject } from "react";

export interface ViewportWindowProps {
  /** The scroll container whose viewport decides which cells mount. */
  scrollRef: RefObject<unknown>;
  children: ReactNode;
}

export interface ViewportWindowCellProps {
  /** Mount the destination of a programmatic scroll before measuring it. */
  retained?: boolean;
  /** How tall the contents will be, for a cell that has not mounted them yet. */
  estimatedHeight: number;
  children: ReactNode;
}
