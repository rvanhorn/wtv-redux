import { setText } from '../../../components/icons.js';

const TOAST_VISIBLE_MS = 6500;

/**
 * Everything outside an open modal dialog is dimmed and cannot be pressed, so the toast sits inside
 * the dialog while one is open and in the app otherwise.
 */
export function placeToast({ app, dialog, toast }) {
  if (!toast) return;
  const host = dialog.open && !dialog.dataset.closing ? dialog : app;
  if (toast.parentElement !== host) host.append(toast);
}

export function createToast(state) {
  function showToast(message, undo = null) {
    const refs = state.refs;
    if (!refs.toast) return;
    placeToast(refs);
    clearTimeout(state.toastTimer);
    state.undoAction = undo;
    setText(refs.toastText, message);
    refs.toastUndo.hidden = !undo;
    refs.toast.hidden = false;
    state.toastTimer = setTimeout(() => {
      if (state.refs.toast) state.refs.toast.hidden = true;
      state.undoAction = null;
    }, TOAST_VISIBLE_MS);
  }

  return { showToast };
}
