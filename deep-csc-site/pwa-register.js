(() => {
  const installButton = document.querySelector('#pwa-install');
  const languagePicker = document.querySelector('#language');
  if (!installButton) return;

  const labels = {
    en: 'Install Punjab CSC',
    pa: 'Punjab CSC ਐਪ ਇੰਸਟਾਲ ਕਰੋ',
    hi: 'Punjab CSC ऐप इंस्टॉल करें',
  };
  let installPrompt = null;

  function updateLabel() {
    const language = languagePicker?.value || 'en';
    installButton.firstChild.textContent = `${labels[language] || labels.en} `;
  }

  languagePicker?.addEventListener('change', updateLabel);
  updateLabel();

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installPrompt = event;
    installButton.hidden = false;
  });

  installButton.addEventListener('click', async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    installPrompt = null;
    installButton.hidden = choice.outcome !== 'accepted';
  });

  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    installButton.hidden = true;
  });

  if ('serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/service-worker.js', { scope: '/' }).catch(() => {});
    }, { once: true });
  }
})();
