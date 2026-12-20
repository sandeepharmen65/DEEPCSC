(() => {
  const copy = {
    en: {
      legend: 'Optional map pin for this appointment',
      consent: 'I agree to share the map pin or one-time GPS point with this website request. The exact point is stored in my private account and is not sent to WhatsApp.',
      button: 'Use my current GPS once',
      idle: 'Choose a point on the map. Sharing it is optional for a home visit and required for a shop appointment.',
      selected: 'Map pin selected. Check the box above to save it with your request.',
      saved: accuracy => `One location point ready · approximate accuracy ±${Math.round(accuracy)} m. No background tracking.`,
      denied: 'Location was not received. Check browser permission or choose a point on the map.',
      unsupported: 'This browser cannot provide GPS. Choose a point on the map instead.',
      poor: 'The GPS reading is not accurate enough. Choose a point on the map instead.',
      working: 'Waiting for your device location…',
      mapName: 'Interactive map. Click or tap to place your appointment pin.',
      mapNote: 'OpenStreetMap map images are loaded from OpenStreetMap servers, which receive your IP address and the map area requested. Your exact pin is saved only to your website account after consent.',
      mapError: 'Map tiles could not load. You can still provide your written address.',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      recenter: 'Center map on Sangrur',
      pinLabel: 'Selected location pin'
    },
    pa: {
      legend: 'ਇਸ ਬੁਕਿੰਗ ਲਈ ਵਿਕਲਪਿਕ ਨਕਸ਼ਾ ਪਿੰਨ',
      consent: 'ਮੈਂ ਇਸ ਵੈੱਬਸਾਈਟ ਬੇਨਤੀ ਨਾਲ ਨਕਸ਼ੇ ਦਾ ਪਿੰਨ ਜਾਂ ਇੱਕ ਵਾਰ GPS ਸਥਾਨ ਸਾਂਝਾ ਕਰਨ ਲਈ ਸਹਿਮਤ ਹਾਂ। ਸਹੀ ਪਿੰਨ ਮੇਰੇ ਨਿੱਜੀ ਅਕਾਊਂਟ ਵਿੱਚ ਰਹੇਗਾ ਅਤੇ WhatsApp ਤੇ ਨਹੀਂ ਜਾਵੇਗਾ।',
      button: 'ਮੌਜੂਦਾ GPS ਸਥਾਨ ਇੱਕ ਵਾਰ ਲਵੋ',
      idle: 'ਨਕਸ਼ੇ ਤੇ ਸਥਾਨ ਚੁਣੋ। ਘਰ-ਮੁਲਾਕਾਤ ਲਈ ਸਾਂਝਾ ਕਰਨਾ ਵਿਕਲਪਿਕ ਹੈ ਅਤੇ ਦੁਕਾਨ ਬੁਕਿੰਗ ਲਈ ਲਾਜ਼ਮੀ ਹੈ।',
      selected: 'ਨਕਸ਼ੇ ਦਾ ਪਿੰਨ ਚੁਣਿਆ ਗਿਆ। ਬੇਨਤੀ ਨਾਲ ਸੇਵ ਕਰਨ ਲਈ ਉੱਪਰ ਵਾਲਾ ਬਾਕਸ ਚੁਣੋ।',
      saved: accuracy => `ਇੱਕ ਸਥਾਨ ਪਿੰਨ ਤਿਆਰ · ਲਗਭਗ ±${Math.round(accuracy)} ਮੀਟਰ। ਪਿੱਛੇ ਲਗਾਤਾਰ ਟ੍ਰੈਕਿੰਗ ਨਹੀਂ।`,
      denied: 'ਸਥਾਨ ਨਹੀਂ ਮਿਲਿਆ। ਬ੍ਰਾਊਜ਼ਰ ਇਜਾਜ਼ਤ ਵੇਖੋ ਜਾਂ ਨਕਸ਼ੇ ਤੇ ਪਿੰਨ ਚੁਣੋ।',
      unsupported: 'ਇਸ ਬ੍ਰਾਊਜ਼ਰ ਤੋਂ GPS ਨਹੀਂ ਮਿਲਦਾ। ਨਕਸ਼ੇ ਤੇ ਪਿੰਨ ਚੁਣੋ।',
      poor: 'GPS ਸਥਾਨ ਕਾਫ਼ੀ ਸਹੀ ਨਹੀਂ। ਨਕਸ਼ੇ ਤੇ ਪਿੰਨ ਚੁਣੋ।',
      working: 'ਡਿਵਾਈਸ ਦੇ ਸਥਾਨ ਦੀ ਉਡੀਕ ਹੈ…',
      mapName: 'ਇੰਟਰਐਕਟਿਵ ਨਕਸ਼ਾ। ਬੁਕਿੰਗ ਦਾ ਪਿੰਨ ਲਗਾਉਣ ਲਈ ਟੈਪ ਕਰੋ।',
      mapNote: 'OpenStreetMap ਨਕਸ਼ੇ ਲਈ ਤੁਹਾਡਾ IP ਪਤਾ ਅਤੇ ਮੰਗਿਆ ਗਿਆ ਇਲਾਕਾ ਆਪਣੇ ਸਰਵਰ ਤੇ ਲੈਂਦਾ ਹੈ। ਤੁਹਾਡਾ ਸਹੀ ਪਿੰਨ ਸਹਿਮਤੀ ਤੋਂ ਬਾਅਦ ਸਿਰਫ਼ ਵੈੱਬਸਾਈਟ ਅਕਾਊਂਟ ਵਿੱਚ ਸੇਵ ਹੁੰਦਾ ਹੈ।',
      mapError: 'ਨਕਸ਼ਾ ਲੋਡ ਨਹੀਂ ਹੋਇਆ। ਤੁਸੀਂ ਲਿਖਿਆ ਪਤਾ ਦੇ ਸਕਦੇ ਹੋ।',
      zoomIn: 'ਨਕਸ਼ਾ ਵੱਡਾ ਕਰੋ',
      zoomOut: 'ਨਕਸ਼ਾ ਛੋਟਾ ਕਰੋ',
      recenter: 'ਨਕਸ਼ਾ ਸੰਗਰੂਰ ਤੇ ਲਿਆਓ',
      pinLabel: 'ਚੁਣਿਆ ਹੋਇਆ ਸਥਾਨ'
    },
    hi: {
      legend: 'इस बुकिंग के लिए वैकल्पिक नक्शा पिन',
      consent: 'मैं इस वेबसाइट अनुरोध के साथ नक्शे का पिन या एक बार GPS स्थान साझा करने की सहमति देता/देती हूँ। सही पिन मेरे निजी खाते में रहेगा और WhatsApp पर नहीं जाएगा।',
      button: 'मौजूदा GPS स्थान एक बार लें',
      idle: 'नक्शे पर स्थान चुनें। घर की विज़िट के लिए साझा करना वैकल्पिक है और दुकान बुकिंग के लिए ज़रूरी है।',
      selected: 'नक्शे का पिन चुना गया। अनुरोध के साथ सेव करने के लिए ऊपर वाला बॉक्स चुनें।',
      saved: accuracy => `एक स्थान पिन तैयार · लगभग ±${Math.round(accuracy)} मीटर। लगातार ट्रैकिंग नहीं।`,
      denied: 'स्थान नहीं मिला। ब्राउज़र अनुमति जाँचें या नक्शे पर पिन चुनें।',
      unsupported: 'यह ब्राउज़र GPS नहीं दे सकता। नक्शे पर पिन चुनें।',
      poor: 'GPS स्थान पर्याप्त सटीक नहीं है। नक्शे पर पिन चुनें।',
      working: 'डिवाइस के स्थान का इंतज़ार है…',
      mapName: 'इंटरैक्टिव नक्शा। बुकिंग पिन लगाने के लिए टैप करें।',
      mapNote: 'OpenStreetMap नक्शे के लिए आपका IP पता और माँगा गया क्षेत्र अपने सर्वर पर प्राप्त करता है। आपकी सटीक पिन सहमति के बाद केवल वेबसाइट खाते में सेव होती है।',
      mapError: 'नक्शा लोड नहीं हुआ। आप लिखा हुआ पता दे सकते हैं।',
      zoomIn: 'नक्शा बड़ा करें',
      zoomOut: 'नक्शा छोटा करें',
      recenter: 'नक्शा संगरूर पर लाएँ',
      pinLabel: 'चुना हुआ स्थान'
    }
  };

  const tileTemplate = String(window.PUNJAB_CSC_MAP_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png');
  const sangrur = { latitude: 30.2458, longitude: 75.8421 };
  const tileSize = 256;
  const maxLatitude = 85.05112878;

  function project(latitude, longitude, zoom) {
    const scale = tileSize * (2 ** zoom);
    const lat = Math.max(-maxLatitude, Math.min(maxLatitude, latitude)) * Math.PI / 180;
    return {
      x: (longitude + 180) / 360 * scale,
      y: (0.5 - Math.log((1 + Math.sin(lat)) / (1 - Math.sin(lat))) / (4 * Math.PI)) * scale
    };
  }

  function unproject(x, y, zoom) {
    const scale = tileSize * (2 ** zoom);
    const longitude = x / scale * 360 - 180;
    const n = Math.PI - 2 * Math.PI * y / scale;
    return { latitude: 180 / Math.PI * Math.atan(Math.sinh(n)), longitude };
  }

  function button(label, className) {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = className;
    item.textContent = label;
    item.setAttribute('aria-label', label);
    return item;
  }

  function addLocationControl(form) {
    if (!form || form.querySelector('.doorstep-location-share')) return;
    const isShop = form.id === 'shop-booking-form';
    const words = () => copy[document.querySelector('#language')?.value] || copy.en;
    const fieldset = document.createElement('fieldset');
    fieldset.className = 'doorstep-location-share appointment-location-share';
    const legend = document.createElement('legend');
    const consentLabel = document.createElement('label');
    consentLabel.className = 'doorstep-location-consent';
    const consent = document.createElement('input');
    consent.type = 'checkbox';
    consent.name = 'locationConsent';
    consent.required = isShop;
    const consentText = document.createElement('span');
    consentLabel.append(consent, consentText);

    const mapTools = document.createElement('div');
    mapTools.className = 'booking-map-tools';
    const zoomIn = button('+', 'booking-map-control');
    const zoomOut = button('−', 'booking-map-control');
    const recenter = button('', 'booking-map-recenter');
    mapTools.append(zoomIn, zoomOut, recenter);

    const map = document.createElement('div');
    map.className = 'booking-pin-map';
    map.tabIndex = 0;
    map.setAttribute('role', 'application');
    const tileLayer = document.createElement('div');
    tileLayer.className = 'booking-map-tiles';
    const pin = document.createElement('span');
    pin.className = 'booking-map-pin';
    pin.setAttribute('role', 'img');
    pin.hidden = true;
    map.append(tileLayer, pin);
    const attribution = document.createElement('a');
    attribution.className = 'booking-map-attribution';
    attribution.href = 'https://www.openstreetmap.org/copyright';
    attribution.target = '_blank';
    attribution.rel = 'noopener noreferrer';
    attribution.textContent = '© OpenStreetMap contributors';
    map.append(attribution);

    const mapNote = document.createElement('small');
    mapNote.className = 'booking-map-privacy';
    const status = document.createElement('small');
    status.className = 'doorstep-location-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    const gpsButton = button('', 'owner-tool-button doorstep-location-button');
    const latitude = document.createElement('input');
    latitude.type = 'hidden';
    latitude.name = 'locationLatitude';
    const longitude = document.createElement('input');
    longitude.type = 'hidden';
    longitude.name = 'locationLongitude';
    const accuracy = document.createElement('input');
    accuracy.type = 'hidden';
    accuracy.name = 'locationAccuracy';

    let zoom = 13;
    let center = project(sangrur.latitude, sangrur.longitude, zoom);
    let chosen = null;
    let source = '';
    let drag = null;

    const renderCopy = () => {
      const text = words();
      legend.textContent = text.legend;
      consentText.textContent = text.consent;
      gpsButton.textContent = text.button;
      map.setAttribute('aria-label', text.mapName);
      mapNote.textContent = text.mapNote;
      zoomIn.setAttribute('aria-label', text.zoomIn);
      zoomOut.setAttribute('aria-label', text.zoomOut);
      recenter.textContent = text.recenter;
      recenter.setAttribute('aria-label', text.recenter);
      pin.setAttribute('aria-label', text.pinLabel);
      if (!chosen) status.textContent = text.idle;
      else if (consent.checked && source === 'gps') status.textContent = text.saved(Number(accuracy.value));
      else status.textContent = text.selected;
    };

    const paintPin = (width, height, left, top) => {
      if (!chosen) {
        pin.hidden = true;
        return;
      }
      const world = project(chosen.latitude, chosen.longitude, zoom);
      pin.style.left = `${world.x - left}px`;
      pin.style.top = `${world.y - top}px`;
      pin.hidden = false;
    };

    const renderMap = () => {
      const rect = map.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;
      if (!width || !height) return;
      const left = center.x - width / 2;
      const top = center.y - height / 2;
      const firstX = Math.floor(left / tileSize);
      const lastX = Math.floor((left + width) / tileSize);
      const firstY = Math.floor(top / tileSize);
      const lastY = Math.floor((top + height) / tileSize);
      tileLayer.replaceChildren();
      tileLayer.style.transform = '';
      const tileCount = 2 ** zoom;
      for (let tileY = firstY; tileY <= lastY; tileY += 1) {
        if (tileY < 0 || tileY >= tileCount) continue;
        for (let tileX = firstX; tileX <= lastX; tileX += 1) {
          const image = document.createElement('img');
          image.alt = '';
          image.draggable = false;
          image.setAttribute('aria-hidden', 'true');
          image.className = 'booking-map-tile';
          image.style.left = `${tileX * tileSize - left}px`;
          image.style.top = `${tileY * tileSize - top}px`;
          const wrappedX = ((tileX % tileCount) + tileCount) % tileCount;
          image.src = tileTemplate.replace('{z}', String(zoom)).replace('{x}', String(wrappedX)).replace('{y}', String(tileY));
          image.addEventListener('error', () => { mapNote.textContent = words().mapError; }, { once: true });
          tileLayer.append(image);
        }
      }
      paintPin(width, height, left, top);
    };

    const setPoint = (point, kind, pointAccuracy) => {
      chosen = { latitude: Number(point.latitude), longitude: Number(point.longitude) };
      source = kind;
      latitude.value = String(chosen.latitude);
      longitude.value = String(chosen.longitude);
      accuracy.value = String(pointAccuracy);
      center = project(chosen.latitude, chosen.longitude, zoom);
      renderMap();
      status.textContent = consent.checked && kind === 'gps' ? words().saved(pointAccuracy) : words().selected;
    };

    const clearPoint = () => {
      chosen = null;
      source = '';
      latitude.value = '';
      longitude.value = '';
      accuracy.value = '';
      renderMap();
      status.textContent = words().idle;
    };

    const selectMapPoint = event => {
      const rect = map.getBoundingClientRect();
      const point = unproject(center.x + event.clientX - rect.left - rect.width / 2, center.y + event.clientY - rect.top - rect.height / 2, zoom);
      setPoint(point, 'map', 250);
    };

    map.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      drag = { x: event.clientX, y: event.clientY, dx: 0, dy: 0 };
      map.setPointerCapture(event.pointerId);
    });
    map.addEventListener('pointermove', event => {
      if (!drag) return;
      drag.dx = event.clientX - drag.x;
      drag.dy = event.clientY - drag.y;
      if (Math.abs(drag.dx) + Math.abs(drag.dy) > 4) tileLayer.style.transform = `translate(${drag.dx}px, ${drag.dy}px)`;
    });
    const endPan = event => {
      if (!drag) return;
      const moved = Math.abs(drag.dx) + Math.abs(drag.dy) > 6;
      if (moved) {
        center.x -= drag.dx;
        center.y -= drag.dy;
        drag = null;
        renderMap();
      } else {
        drag = null;
        selectMapPoint(event);
      }
    };
    map.addEventListener('pointerup', endPan);
    map.addEventListener('pointercancel', () => { drag = null; renderMap(); });
    map.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        setPoint(unproject(center.x, center.y, zoom), 'map', 250);
      }
    });
    zoomIn.addEventListener('click', () => {
      if (zoom >= 17) return;
      const location = unproject(center.x, center.y, zoom);
      zoom += 1;
      center = project(location.latitude, location.longitude, zoom);
      renderMap();
    });
    zoomOut.addEventListener('click', () => {
      if (zoom <= 8) return;
      const location = unproject(center.x, center.y, zoom);
      zoom -= 1;
      center = project(location.latitude, location.longitude, zoom);
      renderMap();
    });
    recenter.addEventListener('click', () => {
      center = project(sangrur.latitude, sangrur.longitude, zoom);
      renderMap();
    });
    consent.addEventListener('change', () => {
      if (!consent.checked) clearPoint();
      else if (chosen) status.textContent = source === 'gps' ? words().saved(Number(accuracy.value)) : words().selected;
      else status.textContent = words().idle;
    });
    gpsButton.addEventListener('click', () => {
      const text = words();
      if (!consent.checked) {
        status.textContent = text.idle;
        consent.focus();
        return;
      }
      if (!navigator.geolocation) {
        status.textContent = text.unsupported;
        return;
      }
      gpsButton.disabled = true;
      status.textContent = text.working;
      navigator.geolocation.getCurrentPosition(position => {
        gpsButton.disabled = false;
        const pointAccuracy = Number(position.coords.accuracy);
        if (!Number.isFinite(pointAccuracy) || pointAccuracy <= 0 || pointAccuracy > 20000) {
          status.textContent = words().poor;
          return;
        }
        setPoint({ latitude: position.coords.latitude, longitude: position.coords.longitude }, 'gps', pointAccuracy);
      }, () => {
        gpsButton.disabled = false;
        status.textContent = words().denied;
      }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
    });

    fieldset.append(legend, consentLabel, mapTools, map, mapNote, gpsButton, status, latitude, longitude, accuracy);
    const anchor = form.querySelector('.booking-map-anchor') || form.querySelector('.form-consent') || form.querySelector('button[type="submit"]');
    if (anchor) form.insertBefore(fieldset, anchor);
    else form.append(fieldset);
    renderCopy();
    renderMap();
    if ('ResizeObserver' in window) new ResizeObserver(renderMap).observe(map);
    else window.addEventListener('resize', renderMap, { passive: true });
    document.querySelector('#language')?.addEventListener('change', renderCopy);
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('#booking-form, #shop-booking-form').forEach(addLocationControl);
  }, { once: true });
})();
