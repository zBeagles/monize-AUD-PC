import { useEffect, useRef } from 'react';
import { create } from 'zustand';

/** One of the things a page's "new" button can create, when it offers several. */
export interface PageAddChoice {
  /** Stable identity for React keys. */
  key: string;
  /** Already-translated label, e.g. "Cash transaction". */
  label: string;
  run: () => void;
}

/** What the pinned page bar's add button does on the page now on screen. */
export interface PageAddAction {
  /** Who registered it, so a page leaving never clears its successor's. */
  owner: symbol;
  /** The button's accessible name: the page's own "New ..." label. */
  label: string;
  run: () => void;
  /**
   * The choices the page's header menu offers, when its "new" button is a
   * menu. The add button then opens a small menu listing them. `null` for a
   * single action; `run` runs the first choice.
   */
  choices?: () => readonly PageAddChoice[] | null;
}

interface PageAddActionState {
  action: PageAddAction | null;
  setAction: (action: PageAddAction) => void;
  clearAction: (owner: symbol) => void;
}

/**
 * The add button's page-specific action. Not persisted: it lives exactly as
 * long as the page that registered it is mounted. With none registered the
 * pinned bar draws no add button.
 */
export const usePageAddActionStore = create<PageAddActionState>((set) => ({
  action: null,
  setAction: (action) => set({ action }),
  clearAction: (owner) =>
    set((state) => (state.action?.owner === owner ? { action: null } : state)),
}));

/**
 * Makes the pinned page bar's add button perform this page's primary "new"
 * action, the same one its header button runs. `label` null registers nothing
 * (a read-only view, or a page still deciding), and no add button is drawn.
 * The latest `run` is always the one called, so a page need not memoise it. A header label's visual "+ " is dropped: the button already
 * draws one, and a screen reader would read it as "plus".
 */
export function usePageAddAction(
  label: string | null,
  run: () => void,
): void {
  useRegisterPageAdd(label, run);
}

/**
 * `usePageAddAction` for a page whose header "new" button is a menu (a
 * brokerage or a cash transaction on Investments): the add button asks which
 * of `choices` to create rather than picking one for the reader.
 */
export function usePageAddChoices(
  label: string | null,
  choices: readonly PageAddChoice[],
): void {
  useRegisterPageAdd(label, choices);
}

function useRegisterPageAdd(
  label: string | null,
  handler: (() => void) | readonly PageAddChoice[],
): void {
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  });
  useEffect(() => {
    if (label === null) return;
    const owner = Symbol('page-add-action');
    usePageAddActionStore.getState().setAction({
      owner,
      label: label.replace(/^\+\s*/, ''),
      run: () => {
        const current = handlerRef.current;
        if (typeof current === 'function') current();
        else current[0]?.run();
      },
      choices: () => {
        const current = handlerRef.current;
        return typeof current === 'function' ? null : current;
      },
    });
    return () => usePageAddActionStore.getState().clearAction(owner);
  }, [label]);
}
