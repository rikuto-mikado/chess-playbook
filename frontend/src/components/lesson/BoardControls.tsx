import { Icon } from "../ui/Icon";
import { ControlButton } from "../ui/IconButton";

export interface BoardControlsProps {
  onFirst?: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  onLast?: () => void;
  onFlip: () => void;
  onHint?: () => void;
  /** When provided, a Play/Pause toggle is shown (study auto-play). */
  onPlayToggle?: () => void;
  playing?: boolean;
  playDisabled?: boolean;
  canBack: boolean;
  canForward: boolean;
  hintActive?: boolean;
  hintDisabled?: boolean;
  /** Accessible labels for the first/last buttons (e.g. "Restart drill"). */
  firstLabel?: string;
}

/** Thumb-friendly control strip directly below the board (44px+ targets). */
export function BoardControls(p: BoardControlsProps) {
  const withPlay = Boolean(p.onPlayToggle);
  return (
    <div className={`grid gap-1.5 ${withPlay ? "grid-cols-7" : "grid-cols-6"}`} role="toolbar" aria-label="Board controls">
      <ControlButton label={p.firstLabel ?? "First move (↑)"} onClick={p.onFirst} disabled={!p.onFirst || !p.canBack}>
        <Icon name="first" />
      </ControlButton>
      <ControlButton label="Previous move (←)" onClick={p.onPrev} disabled={!p.onPrev || !p.canBack}>
        <Icon name="prev" />
      </ControlButton>
      {withPlay && (
        <ControlButton
          label={p.playing ? "Pause auto-play (space)" : "Auto-play line (space)"}
          onClick={p.onPlayToggle}
          disabled={p.playDisabled && !p.playing}
          active={p.playing}
          aria-pressed={p.playing ?? false}
        >
          <Icon name={p.playing ? "pause" : "play"} />
        </ControlButton>
      )}
      <ControlButton label="Next move (→)" onClick={p.onNext} disabled={!p.onNext || !p.canForward}>
        <Icon name="next" />
      </ControlButton>
      <ControlButton label="Last move (↓)" onClick={p.onLast} disabled={!p.onLast || !p.canForward}>
        <Icon name="last" />
      </ControlButton>
      <ControlButton label="Flip board (f)" onClick={p.onFlip}>
        <Icon name="flip" />
      </ControlButton>
      <ControlButton label="Hint (h)" onClick={p.onHint} disabled={!p.onHint || p.hintDisabled} active={p.hintActive}>
        <Icon name="hint" />
      </ControlButton>
    </div>
  );
}
