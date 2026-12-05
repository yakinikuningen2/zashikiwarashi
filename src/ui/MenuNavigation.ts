/** Keyboard navigation for in-game menus. The title keeps its existing behavior. */
export function bindMenuNavigation(container: HTMLElement, enabled: () => boolean = () => true) {
  const controls = () => [...container.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),summary')].filter(element => element.getClientRects().length > 0);
  const focus = (element: HTMLElement | undefined) => { element?.focus({ preventScroll: true }); element?.scrollIntoView({ block: 'nearest' }); };
  container.addEventListener('keydown', event => {
    if (!enabled() || event.ctrlKey || event.metaKey || event.altKey) return;
    const elements = controls(), current = document.activeElement as HTMLElement;
    if (!elements.length) return;
    const index = elements.indexOf(current);
    const handled = () => { const app = container.closest<HTMLElement>('#app'); if (app) app.dataset.controls = 'keyboard'; event.preventDefault(); event.stopPropagation(); };
    if (event.key === 'PageDown' || event.key === 'PageUp') {
      const area = container.querySelector<HTMLElement>('[data-menu-scroll],.task-menu') ?? container.querySelector<HTMLElement>('.menu');
      if (area) { handled(); area.scrollBy(0, area.clientHeight * .75 * (event.key === 'PageDown' ? 1 : -1)); }
    } else if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && current.tagName === 'SELECT') {
      handled(); const select = current as HTMLSelectElement, direction = event.key === 'ArrowRight' ? 1 : -1;
      select.selectedIndex = (select.selectedIndex + direction + select.options.length) % select.options.length; select.dispatchEvent(new Event('change', { bubbles: true }));
    } else if (event.key === 'Tab' || event.key.startsWith('Arrow') || event.key === 'Home' || event.key === 'End') {
      handled(); const direction = event.key === 'ArrowUp' || event.key === 'ArrowLeft' || (event.key === 'Tab' && event.shiftKey) ? -1 : 1;
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? elements.length - 1 : index < 0 ? (direction > 0 ? 0 : elements.length - 1) : (index + direction + elements.length) % elements.length;
      focus(elements[next]);
    } else if (event.key === 'Enter') {
      handled(); if (index < 0) { focus(elements[0]); return; }
      if (current.tagName === 'SELECT') {
        const select = current as HTMLSelectElement; select.selectedIndex = (select.selectedIndex + 1) % select.options.length; select.dispatchEvent(new Event('change', { bubbles: true }));
      } else current.click();
    }
  });
  return { focusFirst: () => focus(controls()[0]) };
}
