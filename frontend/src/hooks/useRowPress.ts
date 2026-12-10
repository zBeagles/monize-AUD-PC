import { useCallback, useEffect, useRef } from 'react';

export interface UseRowPressOptions<T> {
  /** Fired on a right-click -- typically opens the row's action sheet. */
  onOpenActions: (item: T) => void;
  /** Fired on a normal click -- typically the row's primary action. */
  onClick?: (item: T) => void;
  /** When false, a right-click shows the browser's own menu (and `onClick` still fires). Defaults to true. */
  enabled?: boolean;
}

/** Handler props to spread directly onto a row element (e.g. a `<tr>`). */
export interface RowPressHandlers {
  onClick: (e: React.MouseEvent) => void;
  onContextMenu: (e: React.MouseEvent) => void;
}

export interface UseRowPressResult<T> {
  /** Binds the given item into a set of handlers to spread onto its row element. */
  getRowHandlers: (item: T) => RowPressHandlers;
}

/**
 * Shared click and right-click behaviour for list rows: a click invokes
 * `onClick` (the row's primary action) and a right-click invokes
 * `onOpenActions` (the row's action sheet) in place of the browser's menu.
 *
 * Every list shares this one implementation, so a row is clickable the same
 * way everywhere. Consumer state (the action sheet) is set inside the supplied
 * callbacks, never in an effect.
 */
export function useRowPress<T>({
  onOpenActions,
  onClick,
  enabled = true,
}: UseRowPressOptions<T>): UseRowPressResult<T> {
  // Latest options held in a ref so the returned handlers stay stable (callers
  // can pass inline closures without re-binding every row each render). Updated
  // in an effect -- never during render -- and read only inside event handlers.
  const latest = useRef({ onOpenActions, onClick, enabled });
  useEffect(() => {
    latest.current = { onOpenActions, onClick, enabled };
  });

  const getRowHandlers = useCallback(
    (item: T): RowPressHandlers => ({
      onClick: () => {
        latest.current.onClick?.(item);
      },
      onContextMenu: (e: React.MouseEvent) => {
        if (!latest.current.enabled) return;
        e.preventDefault();
        latest.current.onOpenActions(item);
      },
    }),
    [],
  );

  return { getRowHandlers };
}
