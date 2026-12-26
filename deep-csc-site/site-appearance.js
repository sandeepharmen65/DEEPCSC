(() => {
  const defaults = {
    colors: { base: '#160e19', surface: '#291b2e', text: '#fff9fc', accent: '#ff6a35' },
    layout: 'responsive',
    sections: { homeVisit: true, documents: true, news: true, reviews: true, about: true, chatbot: true }
  };
  const sectionTargets = {
    homeVisit: ['#booking'],
    documents: ['#documents'],
    news: ['#opportunities', '#active-offer'],
    reviews: ['#reviews'],
    about: ['.about-faq'],
    chatbot: ['.csc-chat-widget']
  };
  const sectionLinks = {
    homeVisit: ['a[href="#booking"]', 'a[href="#booking-form"]'],
    documents: ['a[href="#documents"]'],
    news: ['a[href="#opportunities"]'],
    reviews: ['a[href="#reviews"]']
  };
  const sectionLabels = {
    en: { homeVisit: 'Home visit request', documents: 'Services and document guides', news: 'Jobs, scholarships and news', reviews: 'Customer reviews', about: 'About and common questions', chatbot: 'Punjab CSC Chatbot' },
    pa: { homeVisit: 'ਘਰ-ਮੁਲਾਕਾਤ ਬੇਨਤੀ', documents: 'ਸੇਵਾਵਾਂ ਅਤੇ ਦਸਤਾਵੇਜ਼ ਗਾਈਡ', news: 'ਨੌਕਰੀਆਂ, ਵਜ਼ੀਫ਼ੇ ਅਤੇ ਖ਼ਬਰਾਂ', reviews: 'ਗਾਹਕ ਰਾਏ', about: 'Punjab CSC ਬਾਰੇ ਅਤੇ ਸਵਾਲ', chatbot: 'Punjab CSC Chatbot' },
    hi: { homeVisit: 'होम विज़िट अनुरोध', documents: 'सेवाएँ और दस्तावेज़ गाइड', news: 'नौकरियाँ, छात्रवृत्तियाँ और समाचार', reviews: 'ग्राहक समीक्षाएँ', about: 'Punjab CSC के बारे में और सवाल', chatbot: 'Punjab CSC Chatbot' }
  };
  const keys = Object.keys(defaults.sections);

  function validColor(value) { return /^#[0-9a-f]{6}$/i.test(String(value || '')); }
  function normalize(value) {
    const result = {
      colors: { ...defaults.colors, ...(value?.colors || {}) },
      layout: value?.layout === 'single-column' ? 'single-column' : 'responsive',
      sections: { ...defaults.sections, ...(value?.sections || {}) }
    };
    for (const key of Object.keys(result.colors)) if (!validColor(result.colors[key])) result.colors[key] = defaults.colors[key];
    for (const key of keys) result.sections[key] = result.sections[key] !== false;
    return result;
  }
  function apply(value) {
    const settings = normalize(value);
    const root = document.documentElement;
    root.style.setProperty('--site-base', settings.colors.base);
    root.style.setProperty('--site-surface', settings.colors.surface);
    root.style.setProperty('--site-text', settings.colors.text);
    root.style.setProperty('--site-accent', settings.colors.accent);
    root.style.setProperty('--plum', settings.colors.base);
    root.style.setProperty('--deep', settings.colors.base);
    root.style.setProperty('--plum-raised', settings.colors.surface);
    root.style.setProperty('--plum-card', settings.colors.surface);
    root.style.setProperty('--text-main', settings.colors.text);
    root.style.setProperty('--ink', settings.colors.text);
    root.style.setProperty('--white', settings.colors.text);
    root.style.setProperty('--ember', settings.colors.accent);
    root.style.setProperty('--teal', settings.colors.accent);
    root.style.setProperty('--lime', settings.colors.accent);
    document.body.dataset.siteLayout = settings.layout;
    for (const [key, selectors] of Object.entries(sectionTargets)) {
      for (const selector of selectors) {
        document.querySelectorAll(selector).forEach(element => { element.hidden = !settings.sections[key]; });
      }
    }
    for (const [key, selectors] of Object.entries(sectionLinks)) {
      for (const selector of selectors) {
        document.querySelectorAll(selector).forEach(element => { element.hidden = !settings.sections[key]; });
      }
    }
    return settings;
  }
  function channelContrast(a, b) {
    const luminance = value => {
      const channels = value.slice(1).match(/.{2}/g).map(channel => parseInt(channel, 16) / 255).map(channel => channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4);
      return .2126 * channels[0] + .7152 * channels[1] + .0722 * channels[2];
    };
    const first = luminance(a), second = luminance(b);
    return (Math.max(first, second) + .05) / (Math.min(first, second) + .05);
  }
  function mountSettings() {
    const form = document.querySelector('#owner-settings .owner-settings-form');
    if (!form || form.querySelector('.owner-appearance-fieldset')) return;
    const fieldset = document.createElement('fieldset');
    fieldset.className = 'owner-appearance-fieldset';
    const legend = document.createElement('legend');
    legend.textContent = 'Website appearance and sections';
    const intro = document.createElement('p');
    intro.className = 'password-note';
    intro.textContent = 'Saved theme and section choices are public. Colors are checked for readable text; hidden sections stay off the website until enabled again.';
    const colors = document.createElement('div');
    colors.className = 'owner-appearance-grid';
    const words = sectionLabels[document.querySelector('#language')?.value] || sectionLabels.en;
    const config = normalize(defaults);
    for (const [key, labelText] of [['base', 'Base background'], ['surface', 'Card and panel'], ['text', 'Text'], ['accent', 'Accent and focus']]) {
      const label = document.createElement('label');
      label.append(document.createTextNode(labelText));
      const input = document.createElement('input');
      input.type = 'color';
      input.name = 'appearanceColor:' + key;
      input.value = config.colors[key];
      input.setAttribute('aria-label', labelText);
      label.append(input);
      colors.append(label);
    }
    const layoutLabel = document.createElement('label');
    layoutLabel.append(document.createTextNode('Content layout'));
    const layout = document.createElement('select');
    layout.name = 'appearanceLayout';
    layout.setAttribute('aria-label', 'Content layout');
    [['responsive', 'Responsive columns'], ['single-column', 'Single column']].forEach(([value, text]) => {
      const option = document.createElement('option'); option.value = value; option.textContent = text; layout.append(option);
    });
    layoutLabel.append(layout);
    const sectionWrap = document.createElement('div');
    sectionWrap.className = 'owner-appearance-sections';
    for (const key of keys) {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.name = 'appearanceSection:' + key;
      input.checked = true;
      input.value = 'true';
      input.setAttribute('aria-label', words[key]);
      const text = document.createElement('span'); text.textContent = words[key];
      label.append(input, text); sectionWrap.append(label);
    }
    const feedback = document.createElement('small');
    feedback.className = 'appearance-feedback';
    feedback.setAttribute('role', 'status');
    feedback.setAttribute('aria-live', 'polite');
    fieldset.append(legend, intro, colors, layoutLabel, sectionWrap, feedback);
    form.insertBefore(fieldset, form.querySelector('.auth-submit'));

    const inputs = key => form.elements['appearanceColor:' + key];
    const collect = () => ({
      colors: { base: inputs('base').value, surface: inputs('surface').value, text: inputs('text').value, accent: inputs('accent').value },
      layout: layout.value,
      sections: Object.fromEntries(keys.map(key => [key, form.elements['appearanceSection:' + key].checked]))
    });
    const preview = () => apply(collect());
    fieldset.addEventListener('input', preview);
    fieldset.addEventListener('change', preview);
    window.PunjabCSCAppearance = Object.freeze({
      readForm(target) {
        const saved = normalize(collect());
        if (channelContrast(saved.colors.text, saved.colors.base) < 4.5 || channelContrast(saved.colors.text, saved.colors.surface) < 4.5) {
          feedback.textContent = 'Text needs at least 4.5:1 contrast against both backgrounds. Choose brighter text or darker surfaces.';
          inputs('text').setCustomValidity('Increase text contrast to at least 4.5:1.');
          inputs('text').reportValidity();
          return null;
        }
        if (channelContrast(saved.colors.accent, saved.colors.base) < 3) {
          feedback.textContent = 'Accent needs at least 3:1 contrast against the base background.';
          inputs('accent').setCustomValidity('Increase accent contrast to at least 3:1.');
          inputs('accent').reportValidity();
          return null;
        }
        inputs('text').setCustomValidity('');
        inputs('accent').setCustomValidity('');
        feedback.textContent = 'Appearance will publish to the public website when you save these settings.';
        return saved;
      },
      apply
    });

    window.DeepCSCBackend.getOwnerSettings().then(saved => {
      const current = normalize(saved?.appearance || defaults);
      for (const key of Object.keys(current.colors)) inputs(key).value = current.colors[key];
      layout.value = current.layout;
      for (const key of keys) form.elements['appearanceSection:' + key].checked = current.sections[key];
      apply(current);
    }).catch(() => {});
  }

  async function loadPublicAppearance() {
    try {
      const saved = await window.DeepCSCBackend?.getPublicAppearance?.();
      window.PunjabCSCPublicFees = saved?.publicFees && typeof saved.publicFees === 'object' ? saved.publicFees : {};
      apply(saved || defaults);
    } catch {
      window.PunjabCSCPublicFees = {};
      apply(defaults);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    loadPublicAppearance();
    const observer = new MutationObserver(mountSettings);
    observer.observe(document.body, { childList: true, subtree: true });
    mountSettings();
  }, { once: true });
})();
