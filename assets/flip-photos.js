(() => {
  const gallery = document.querySelector('.flip-exhibitions');
  const preview = document.querySelector('.flip-photo-preview');
  const dialog = document.querySelector('.flip-photo-dialog');
  if (!gallery || !dialog?.showModal) return;

  const previewImage = preview.querySelector('img');
  const fullImage = dialog.querySelector('img');
  const hover = matchMedia('(any-hover: hover) and (any-pointer: fine)');
  let currentLink;
  let opener;
  let hideTimer;

  function hidePreview() {
    clearTimeout(hideTimer);
    preview.hidden = true;
    currentLink = null;
  }

  function scheduleHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hidePreview, 120);
  }

  function showPreview(link) {
    clearTimeout(hideTimer);
    currentLink = link;
    const thumbnail = link.querySelector('img');
    const rect = link.getBoundingClientRect();
    const margin = 12;
    const viewportWidth = document.documentElement.clientWidth;
    const above = rect.top - margin;
    const below = innerHeight - rect.bottom - margin;
    // Keep a strip of thumbnails exposed even on a short laptop screen.
    const maxHeight = Math.min(600, innerHeight - 2 * margin,
      Math.max(above, below) + Math.min(rect.height / 3, 80));
    const ratio = Number(thumbnail?.getAttribute('width') ?? link.dataset.photoWidth)
      / Number(thumbnail?.getAttribute('height') ?? link.dataset.photoHeight);
    const width = Math.min(760, viewportWidth - 2 * margin, maxHeight * ratio);
    const height = width / ratio;
    const left = Math.max(margin, Math.min(rect.left + (rect.width - width) / 2, viewportWidth - width - margin));
    const top = above >= below
      ? Math.max(margin, rect.top - height - 4)
      : Math.min(innerHeight - height - margin, rect.bottom + 4);
    Object.assign(preview.style, {width: width + 'px', height: height + 'px', left: left + 'px', top: top + 'px'});
    previewImage.src = link.href;
    preview.hidden = false;
  }

  function openPhoto(link) {
    hidePreview();
    opener = link;
    fullImage.src = link.href;
    fullImage.alt = link.querySelector('img')?.alt ?? link.getAttribute('aria-label');
    dialog.showModal();
  }

  gallery.querySelectorAll('.flip-event-photos a, a[data-photo-width]').forEach(link => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse' && hover.matches && !dialog.open) showPreview(link);
    });
    link.addEventListener('pointerleave', scheduleHide);
    link.addEventListener('click', event => {
      if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openPhoto(link);
    });
  });

  preview.addEventListener('pointerenter', () => clearTimeout(hideTimer));
  preview.addEventListener('pointerleave', scheduleHide);
  preview.addEventListener('click', () => { if (currentLink) openPhoto(currentLink); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') hidePreview(); });
  window.addEventListener('scroll', hidePreview, {passive: true});
  window.addEventListener('resize', hidePreview);
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => opener?.focus({preventScroll: true}));
})();

(() => {
  const link = document.querySelector('.flip-article-link');
  const reader = document.querySelector('.flip-article-reader');
  if (!link || !reader?.showPopover) return;

  const frame = reader.querySelector('iframe');
  const closeButton = reader.querySelector('button');
  const hover = matchMedia('(any-hover: hover) and (any-pointer: fine)');
  let timer;
  let pinned = false;
  link.setAttribute('aria-haspopup', 'dialog');
  link.setAttribute('aria-controls', reader.id);
  link.setAttribute('aria-expanded', 'false');

  function positionReader() {
    const rect = link.getBoundingClientRect();
    const viewport = document.documentElement.clientWidth;
    const margin = 12;
    const leftRoom = rect.left - margin * 2;
    const rightRoom = viewport - rect.right - margin * 2;
    let width = Math.min(960, viewport - margin * 2);
    let left = (viewport - width) / 2;
    if (hover.matches && Math.max(leftRoom, rightRoom) >= 600) {
      width = Math.min(width, Math.max(leftRoom, rightRoom));
      left = leftRoom > rightRoom ? rect.left - width - margin : rect.right + margin;
    }
    reader.style.setProperty('--reader-width', width + 'px');
    reader.style.setProperty('--reader-left', left + 'px');
  }

  function openReader(pin) {
    clearTimeout(timer);
    positionReader();
    if (!reader.matches(':popover-open')) reader.showPopover();
    if (!frame.hasAttribute('src')) frame.src = link.href;
    link.setAttribute('aria-expanded', 'true');
    if (pin) {
      pinned = true;
      closeButton.focus({preventScroll: true});
    }
  }

  function scheduleClose() {
    clearTimeout(timer);
    if (pinned) return;
    timer = setTimeout(() => {
      if (!reader.matches(':hover') && !link.matches(':hover') && !reader.contains(document.activeElement)) {
        reader.hidePopover();
      }
    }, 300);
  }

  link.addEventListener('pointerenter', event => {
    clearTimeout(timer);
    if (event.pointerType === 'mouse' && hover.matches) timer = setTimeout(() => openReader(false), 220);
  });
  link.addEventListener('pointerleave', scheduleClose);
  link.addEventListener('click', event => {
    if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openReader(true);
  });
  reader.addEventListener('pointerenter', () => clearTimeout(timer));
  reader.addEventListener('pointerleave', scheduleClose);
  reader.addEventListener('toggle', event => {
    if (event.newState !== 'closed') return;
    clearTimeout(timer);
    link.setAttribute('aria-expanded', 'false');
    if (pinned && (document.activeElement === document.body || reader.contains(document.activeElement))) {
      link.focus({preventScroll: true});
    }
    pinned = false;
  });
  window.addEventListener('resize', () => {
    if (reader.matches(':popover-open')) positionReader();
  });
})();
