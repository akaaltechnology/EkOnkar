/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { fluentEmojiUrl } from "../utils/fluentEmoji";

interface EmojiProps {
  /** The emoji character(s), e.g. "🐄". Text that is not a known emoji is shown as-is. */
  e?: string | null;
  /** Rendered size in CSS pixels (or any CSS length). Defaults to 1em so it follows font size. */
  size?: number | string;
  className?: string;
  /** Accessible name. Decorative pictures (the default) are hidden from screen readers. */
  label?: string;
}

/**
 * Shows a Microsoft Fluent 3D emoji picture (consistent on every device), falling back to
 * the system emoji if we don't ship that picture or it fails to load.
 */
const Emoji: React.FC<EmojiProps> = ({ e, size = "1em", className = "", label }) => {
  const [failed, setFailed] = useState(false);
  if (!e) return null;
  const src = failed ? null : fluentEmojiUrl(e);
  const dim = typeof size === "number" ? `${size}px` : size;
  if (!src) {
    return (
      <span className={className} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
        {e}
      </span>
    );
  }
  return (
    <img
      src={src}
      alt={label || ""}
      aria-hidden={label ? undefined : true}
      draggable={false}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={`inline-block align-[-0.15em] select-none ek-emoji ${className}`}
      style={{ width: dim, height: dim }}
    />
  );
};

export default Emoji;
