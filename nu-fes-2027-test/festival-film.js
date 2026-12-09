const filmLink = document.querySelector('#play-festival-film');
const dialog = document.querySelector('#festival-film-dialog');
const player = dialog.querySelector('video');
const poster = document.querySelector('.kv-hero img.festival-kv');

filmLink.addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
      typeof dialog.showModal !== 'function') return;
  event.preventDefault();

  if (!player.hasAttribute('src')) {
    player.poster = poster.currentSrc || poster.src;
    player.src = filmLink.href;
  }

  dialog.showModal();
  player.play().catch(() => {
    // The native controls remain available if playback requires another gesture.
  });
});

dialog.addEventListener('close', () => {
  player.pause();
  filmLink.focus();
});
