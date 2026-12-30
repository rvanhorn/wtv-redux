/**
 * The site's framework takes the whole page element out of the document when the browser drops one of its requests,
 * as Firefox does when a click or Back starts to leave a page in its first second. The window then stood white until
 * the next page came. This puts the element back before the next frame, and `onPutBack` runs after it.
 */
export function keepPageElement(onPutBack) {
  let page = document.documentElement;
  new MutationObserver(() => {
    if (document.documentElement) {
      page = document.documentElement;
      return;
    }
    if (!page) return;
    document.append(page);
    onPutBack();
  }).observe(document, { childList: true });
}
