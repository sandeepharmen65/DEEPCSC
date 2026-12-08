(() => {
  const launch = document.querySelector('#csc-chat-launch');
  const panel = document.querySelector('#csc-chat-panel');
  const messages = document.querySelector('#csc-chat-messages');
  const quick = document.querySelector('#csc-chat-quick');
  const form = document.querySelector('#csc-chat-form');
  const input = document.querySelector('#csc-chat-input');
  const language = document.querySelector('#language');
  if (!launch || !panel || !messages || !quick || !form || !input) return;
  const cookieBanner = document.querySelector('#cookie-banner');
  const widget = launch.closest('.csc-chat-widget');
  const updateCookieOffset = () => {
    const height = cookieBanner && !cookieBanner.hidden ? Math.ceil(cookieBanner.getBoundingClientRect().height) : 0;
    widget?.style.setProperty('--csc-cookie-height', `${height}px`);
  };
  updateCookieOffset();
  if (cookieBanner && widget) {
    new MutationObserver(updateCookieOffset).observe(cookieBanner, { attributes: true, attributeFilter: ['hidden'] });
    window.addEventListener('resize', updateCookieOffset, { passive: true });
  }

  const copy = {
    en: {
      subtitle: 'Punjab CSC website guide', placeholder: 'Ask about a service…', send: 'Send message', clear: 'Clear chat',
      privacy: 'Public service guidance only. Chat stays on this page and is not saved or sent to WhatsApp. Never share OTPs or ID numbers.',
      greeting: 'Hi! I’m CSC Chatbot. I can guide you through public service information, document checklists, fee estimates, home visits and account basics. I cannot see your account or files.',
      sensitive: 'For your safety, I did not display that message. Please do not enter Aadhaar/PAN numbers, passwords, OTPs or private document details here.',
      service: 'Browse the A–Z services, select one, and read its checklist before submitting a private request. Official requirements and final fees are confirmed before work starts.',
      fees: 'The website shows service estimates where available. Government portal charges can change, so Punjab CSC confirms the current official fee and service charge before paid work begins.',
      home: 'Doorstep visits are available only in the Sangrur area, Budhlada and Moonak. Choose your area and share the full address in the website form. Punjab CSC will verify the address and confirm the requested time before the visit.',
      account: 'Sign in or create your customer account from Login / Register. After sign-in, open My account to edit your profile, track requests and manage your own documents.',
      password: 'Use Forgot password on the sign-in screen. A reset link can be sent only to a verified recovery email on the account. Never share your password or reset link in chat.',
      news: 'Open Punjab News for links to government recruitment, scholarship and scheme notices. Check the issuing department’s page for current eligibility and last dates.',
      privacyAnswer: 'Your requests and uploaded files stay in your signed-in website account. This chatbot does not send or save messages. A separate optional consent is required before your name, mobile and selected service can be shared with Punjab CSC over WhatsApp; files, identity details and message notes are excluded.',
      contact: 'Punjab CSC is in Chhajli, Sunam and is open 24 hours. You can open WhatsApp support yourself using the contact link; the chatbot will not open it automatically.',
      fallback: 'I can help with services, checklists, fee estimates, home visits, Punjab notices and account basics. Do not share OTPs, passwords or identity numbers. For a private account issue, sign in or contact Punjab CSC.',
      quick: [['Find a service', 'service'], ['Home visit', 'home'], ['Fees', 'fees'], ['My account', 'account']],
      actions: { documents: 'Browse services', home: 'Request a home visit', account: 'Open My account', news: 'Open Punjab News', whatsapp: 'Open WhatsApp support' }
    },
    pa: {
      subtitle: 'ਪੰਜਾਬ CSC ਵੈੱਬਸਾਈਟ ਗਾਈਡ', placeholder: 'ਸੇਵਾ ਬਾਰੇ ਪੁੱਛੋ…', send: 'ਸੁਨੇਹਾ ਭੇਜੋ', clear: 'ਚੈਟ ਸਾਫ਼ ਕਰੋ',
      privacy: 'ਸਿਰਫ਼ ਜਨਤਕ ਸੇਵਾ ਜਾਣਕਾਰੀ। ਚੈਟ ਇਸ ਪੇਜ ਉੱਤੇ ਰਹਿੰਦੀ ਹੈ; ਸੇਵ ਜਾਂ WhatsApp ਤੇ ਨਹੀਂ ਭੇਜੀ ਜਾਂਦੀ। OTP ਜਾਂ ID ਨੰਬਰ ਨਾ ਲਿਖੋ।',
      greeting: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ CSC Chatbot ਹਾਂ। ਮੈਂ ਜਨਤਕ ਸੇਵਾਵਾਂ, ਦਸਤਾਵੇਜ਼ ਚੈੱਕਲਿਸਟ, ਫੀਸ ਅੰਦਾਜ਼ੇ, ਘਰ ਸੇਵਾ ਅਤੇ ਖਾਤੇ ਬਾਰੇ ਰਾਹਨੁਮਾਈ ਕਰ ਸਕਦਾ ਹਾਂ। ਮੈਨੂੰ ਤੁਹਾਡਾ ਖਾਤਾ ਜਾਂ ਫਾਈਲਾਂ ਨਹੀਂ ਦਿਖਦੀਆਂ।',
      sensitive: 'ਤੁਹਾਡੀ ਸੁਰੱਖਿਆ ਲਈ ਇਹ ਸੁਨੇਹਾ ਨਹੀਂ ਦਿਖਾਇਆ। ਇੱਥੇ ਆਧਾਰ/PAN ਨੰਬਰ, ਪਾਸਵਰਡ, OTP ਜਾਂ ਨਿੱਜੀ ਦਸਤਾਵੇਜ਼ ਦੀ ਜਾਣਕਾਰੀ ਨਾ ਲਿਖੋ।',
      service: 'A–Z ਸੇਵਾਵਾਂ ਵੇਖੋ, ਸੇਵਾ ਚੁਣੋ ਅਤੇ ਨਿੱਜੀ ਬੇਨਤੀ ਭੇਜਣ ਤੋਂ ਪਹਿਲਾਂ ਚੈੱਕਲਿਸਟ ਪੜ੍ਹੋ। ਸਰਕਾਰੀ ਲੋੜਾਂ ਅਤੇ ਅੰਤਿਮ ਫੀਸ ਕੰਮ ਸ਼ੁਰੂ ਕਰਨ ਤੋਂ ਪਹਿਲਾਂ ਪੱਕੀ ਕੀਤੀ ਜਾਂਦੀ ਹੈ।',
      fees: 'ਜਿੱਥੇ ਉਪਲਬਧ ਹੋਵੇ, ਵੈੱਬਸਾਈਟ ਸੇਵਾ ਦਾ ਅੰਦਾਜ਼ਾ ਦਿਖਾਉਂਦੀ ਹੈ। ਸਰਕਾਰੀ ਪੋਰਟਲ ਫੀਸ ਬਦਲ ਸਕਦੀ ਹੈ; ਭੁਗਤਾਨ ਤੋਂ ਪਹਿਲਾਂ ਮੌਜੂਦਾ ਫੀਸ ਦੱਸੀ ਜਾਵੇਗੀ।',
      home: 'ਘਰ ਆਉਣ ਦੀ ਸੇਵਾ ਸਿਰਫ਼ ਸੰਗਰੂਰ ਇਲਾਕੇ, ਬੁਢਲਾਡਾ ਅਤੇ ਮੂਨਕ ਵਿੱਚ ਹੈ। ਵੈੱਬਸਾਈਟ ਫਾਰਮ ਵਿੱਚ ਇਲਾਕਾ ਅਤੇ ਪੂਰਾ ਪਤਾ ਦਿਓ। Punjab CSC ਪਤੇ ਦੀ ਜਾਂਚ ਕਰਕੇ ਮੁਲਾਕਾਤ ਦਾ ਸਮਾਂ ਪੱਕਾ ਕਰੇਗਾ।',
      account: 'Login / Register ਰਾਹੀਂ ਗਾਹਕ ਖਾਤਾ ਖੋਲ੍ਹੋ। ਲਾਗਇਨ ਤੋਂ ਬਾਅਦ My account ਵਿੱਚ ਆਪਣੀ ਪ੍ਰੋਫ਼ਾਈਲ, ਬੇਨਤੀਆਂ ਅਤੇ ਆਪਣੇ ਦਸਤਾਵੇਜ਼ ਸੰਭਾਲੋ।',
      password: 'ਲਾਗਇਨ ਪੇਜ ਤੇ Forgot password ਵਰਤੋ। ਰੀਸੈੱਟ ਲਿੰਕ ਸਿਰਫ਼ ਖਾਤੇ ਦੀ verified recovery email ਤੇ ਆ ਸਕਦਾ ਹੈ। ਆਪਣਾ ਪਾਸਵਰਡ ਜਾਂ ਲਿੰਕ ਚੈਟ ਵਿੱਚ ਨਾ ਭੇਜੋ।',
      news: 'Punjab News ਵਿੱਚ ਸਰਕਾਰੀ ਭਰਤੀ, ਸਕਾਲਰਸ਼ਿਪ ਅਤੇ ਸਕੀਮਾਂ ਦੇ ਲਿੰਕ ਵੇਖੋ। ਆਖ਼ਰੀ ਮਿਤੀ ਅਤੇ ਯੋਗਤਾ ਜਾਰੀ ਕਰਨ ਵਾਲੇ ਵਿਭਾਗ ਤੋਂ ਜਾਂਚੋ।',
      privacyAnswer: 'ਤੁਹਾਡੀਆਂ ਬੇਨਤੀਆਂ ਅਤੇ ਫਾਈਲਾਂ ਲਾਗਇਨ ਕੀਤੇ ਵੈੱਬਸਾਈਟ ਖਾਤੇ ਵਿੱਚ ਰਹਿੰਦੀਆਂ ਹਨ। ਇਹ ਚੈਟਬੋਟ ਸੁਨੇਹੇ ਨਾ ਸੇਵ ਕਰਦਾ ਹੈ ਨਾ ਭੇਜਦਾ ਹੈ। WhatsApp ਉੱਤੇ ਸਿਰਫ਼ ਨਾਮ, ਮੋਬਾਈਲ ਅਤੇ ਚੁਣੀ ਸੇਵਾ ਸਾਂਝੀ ਕਰਨ ਲਈ ਵੱਖਰੀ ਮਨਜ਼ੂਰੀ ਲੋੜੀਂਦੀ ਹੈ; ਫਾਈਲਾਂ, ID ਜਾਣਕਾਰੀ ਅਤੇ ਸੁਨੇਹੇ ਦੀ ਲਿਖਤ ਨਹੀਂ ਭੇਜੀ ਜਾਂਦੀ।',
      contact: 'Punjab CSC ਛਾਜਲੀ, ਸੁਨਾਮ ਵਿੱਚ ਹੈ ਅਤੇ 24 ਘੰਟੇ ਖੁੱਲ੍ਹਾ ਹੈ। WhatsApp ਸਹਾਇਤਾ ਦਾ ਲਿੰਕ ਤੁਸੀਂ ਆਪ ਖੋਲ੍ਹ ਸਕਦੇ ਹੋ; ਚੈਟਬੋਟ ਆਪਣੇ ਆਪ ਨਹੀਂ ਖੋਲ੍ਹੇਗਾ।',
      fallback: 'ਮੈਂ ਸੇਵਾਵਾਂ, ਚੈੱਕਲਿਸਟ, ਫੀਸ ਅੰਦਾਜ਼ੇ, ਘਰ ਸੇਵਾ, ਪੰਜਾਬ ਨੋਟਿਸ ਅਤੇ ਖਾਤੇ ਬਾਰੇ ਮਦਦ ਕਰ ਸਕਦਾ ਹਾਂ। OTP, ਪਾਸਵਰਡ ਜਾਂ ID ਨੰਬਰ ਨਾ ਲਿਖੋ। ਨਿੱਜੀ ਖਾਤੇ ਦੀ ਮਦਦ ਲਈ ਲਾਗਇਨ ਕਰੋ ਜਾਂ Punjab CSC ਨਾਲ ਸੰਪਰਕ ਕਰੋ।',
      quick: [['ਸੇਵਾ ਲੱਭੋ', 'service'], ['ਘਰ ਸੇਵਾ', 'home'], ['ਫੀਸ', 'fees'], ['ਮੇਰਾ ਖਾਤਾ', 'account']],
      actions: { documents: 'ਸੇਵਾਵਾਂ ਵੇਖੋ', home: 'ਘਰ ਸੇਵਾ ਮੰਗੋ', account: 'ਮੇਰਾ ਖਾਤਾ ਖੋਲ੍ਹੋ', news: 'ਪੰਜਾਬ ਨਿਊਜ਼', whatsapp: 'WhatsApp ਸਹਾਇਤਾ ਖੋਲ੍ਹੋ' }
    },
    hi: {
      subtitle: 'पंजाब CSC वेबसाइट गाइड', placeholder: 'सेवा के बारे में पूछें…', send: 'संदेश भेजें', clear: 'चैट साफ़ करें',
      privacy: 'केवल सार्वजनिक सेवा जानकारी। चैट इसी पेज पर रहती है; सेव या WhatsApp पर नहीं भेजी जाती। OTP या ID नंबर न लिखें।',
      greeting: 'नमस्ते! मैं CSC Chatbot हूँ। मैं सार्वजनिक सेवाओं, दस्तावेज़ चेकलिस्ट, शुल्क अनुमान, होम विज़िट और खाते के बारे में मार्गदर्शन कर सकता हूँ। मुझे आपका खाता या फाइलें नहीं दिखतीं।',
      sensitive: 'आपकी सुरक्षा के लिए यह संदेश नहीं दिखाया। यहाँ आधार/PAN नंबर, पासवर्ड, OTP या निजी दस्तावेज़ की जानकारी न लिखें।',
      service: 'A–Z सेवाएँ देखें, सेवा चुनें और निजी अनुरोध भेजने से पहले चेकलिस्ट पढ़ें। सरकारी आवश्यकताएँ और अंतिम शुल्क काम शुरू होने से पहले पक्के किए जाते हैं।',
      fees: 'जहाँ उपलब्ध हो, वेबसाइट सेवा का अनुमान दिखाती है। सरकारी पोर्टल शुल्क बदल सकता है; भुगतान से पहले मौजूदा शुल्क बताया जाएगा।',
      home: 'होम विज़िट केवल संगरूर क्षेत्र, बुढलाडा और मूनक में उपलब्ध है। वेबसाइट फ़ॉर्म में क्षेत्र और पूरा पता दें। Punjab CSC पते की जाँच करके आने का समय पक्का करेगा।',
      account: 'Login / Register से ग्राहक खाता बनाएँ। लॉगिन के बाद My account में अपनी प्रोफ़ाइल, अनुरोध और अपने दस्तावेज़ प्रबंधित करें।',
      password: 'साइन-इन पेज पर Forgot password चुनें। रीसेट लिंक केवल खाते के verified recovery email पर भेजा जा सकता है। पासवर्ड या लिंक चैट में न दें।',
      news: 'Punjab News में सरकारी भर्ती, छात्रवृत्ति और योजनाओं के लिंक देखें। अंतिम तारीख और पात्रता जारी करने वाले विभाग से जाँचें।',
      privacyAnswer: 'आपके अनुरोध और अपलोड की गई फाइलें आपके साइन-इन वेबसाइट खाते में रहती हैं। यह चैटबोट संदेश सेव या भेजता नहीं है। WhatsApp पर केवल नाम, मोबाइल और चुनी सेवा साझा करने के लिए अलग सहमति चाहिए; फाइलें, ID जानकारी और संदेश का विवरण नहीं भेजा जाता।',
      contact: 'Punjab CSC छाजली, सुनाम में है और 24 घंटे खुला है। WhatsApp सहायता लिंक आप स्वयं खोल सकते हैं; चैटबोट इसे अपने आप नहीं खोलेगा।',
      fallback: 'मैं सेवाओं, चेकलिस्ट, शुल्क अनुमान, होम विज़िट, पंजाब नोटिस और खाते की जानकारी दे सकता हूँ। OTP, पासवर्ड या ID नंबर न लिखें। निजी खाते की मदद के लिए लॉगिन करें या Punjab CSC से संपर्क करें।',
      quick: [['सेवा खोजें', 'service'], ['होम विज़िट', 'home'], ['शुल्क', 'fees'], ['मेरा खाता', 'account']],
      actions: { documents: 'सेवाएँ देखें', home: 'होम विज़िट अनुरोध', account: 'My account खोलें', news: 'Punjab News खोलें', whatsapp: 'WhatsApp सहायता खोलें' }
    }
  };

  let greeted = false;
  const currentCopy = () => copy[language?.value] || copy.en;
  const addMessage = (text, role, action) => {
    const row = document.createElement('article');
    row.className = `csc-chat-message ${role === 'user' ? 'is-user' : 'is-bot'}`;
    const bubble = document.createElement('p');
    bubble.textContent = text;
    row.append(bubble);
    if (action) {
      const button = document.createElement('button');
      button.className = 'csc-chat-action';
      button.type = 'button';
      button.textContent = currentCopy().actions[action];
      button.addEventListener('click', () => {
        panel.hidden = true;
        launch.setAttribute('aria-expanded', 'false');
        if (action === 'account') document.querySelector('#account-open')?.click();
        else if (action === 'whatsapp') window.open('https://wa.me/917986630948', '_blank', 'noopener,noreferrer');
        else document.querySelector(action === 'documents' ? '#documents' : action === 'home' ? '#booking' : '#opportunities')?.scrollIntoView({ behavior: 'smooth' });
      });
      row.append(button);
    }
    messages.append(row);
    messages.scrollTop = messages.scrollHeight;
  };
  const greet = () => addMessage(currentCopy().greeting, 'bot');
  const isSensitive = (text) => /\b\d{12}\b/.test(text)
    || /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i.test(text)
    || /\b(?:otp|one.time.password|password|aadhaar|aadhar|pan card|account number)\b.{0,50}\b[\w@#*+-]{3,}/i.test(text);
  const answer = (question) => {
    const text = question.toLocaleLowerCase();
    if (/\b(password|forgot|reset|login|log in|sign in|account|profile|track|application number)\b|ਪਾਸਵਰਡ|ਖਾਤਾ|लॉगिन|पासवर्ड|खाता/.test(text)) {
      return { text: /forgot|reset|ਪਾਸਵਰਡ|पासवर्ड/.test(text) ? currentCopy().password : currentCopy().account, action: 'account' };
    }
    if (/\b(fee|fees|price|cost|payment|charge|paise|rate)\b|ਫੀਸ|ਕਿੰਨੇ|ਕੀਮਤ|शुल्क|कीमत|पैसे/.test(text)) return { text: currentCopy().fees };
    if (/\b(home|visit|house|distance|km|kilomet|ghar|ਘਰ|ਘਰੇ|ਕਿਲੋਮੀਟਰ|घर|किलोमीटर|भेंट)\b/.test(text)) return { text: currentCopy().home, action: 'home' };
    if (/\b(job|recruit|scholarship|scheme|news|vacancy|last date|deadline)\b|ਨੌਕਰੀ|ਭਰਤੀ|ਸਕਾਲਰਸ਼ਿਪ|ਯੋਜਨਾ|ਨਿਊਜ਼|नौकरी|भर्ती|छात्रवृत्ति|योजना/.test(text)) return { text: currentCopy().news, action: 'news' };
    if (/\b(privacy|secure|security|data|whatsapp|documents private)\b|ਪਰਾਈਵੇਸੀ|ਨਿੱਜੀ|ਸੁਰੱਖਿਆ|ਡਾਟਾ|ਦਸਤਾਵੇਜ਼|गोपनीयता|निजी|सुरक्षा|डेटा|दस्तावेज/.test(text)) return { text: currentCopy().privacyAnswer };
    if (/\b(contact|phone|number|whatsapp|call|help)\b|ਸੰਪਰਕ|ਫੋਨ|ਮਦਦ|ਸਹਾਇਤਾ|संपर्क|फोन|मदद|सहायता/.test(text)) return { text: currentCopy().contact, action: 'whatsapp' };
    if (/\b(service|document|certificate|apply|application|upload|checklist|paper|required|proof)\b|ਸੇਵਾ|ਸਰਟੀਫਿਕੇਟ|ਅਪਲਾਈ|ਦਸਤਾਵੇਜ਼|ਕਾਗਜ਼|ਕਾਗਜ਼|ਲੋੜੀਂਦੇ|सेवा|प्रमाणपत्र|आवेदन|दस्तावेज|कागज़|ज़रूरी/.test(text)) return { text: currentCopy().service, action: 'documents' };
    if (/\b(hi|hello|hey|sat sri akal|namaste)\b|ਸਤ ਸ੍ਰੀ ਅਕਾਲ|ਨਮਸਤੇ|नमस्ते/.test(text)) return { text: currentCopy().greeting };
    return { text: currentCopy().fallback };
  };
  const replyTo = (question) => {
    if (isSensitive(question)) {
      addMessage(currentCopy().sensitive, 'bot');
      return;
    }
    addMessage(question, 'user');
    const result = answer(question);
    addMessage(result.text, 'bot', result.action);
  };
  const renderQuick = () => {
    quick.replaceChildren();
    currentCopy().quick.forEach(([label, intent]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', () => replyTo(intent));
      quick.append(button);
    });
  };
  const renderLanguage = () => {
    const content = currentCopy();
    document.querySelector('#csc-chat-subtitle').textContent = content.subtitle;
    document.querySelector('#csc-chat-privacy').textContent = content.privacy;
    input.placeholder = content.placeholder;
    document.querySelector('#csc-chat-send').setAttribute('aria-label', content.send);
    document.querySelector('#csc-chat-clear').setAttribute('aria-label', content.clear);
    renderQuick();
  };
  const close = () => {
    panel.hidden = true;
    launch.setAttribute('aria-expanded', 'false');
    launch.focus();
  };

  launch.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    launch.setAttribute('aria-expanded', String(!panel.hidden));
    if (!greeted && !panel.hidden) {
      greet();
      greeted = true;
    }
    if (!panel.hidden) input.focus();
  });
  document.querySelector('#csc-chat-close').addEventListener('click', close);
  document.querySelector('#csc-chat-clear').addEventListener('click', () => {
    messages.replaceChildren();
    greet();
  });
  panel.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') close();
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const question = String(input.value || '').trim().slice(0, 500);
    if (!question) return;
    input.value = '';
    replyTo(question);
  });
  language?.addEventListener('change', renderLanguage);
  renderLanguage();
})();
