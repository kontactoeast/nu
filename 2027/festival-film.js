(() => {
  const button = document.querySelector('#play-festival-film');
  const dialog = document.querySelector('#festival-film-dialog');
  const player = dialog.querySelector('video');
  const poster = document.querySelector('.kv-hero img.festival-kv');

  button.addEventListener('click', () => {
    if (!player.hasAttribute('src')) {
      player.poster = poster.currentSrc || poster.src;
      player.src = button.dataset.filmSrc;
    }

    dialog.showModal();
    player.play().catch(() => {
      // Playback can also be started with the native video controls.
    });
  });

  dialog.addEventListener('close', () => {
    player.pause();
    button.focus({ preventScroll: true });
  });
})();
