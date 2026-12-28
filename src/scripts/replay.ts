// No replay before an explicit choice. Settings apply only to this browser and origin.
const key = 'tc-replay-v1';

export function replayAllowed() {
  try {
    return localStorage.getItem(key) === 'yes';
  } catch {
    return false;
  }
}

export function bindReplayPreferences() {
  const box = document.getElementById('replay-preferences');
  const allow = box?.querySelector<HTMLButtonElement>('[data-replay-allow]');
  const deny = box?.querySelector<HTMLButtonElement>('[data-replay-deny]');
  const status = box?.querySelector<HTMLElement>('[role=status]');
  if (!box || !allow || !deny || !status) return;
  const recording = replayAllowed();
  const decline = deny.textContent;
  function render() {
    const enabled = replayAllowed();
    allow!.hidden = enabled;
    deny!.textContent = enabled ? deny!.dataset.stop! : decline;
    status!.textContent = enabled ? status!.dataset.on! : status!.dataset.off!;
  }
  function save(enabled: boolean) {
    try {
      if (enabled) localStorage.setItem(key, 'yes');
      else localStorage.removeItem(key);
      render();
      if (recording && !enabled) location.reload();
    } catch {
      // A browser that blocks preference storage must never opt in.
      box!.hidden = true;
    }
  }
  allow.addEventListener('click', () => save(true));
  deny.addEventListener('click', () => save(false));
  const sync = () => {
    if (recording && !replayAllowed()) location.reload();
    else render();
  };
  window.addEventListener('storage', e => {
    if (e.key === key || e.key === null) sync();
  });
  window.addEventListener('pageshow', sync);
  render();
  box.hidden = false;
}
