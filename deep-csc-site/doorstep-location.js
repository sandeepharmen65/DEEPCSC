(() => {
  const copy = {
    en: {
      legend: 'Optional GPS for this visit',
      consent: 'I agree to share my current GPS pin once for this home visit. It will stay with my website request; this site does not track me in the background.',
      button: 'Get my location once',
      idle: 'Optional. Your typed address is still required and is checked before a visit is confirmed.',
      denied: 'Location was not received. Check browser permission or continue with your address only.',
      unsupported: 'This browser cannot provide GPS. Continue with your address only.',
      poor: 'The location accuracy is too low to save. You can continue with your address only.',
      success: accuracy => `One GPS point ready · about ±${Math.round(accuracy)} m. It is not continuously tracked.`,
      working: 'Waiting for your device location…'
    },
    pa: {
      legend: 'ਇਸ ਮੁਲਾਕਾਤ ਲਈ ਵਿਕਲਪਿਕ GPS',
      consent: 'ਮੈਂ ਇਸ ਘਰ-ਮੁਲਾਕਾਤ ਲਈ ਆਪਣਾ ਮੌਜੂਦਾ GPS ਪਿੰਨ ਇੱਕ ਵਾਰ ਸਾਂਝਾ ਕਰਨ ਲਈ ਸਹਿਮਤ ਹਾਂ। ਇਹ ਵੈੱਬਸਾਈਟ ਦੀ ਬੇਨਤੀ ਨਾਲ ਹੀ ਰਹੇਗਾ; ਪਿੱਛੇ ਲਗਾਤਾਰ ਟ੍ਰੈਕਿੰਗ ਨਹੀਂ ਹੁੰਦੀ।',
      button: 'ਮੇਰੀ ਲੋਕੇਸ਼ਨ ਇੱਕ ਵਾਰ ਲਵੋ',
      idle: 'ਵਿਕਲਪਿਕ ਹੈ। ਲਿਖਿਆ ਪਤਾ ਲਾਜ਼ਮੀ ਹੈ ਅਤੇ ਮੁਲਾਕਾਤ ਪੱਕੀ ਕਰਨ ਤੋਂ ਪਹਿਲਾਂ ਜਾਂਚਿਆ ਜਾਵੇਗਾ।',
      denied: 'ਲੋਕੇਸ਼ਨ ਨਹੀਂ ਮਿਲੀ। ਬ੍ਰਾਊਜ਼ਰ ਇਜਾਜ਼ਤ ਵੇਖੋ ਜਾਂ ਸਿਰਫ਼ ਪਤਾ ਭੇਜੋ।',
      unsupported: 'ਇਹ ਬ੍ਰਾਊਜ਼ਰ GPS ਨਹੀਂ ਦੇ ਸਕਦਾ। ਸਿਰਫ਼ ਪਤੇ ਨਾਲ ਜਾਰੀ ਰੱਖੋ।',
      poor: 'ਲੋਕੇਸ਼ਨ ਦੀ ਸਹੀਤਾ ਘੱਟ ਹੈ। ਸਿਰਫ਼ ਪਤੇ ਨਾਲ ਜਾਰੀ ਰੱਖ ਸਕਦੇ ਹੋ।',
      success: accuracy => `ਇੱਕ GPS ਪਿੰਨ ਤਿਆਰ · ਲਗਭਗ ±${Math.round(accuracy)} ਮੀਟਰ। ਲਗਾਤਾਰ ਟ੍ਰੈਕਿੰਗ ਨਹੀਂ।`,
      working: 'ਡਿਵਾਈਸ ਦੀ ਲੋਕੇਸ਼ਨ ਦੀ ਉਡੀਕ ਹੈ…'
    },
    hi: {
      legend: 'इस मुलाक़ात के लिए वैकल्पिक GPS',
      consent: 'मैं इस होम विज़िट के लिए अपना वर्तमान GPS पिन एक बार साझा करने की सहमति देता/देती हूँ। यह वेबसाइट अनुरोध के साथ रहेगा; वेबसाइट मुझे पृष्ठभूमि में लगातार ट्रैक नहीं करती।',
      button: 'मेरी लोकेशन एक बार लें',
      idle: 'वैकल्पिक है। लिखा हुआ पता ज़रूरी है और मुलाक़ात तय करने से पहले जाँचा जाएगा।',
      denied: 'लोकेशन नहीं मिली। ब्राउज़र अनुमति जाँचें या केवल पता भेजें।',
      unsupported: 'यह ब्राउज़र GPS नहीं दे सकता। केवल पते से जारी रखें।',
      poor: 'लोकेशन की सटीकता बहुत कम है। आप केवल पते से जारी रख सकते हैं।',
      success: accuracy => `एक GPS पिन तैयार · लगभग ±${Math.round(accuracy)} मीटर। लगातार ट्रैकिंग नहीं।`,
      working: 'डिवाइस की लोकेशन का इंतज़ार है…'
    }
  };

  function addLocationControl() {
    const form = document.querySelector('#booking-form');
    if (!form || form.querySelector('.doorstep-location-share')) return;

    const fieldset = document.createElement('fieldset');
    fieldset.className = 'doorstep-location-share';
    const legend = document.createElement('legend');
    const label = document.createElement('label');
    label.className = 'doorstep-location-consent';
    const consent = document.createElement('input');
    consent.type = 'checkbox';
    consent.name = 'locationConsent';
    const text = document.createElement('span');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'owner-tool-button doorstep-location-button';
    const status = document.createElement('small');
    status.className = 'doorstep-location-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    const latitude = document.createElement('input');
    latitude.type = 'hidden';
    latitude.name = 'locationLatitude';
    const longitude = document.createElement('input');
    longitude.type = 'hidden';
    longitude.name = 'locationLongitude';
    const accuracy = document.createElement('input');
    accuracy.type = 'hidden';
    accuracy.name = 'locationAccuracy';

    const getCopy = () => copy[document.querySelector('#language')?.value] || copy.en;
    const render = () => {
      const words = getCopy();
      legend.textContent = words.legend;
      text.textContent = words.consent;
      button.textContent = words.button;
      if (!latitude.value) status.textContent = words.idle;
    };
    render();
    label.append(consent, text);
    fieldset.append(legend, label, button, status, latitude, longitude, accuracy);
    form.querySelector('#charge')?.before(fieldset);

    const clearPoint = () => {
      latitude.value = '';
      longitude.value = '';
      accuracy.value = '';
    };
    consent.addEventListener('change', () => {
      if (!consent.checked) clearPoint();
      render();
    });
    button.addEventListener('click', () => {
      const words = getCopy();
      if (!consent.checked) {
        status.textContent = words.idle;
        consent.focus();
        return;
      }
      clearPoint();
      if (!navigator.geolocation) {
        status.textContent = words.unsupported;
        return;
      }
      button.disabled = true;
      status.textContent = words.working;
      navigator.geolocation.getCurrentPosition(position => {
        button.disabled = false;
        const pointAccuracy = Number(position.coords.accuracy);
        if (!Number.isFinite(pointAccuracy) || pointAccuracy <= 0 || pointAccuracy > 20000) {
          status.textContent = getCopy().poor;
          return;
        }
        latitude.value = String(position.coords.latitude);
        longitude.value = String(position.coords.longitude);
        accuracy.value = String(pointAccuracy);
        status.textContent = getCopy().success(pointAccuracy);
      }, () => {
        button.disabled = false;
        status.textContent = getCopy().denied;
      }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
    });
    document.querySelector('#language')?.addEventListener('change', render);
  }

  document.addEventListener('DOMContentLoaded', addLocationControl, { once: true });
})();
