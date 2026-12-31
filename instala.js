// aplicativo: guia de instalação no navegador do celular e uso sem internet
(() => {
  const inst = matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches || navigator.standalone === true, g = document.getElementById('instala');
  if (inst) document.documentElement.classList.add('instalado');
  else if (matchMedia('(pointer:coarse)').matches) g.hidden = false;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent); document.getElementById('insIOS').hidden = !ios; document.getElementById('insAnd').hidden = ios;
  document.getElementById('insNao').onclick = () => { g.hidden = true; };
  let pede; const b = document.getElementById('insSim');
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); pede = e; b.hidden = false; });
  b.onclick = async () => { if (!pede) return; pede.prompt(); await pede.userChoice; pede = null; b.hidden = true; };
  addEventListener('appinstalled', () => { g.hidden = true; });
  // versão nova: procura ao abrir e ao voltar para o jogo; se a pessoa ainda está no menu, troca na hora, senão vale na próxima abertura
  if ('serviceWorker' in navigator) {
    const sw = navigator.serviceWorker, tinha = !!sw.controller; let reg; const ve = () => { if (reg) reg.update().catch(() => { }); };
    addEventListener('load', () => sw.register('sw.js', { updateViaCache: 'none' }).then(r => { reg = r; ve(); }).catch(() => { }));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) ve(); });
    sw.addEventListener('controllerchange', () => { if (tinha && estado === 'menu' && !sessionStorage.getItem('trocou')) { sessionStorage.setItem('trocou', 1); location.reload(); } });
  }
})();
