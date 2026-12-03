/**
 * PWA 設定：安裝按鈕、Service Worker 註冊、新版本提示、離線／上線通知。
 * @param {HTMLButtonElement} button 安裝按鈕
 * @param {(message:string, actionLabel?:string, onAction?:()=>void)=>void} notify 顯示提示訊息
 */
export function setupPwa(button, notify = () => {}) {
  let installPrompt;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  document.documentElement.classList.toggle('standalone', standalone);

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
    button.hidden = false;
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = undefined;
    button.hidden = true;
    notify('已安裝到裝置，可從主畫面開啟。');
  });
  button.addEventListener('click', async () => {
    if (!installPrompt) return;
    const prompt = installPrompt;
    installPrompt = undefined;
    button.hidden = true;
    await prompt.prompt();
  });

  window.addEventListener('offline', () => notify('目前離線：已快取的森林場景仍可使用。'));
  window.addEventListener('online', () => notify('已恢復網路連線。'));

  if (!import.meta.env.PROD || !window.isSecureContext || !('serviceWorker' in navigator)) return;

  const worker = new URL(import.meta.env.BASE_URL + 'sw.js', document.baseURI);
  let reloading = false;
  const promptUpdate = waiting => notify('森林小徑有新版本。', '立即更新', () => {
    waiting.postMessage({ type: 'SKIP_WAITING' });
  });

  async function register() {
    try {
      const hadController = Boolean(navigator.serviceWorker.controller);
      const registration = await navigator.serviceWorker.register(worker);
      if (registration.waiting && hadController) promptUpdate(registration.waiting);
      registration.addEventListener('updatefound', () => {
        const installing = registration.installing;
        installing?.addEventListener('statechange', () => {
          if (installing.state !== 'installed') return;
          if (navigator.serviceWorker.controller) promptUpdate(installing);
          else notify('已完成離線快取，沒有網路也能開啟。');
        });
      });
      // 回到前景時檢查是否有新版
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) registration.update().catch(() => {});
      });
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || reloading) return;
        reloading = true;
        location.reload();
      });
    } catch (error) {
      console.warn('森林離線快取無法啟用', error);
    }
  }
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}
