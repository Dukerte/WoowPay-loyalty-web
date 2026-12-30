/** Full-screen message with a single action, for when something didn't load or save. */
export function Notice(title: string, text: string, buttonLabel: string, onAction: () => void): HTMLElement {
  const el = document.createElement('div');
  el.setAttribute('role', 'alert');
  el.style.cssText = 'max-width:360px;margin:0 auto;padding:48px 24px;text-align:center;color:var(--white)';

  const heading = document.createElement('h2');
  heading.textContent = title;
  heading.style.cssText = 'font-size:1.35rem;margin-bottom:12px';

  const body = document.createElement('p');
  body.textContent = text;
  body.style.cssText = 'opacity:.8;line-height:1.5;margin-bottom:24px';

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'ce-btn';
  button.textContent = buttonLabel;
  button.addEventListener('click', onAction, { once: true });

  el.append(heading, body, button);
  return el;
}
