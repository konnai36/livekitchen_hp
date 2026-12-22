(() => {
  const root = '/livekitchen_hp/b/';
  const key = 'lk_language';
  const currentPath = window.location.pathname;
  const readPreference = () => {
    const match = document.cookie.match(/(?:^|; )lk_language=(ja|en|zh)(?:;|$)/);
    return match ? match[1] : '';
  };
  const savePreference = language => {
    if (!['ja', 'en', 'zh'].includes(language)) return;
    document.cookie = `${key}=${language}; Max-Age=31536000; Path=${root}; SameSite=Lax; Secure`;
  };

  // On the Japanese B landing page, restore a previously chosen language.
  if (currentPath === root) {
    const preference = readPreference();
    if (preference === 'en' || preference === 'zh') {
      document.documentElement.dataset.languageRedirect = "true";
      window.location.replace(`${root}${preference}/${location.search}${location.hash}`);
      return;
    }
  }

  const currentLanguage = currentPath.startsWith(`${root}en/`) ? 'en'
    : currentPath.startsWith(`${root}zh/`) ? 'zh' : 'ja';
  savePreference(currentLanguage);

  document.querySelectorAll('.language-switch a').forEach(link => {
    link.addEventListener('click', () => {
      const href = new URL(link.href, window.location.href).pathname;
      const language = href.startsWith(`${root}en/`) ? 'en'
        : href.startsWith(`${root}zh/`) ? 'zh' : 'ja';
      savePreference(language);
    });
  });
})();
