(() => {
  const section = document.querySelector('.photo-hero');
  const menu = document.querySelector('.masthead .photo-menu');
  const choice = section.querySelector('.photo-variant');
  const landscape = section.querySelector('.landscape');
  const subject = section.querySelector('.subject');
  const copy = section.querySelector('.photo-copy');
  const directory = new URL('.', landscape.src);

  const measureCopy = () => section.style.setProperty('--copy-end', copy.offsetTop + copy.offsetHeight + 'px');
  const copyObserver = new ResizeObserver(measureCopy);
  copyObserver.observe(section);
  copyObserver.observe(copy);
  const params = new URLSearchParams(location.search);
  const scene = params.get('scene') === 'sea' ? 'sea' : 'desert';
  const shirt = params.get('shirt') === 'white' ? 'white' : 'black';

  const desktopMotion = matchMedia('(min-width: 981px) and (prefers-reduced-motion: no-preference)');
  let stopLoop;
  function updateSubject() {
    const [scene, shirt] = choice.value.split('-');
    const animate = desktopMotion.matches && scene === 'desert' && shirt === 'black';
    const still = new URL('foreground-' + shirt + '-chair-v2.webp?v=chair7', directory);
    stopLoop?.();
    subject.src = still.href;
    stopLoop = animate ? startPhotoLoop(subject, new URL('foreground-black-source.mp4', directory)) : null;
  }
  desktopMotion.addEventListener('change', updateSubject);

  function show(scene, shirt) {
    const background = scene === 'sea' ? 'background-sea.webp?v=sky3' : 'background-desert.webp?v=sand5';
    landscape.src = new URL(background, directory).href;
    updateSubject();
  }

  choice.value = scene + '-' + shirt;
  show(scene, shirt);
  choice.addEventListener('change', () => {
    const [scene, shirt] = choice.value.split('-');
    show(scene, shirt);
    if (location.protocol === 'file:') return;
    const url = new URL(location.href);
    url.searchParams.set('scene', scene);
    url.searchParams.set('shirt', shirt);
    history.replaceState(null, '', url);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) || event.target.closest('a')) menu.open = false;
  });
})();
