const filmLink = document.querySelector('#play-festival-film');
const poster = document.querySelector('.kv-hero img.festival-kv');
let player;

filmLink.addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();

  if (!player) {
    player = document.createElement('video');
    player.className = poster.className;
    player.width = poster.width;
    player.height = poster.height;
    player.poster = poster.currentSrc || poster.src;
    player.src = filmLink.href;
    player.controls = true;
    player.playsInline = true;
    player.setAttribute('aria-label', 'NU Festival 2027');
    player.tabIndex = 0;
    poster.replaceWith(player);
  }

  player.focus();
  player.play().catch(() => {
    // The native controls remain available if the browser blocks playback.
  });
});
