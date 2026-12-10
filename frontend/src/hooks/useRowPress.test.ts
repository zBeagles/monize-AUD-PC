import { describe, it, expect, vi } from 'vitest';
import { renderHook } from '@/test/render';
import { useRowPress } from './useRowPress';

type Item = { id: string };
const item: Item = { id: 'x1' };

function mouseEvent(): React.MouseEvent & { preventDefault: ReturnType<typeof vi.fn> } {
  return { preventDefault: vi.fn() } as unknown as React.MouseEvent & {
    preventDefault: ReturnType<typeof vi.fn>;
  };
}

describe('useRowPress', () => {
  it('runs onClick on a click', () => {
    const onOpenActions = vi.fn();
    const onClick = vi.fn();
    const { result } = renderHook(() => useRowPress<Item>({ onOpenActions, onClick }));

    result.current.getRowHandlers(item).onClick(mouseEvent());

    expect(onClick).toHaveBeenCalledWith(item);
    expect(onOpenActions).not.toHaveBeenCalled();
  });

  it('opens the actions on a right-click in place of the browser menu', () => {
    const onOpenActions = vi.fn();
    const onClick = vi.fn();
    const { result } = renderHook(() => useRowPress<Item>({ onOpenActions, onClick }));
    const event = mouseEvent();

    result.current.getRowHandlers(item).onContextMenu(event);

    expect(event.preventDefault).toHaveBeenCalled();
    expect(onOpenActions).toHaveBeenCalledWith(item);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('leaves the browser menu alone when disabled, and still clicks', () => {
    const onOpenActions = vi.fn();
    const onClick = vi.fn();
    const { result } = renderHook(() =>
      useRowPress<Item>({ onOpenActions, onClick, enabled: false }),
    );
    const event = mouseEvent();
    const handlers = result.current.getRowHandlers(item);

    handlers.onContextMenu(event);
    handlers.onClick(mouseEvent());

    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(onOpenActions).not.toHaveBeenCalled();
    expect(onClick).toHaveBeenCalledWith(item);
  });

  it('calls the latest callbacks without re-binding the handlers', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { result, rerender } = renderHook(
      ({ onClick }) => useRowPress<Item>({ onOpenActions: vi.fn(), onClick }),
      { initialProps: { onClick: first } },
    );
    const handlers = result.current.getRowHandlers(item);
    rerender({ onClick: second });

    handlers.onClick(mouseEvent());

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith(item);
  });

  it('exposes no touch or press-and-hold handlers', () => {
    const { result } = renderHook(() => useRowPress<Item>({ onOpenActions: vi.fn() }));
    expect(Object.keys(result.current.getRowHandlers(item)).sort()).toEqual([
      'onClick',
      'onContextMenu',
    ]);
  });
});
