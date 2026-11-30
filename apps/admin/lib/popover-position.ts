export interface PopoverRectLike {
  top: number;
  bottom: number;
  left: number;
  right: number;
  width: number;
  height: number;
}

export interface PopoverPositionResult {
  top: number;
  left: number;
  placement: "bottom" | "top";
  transformOrigin: string;
}

export function computePopoverPosition(
  anchor: PopoverRectLike,
  popover: { width: number; height: number },
  viewport: { width: number; height: number },
  align: "left" | "right" = "right",
  margin = 8
): PopoverPositionResult {
  const gap = 8;

  // Decide vertical placement (flip to top if bottom overflows and top has room)
  const spaceBelow = viewport.height - anchor.bottom - margin;
  const spaceAbove = anchor.top - margin;
  const shouldFlipTop =
    spaceBelow < popover.height + gap && spaceAbove > spaceBelow;

  const rawTop = shouldFlipTop
    ? anchor.top - popover.height - gap
    : anchor.bottom + gap;

  const top = Math.max(
    margin,
    Math.min(rawTop, viewport.height - popover.height - margin)
  );

  // Horizontal alignment + shift within [margin, viewport.width - popover.width - margin]
  const rawLeft =
    align === "right" ? anchor.right - popover.width : anchor.left;

  const maxLeft = Math.max(margin, viewport.width - popover.width - margin);
  const left = Math.max(margin, Math.min(rawLeft, maxLeft));

  const transformOrigin = `${shouldFlipTop ? "bottom" : "top"} ${
    align === "right" ? "right" : "left"
  }`;

  return {
    top,
    left,
    placement: shouldFlipTop ? "top" : "bottom",
    transformOrigin,
  };
}
