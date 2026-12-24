(() => {
  const copy = {
    en: {
      legend: 'Optional map pin for this appointment',
      consent: 'I agree to share the map pin or one-time GPS point with this website request. A one-time lookup sends the coordinates to Photon (Komoot/OpenStreetMap) to show nearby place names. The exact point is stored in my private account and is not sent to WhatsApp.',
      button: 'Use my current GPS once',
      idle: 'Choose a point on the map. Sharing it is optional for a home visit and required for a shop appointment.',
      selected: 'Map pin selected. Check the box above to save it with your request.',
      saved: accuracy => `One location point ready · approximate accuracy ±${Math.round(accuracy)} m. No background tracking.`,
      denied: 'Location was not received. Check browser permission or choose a point on the map.',
      unsupported: 'This browser cannot provide GPS. Choose a point on the map instead.',
      poor: 'The GPS reading is not accurate enough. Choose a point on the map instead.',
      working: 'Waiting for your device location…',
      mapName: 'Interactive map. Click or tap to place your appointment pin.',
      mapNote: 'Map tiles are loaded from OpenStreetMap, which receives your IP address and the viewed map area. After you consent and choose a pin, Photon (Komoot/OpenStreetMap) receives that point once to show nearby village, town, block and district names. Place data can be incomplete, so check your typed address. Opening the Google Maps link sends the point to Google. Your request pin is saved to your website account.',
      mapError: 'Map tiles could not load. You can still provide your written address.',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      recenter: 'Center map on Sangrur',
      pinLabel: 'Selected location pin',
      addressLoading: 'Looking up nearby place names…',
      addressMissing: 'Place labels are unavailable for this point. Please check your typed address.',
      addressLabel: details => `Nearby place: ${details}`,
      googleMaps: 'Check point in Google Maps',
      placeLabel: 'Village / town',
      subdistrictLabel: 'Block / subdistrict',
      districtLabel: 'District',
      stateLabel: 'State'
    },
    pa: {
      legend: 'ਇਸ ਬੁਕਿੰਗ ਲਈ ਵਿਕਲਪਿਕ ਨਕਸ਼ਾ ਪਿੰਨ',
      consent: 'ਮੈਂ ਇਸ ਵੈੱਬਸਾਈਟ ਬੇਨਤੀ ਨਾਲ ਨਕਸ਼ੇ ਦਾ ਪਿੰਨ ਜਾਂ ਇੱਕ ਵਾਰ GPS ਸਥਾਨ ਸਾਂਝਾ ਕਰਨ ਲਈ ਸਹਿਮਤ ਹਾਂ। ਪਿੰਡ/ਸ਼ਹਿਰ ਦੇ ਨਾਂ ਦਿਖਾਉਣ ਲਈ Photon (Komoot/OpenStreetMap) ਨੂੰ ਇੱਕ ਵਾਰ ਸਥਾਨ ਭੇਜਿਆ ਜਾਵੇਗਾ। ਸਹੀ ਪਿੰਨ ਮੇਰੇ ਨਿੱਜੀ ਅਕਾਊਂਟ ਵਿੱਚ ਰਹੇਗਾ ਅਤੇ WhatsApp ਤੇ ਨਹੀਂ ਜਾਵੇਗਾ।',
      button: 'ਮੌਜੂਦਾ GPS ਸਥਾਨ ਇੱਕ ਵਾਰ ਲਵੋ',
      idle: 'ਨਕਸ਼ੇ ਤੇ ਸਥਾਨ ਚੁਣੋ। ਘਰ-ਮੁਲਾਕਾਤ ਲਈ ਸਾਂਝਾ ਕਰਨਾ ਵਿਕਲਪਿਕ ਹੈ ਅਤੇ ਦੁਕਾਨ ਬੁਕਿੰਗ ਲਈ ਲਾਜ਼ਮੀ ਹੈ।',
      selected: 'ਨਕਸ਼ੇ ਦਾ ਪਿੰਨ ਚੁਣਿਆ ਗਿਆ। ਬੇਨਤੀ ਨਾਲ ਸੇਵ ਕਰਨ ਲਈ ਉੱਪਰ ਵਾਲਾ ਬਾਕਸ ਚੁਣੋ।',
      saved: accuracy => `ਇੱਕ ਸਥਾਨ ਪਿੰਨ ਤਿਆਰ · ਲਗਭਗ ±${Math.round(accuracy)} ਮੀਟਰ। ਪਿੱਛੇ ਲਗਾਤਾਰ ਟ੍ਰੈਕਿੰਗ ਨਹੀਂ।`,
      denied: 'ਸਥਾਨ ਨਹੀਂ ਮਿਲਿਆ। ਬ੍ਰਾਊਜ਼ਰ ਇਜਾਜ਼ਤ ਵੇਖੋ ਜਾਂ ਨਕਸ਼ੇ ਤੇ ਪਿੰਨ ਚੁਣੋ।',
      unsupported: 'ਇਸ ਬ੍ਰਾਊਜ਼ਰ ਤੋਂ GPS ਨਹੀਂ ਮਿਲਦਾ। ਨਕਸ਼ੇ ਤੇ ਪਿੰਨ ਚੁਣੋ।',
      poor: 'GPS ਸਥਾਨ ਕਾਫ਼ੀ ਸਹੀ ਨਹੀਂ। ਨਕਸ਼ੇ ਤੇ ਪਿੰਨ ਚੁਣੋ।',
      working: 'ਡਿਵਾਈਸ ਦੇ ਸਥਾਨ ਦੀ ਉਡੀਕ ਹੈ…',
      mapName: 'ਇੰਟਰਐਕਟਿਵ ਨਕਸ਼ਾ। ਬੁਕਿੰਗ ਦਾ ਪਿੰਨ ਲਗਾਉਣ ਲਈ ਟੈਪ ਕਰੋ।',
      mapNote: 'ਨਕਸ਼ੇ ਦੀਆਂ ਤਸਵੀਰਾਂ OpenStreetMap ਤੋਂ ਆਉਂਦੀਆਂ ਹਨ; ਉਹ ਤੁਹਾਡਾ IP ਅਤੇ ਨਕਸ਼ੇ ਦਾ ਦਿਖਾਇਆ ਇਲਾਕਾ ਲੈਂਦਾ ਹੈ। ਸਹਿਮਤੀ ਤੋਂ ਬਾਅਦ ਪਿੰਨ ਇੱਕ ਵਾਰ Photon (Komoot/OpenStreetMap) ਨੂੰ ਨੇੜਲੇ ਪਿੰਡ, ਸ਼ਹਿਰ, ਬਲਾਕ ਅਤੇ ਜ਼ਿਲ੍ਹੇ ਦੇ ਨਾਂ ਦਿਖਾਉਣ ਲਈ ਭੇਜਿਆ ਜਾਂਦਾ ਹੈ। ਨਕਸ਼ੇ ਦੀ ਜਾਣਕਾਰੀ ਅਧੂਰੀ ਹੋ ਸਕਦੀ ਹੈ, ਇਸ ਲਈ ਲਿਖਿਆ ਪਤਾ ਚੈੱਕ ਕਰੋ। Google Maps ਲਿੰਕ ਖੋਲ੍ਹਣ ਤੇ ਪਿੰਨ Google ਨੂੰ ਭੇਜਿਆ ਜਾਂਦਾ ਹੈ। ਬੇਨਤੀ ਦਾ ਪਿੰਨ ਵੈੱਬਸਾਈਟ ਅਕਾਊਂਟ ਵਿੱਚ ਸੇਵ ਹੁੰਦਾ ਹੈ।',
      mapError: 'ਨਕਸ਼ਾ ਲੋਡ ਨਹੀਂ ਹੋਇਆ। ਤੁਸੀਂ ਲਿਖਿਆ ਪਤਾ ਦੇ ਸਕਦੇ ਹੋ।',
      zoomIn: 'ਨਕਸ਼ਾ ਵੱਡਾ ਕਰੋ',
      zoomOut: 'ਨਕਸ਼ਾ ਛੋਟਾ ਕਰੋ',
      recenter: 'ਨਕਸ਼ਾ ਸੰਗਰੂਰ ਤੇ ਲਿਆਓ',
      pinLabel: 'ਚੁਣਿਆ ਹੋਇਆ ਸਥਾਨ',
      addressLoading: 'ਨੇੜਲੇ ਸਥਾਨਾਂ ਦੇ ਨਾਂ ਲੱਭੇ ਜਾ ਰਹੇ ਹਨ…',
      addressMissing: 'ਇਸ ਪਿੰਨ ਲਈ ਸਥਾਨ ਦੇ ਨਾਂ ਨਹੀਂ ਮਿਲੇ। ਲਿਖਿਆ ਪਤਾ ਚੈੱਕ ਕਰੋ।',
      addressLabel: details => `ਨੇੜਲਾ ਸਥਾਨ: ${details}`,
      googleMaps: 'Google Maps ਵਿੱਚ ਸਥਾਨ ਚੈੱਕ ਕਰੋ',
      placeLabel: 'ਪਿੰਡ / ਸ਼ਹਿਰ',
      subdistrictLabel: 'ਬਲਾਕ / ਉਪ-ਜ਼ਿਲ੍ਹਾ',
      districtLabel: 'ਜ਼ਿਲ੍ਹਾ',
      stateLabel: 'ਰਾਜ'
    },
    hi: {
      legend: 'इस बुकिंग के लिए वैकल्पिक नक्शा पिन',
      consent: 'मैं इस वेबसाइट अनुरोध के साथ नक्शे का पिन या एक बार GPS स्थान साझा करने की सहमति देता/देती हूँ। गाँव/शहर के नाम दिखाने के लिए Photon (Komoot/OpenStreetMap) को स्थान एक बार भेजा जाएगा। सही पिन मेरे निजी खाते में रहेगा और WhatsApp पर नहीं जाएगा।',
      button: 'मौजूदा GPS स्थान एक बार लें',
      idle: 'नक्शे पर स्थान चुनें। घर की विज़िट के लिए साझा करना वैकल्पिक है और दुकान बुकिंग के लिए ज़रूरी है।',
      selected: 'नक्शे का पिन चुना गया। अनुरोध के साथ सेव करने के लिए ऊपर वाला बॉक्स चुनें।',
      saved: accuracy => `एक स्थान पिन तैयार · लगभग ±${Math.round(accuracy)} मीटर। लगातार ट्रैकिंग नहीं।`,
      denied: 'स्थान नहीं मिला। ब्राउज़र अनुमति जाँचें या नक्शे पर पिन चुनें।',
      unsupported: 'यह ब्राउज़र GPS नहीं दे सकता। नक्शे पर पिन चुनें।',
      poor: 'GPS स्थान पर्याप्त सटीक नहीं है। नक्शे पर पिन चुनें।',
      working: 'डिवाइस के स्थान का इंतज़ार है…',
      mapName: 'इंटरैक्टिव नक्शा। बुकिंग पिन लगाने के लिए टैप करें।',
      mapNote: 'नक्शे की तस्वीरें OpenStreetMap से आती हैं; उसे आपका IP और दिखाया गया नक्शा क्षेत्र मिलता है। सहमति के बाद पिन एक बार Photon (Komoot/OpenStreetMap) को पास के गाँव, शहर, ब्लॉक और ज़िले के नाम दिखाने के लिए भेजा जाता है। जगह की जानकारी अधूरी हो सकती है, इसलिए लिखा हुआ पता जाँचें। Google Maps लिंक खोलने पर पिन Google को भेजा जाता है। अनुरोध का पिन वेबसाइट खाते में सेव होता है।',
      mapError: 'नक्शा लोड नहीं हुआ। आप लिखा हुआ पता दे सकते हैं।',
      zoomIn: 'नक्शा बड़ा करें',
      zoomOut: 'नक्शा छोटा करें',
      recenter: 'नक्शा संगरूर पर लाएँ',
      pinLabel: 'चुना हुआ स्थान',
      addressLoading: 'पास के स्थानों के नाम खोजे जा रहे हैं…',
      addressMissing: 'इस पिन के लिए स्थान के नाम उपलब्ध नहीं हैं। लिखा हुआ पता जाँचें।',
      addressLabel: details => `पास का स्थान: ${details}`,
      googleMaps: 'Google Maps में स्थान जाँचें',
      placeLabel: 'गाँव / शहर',
      subdistrictLabel: 'ब्लॉक / उप-जिला',
      districtLabel: 'ज़िला',
      stateLabel: 'राज्य'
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
    const mapAddress = document.createElement('output');
    mapAddress.className = 'booking-map-address';
    mapAddress.setAttribute('aria-live', 'polite');
    mapAddress.hidden = true;
    const googleMapsLink = document.createElement('a');
    googleMapsLink.className = 'booking-map-google-link';
    googleMapsLink.href = 'https://www.google.com/maps';
    googleMapsLink.target = '_blank';
    googleMapsLink.rel = 'noopener noreferrer';
    googleMapsLink.hidden = true;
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

    let zoom = 14;
    let center = project(sangrur.latitude, sangrur.longitude, zoom);
    let chosen = null;
    let source = '';
    let drag = null;
    let pinch = null;
    let suppressTap = false;
    let wheelRemainder = 0;
    let renderFrame = 0;
    let mapReady = false;
    let lookupTimer = 0;
    let lastLookupAt = 0;
    let lookupController = null;
    const pointers = new Map();
    const lookupCache = new Map();
    const tileCache = new Map();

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
      googleMapsLink.textContent = text.googleMaps;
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
      if (renderFrame) {
        cancelAnimationFrame(renderFrame);
        renderFrame = 0;
      }
      if (!mapReady) return;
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
      tileLayer.style.transform = '';
      const tileCount = 2 ** zoom;
      const visibleTiles = new Set();
      for (let tileY = firstY; tileY <= lastY; tileY += 1) {
        if (tileY < 0 || tileY >= tileCount) continue;
        for (let tileX = firstX; tileX <= lastX; tileX += 1) {
          const wrappedX = ((tileX % tileCount) + tileCount) % tileCount;
          const key = `${zoom}/${wrappedX}/${tileY}`;
          visibleTiles.add(key);
          let image = tileCache.get(key);
          if (!image) {
            image = document.createElement('img');
            image.alt = '';
            image.draggable = false;
            image.setAttribute('aria-hidden', 'true');
            image.className = 'booking-map-tile';
            image.dataset.tileKey = key;
            image.src = tileTemplate.replace('{z}', String(zoom)).replace('{x}', String(wrappedX)).replace('{y}', String(tileY));
            image.addEventListener('error', () => { mapNote.textContent = words().mapError; }, { once: true });
            tileCache.set(key, image);
          }
          image.style.left = `${tileX * tileSize - left}px`;
          image.style.top = `${tileY * tileSize - top}px`;
          if (image.parentElement !== tileLayer) tileLayer.append(image);
        }
      }
      for (const image of [...tileLayer.children]) {
        if (!visibleTiles.has(image.dataset.tileKey)) image.remove();
      }
      while (tileCache.size > 64) {
        const staleKey = [...tileCache.keys()].find(key => !visibleTiles.has(key));
        if (!staleKey) break;
        tileCache.delete(staleKey);
      }
      paintPin(width, height, left, top);
    };

    const scheduleMapRender = () => {
      if (renderFrame) return;
      renderFrame = requestAnimationFrame(() => {
        renderFrame = 0;
        renderMap();
      });
    };

    const reverseLookup = point => {
      clearTimeout(lookupTimer);
      lookupController?.abort();
      lookupController = null;
      const key = `${point.latitude.toFixed(5)},${point.longitude.toFixed(5)}`;
      mapAddress.textContent = words().addressLoading;
      mapAddress.hidden = false;
      if (lookupCache.has(key)) {
        mapAddress.textContent = words().addressLabel(lookupCache.get(key));
        return;
      }
      const wait = Math.max(650, 1100 - (Date.now() - lastLookupAt));
      lookupTimer = window.setTimeout(async () => {
        const controller = new AbortController();
        lookupController = controller;
        lastLookupAt = Date.now();
        const params = new URLSearchParams({ lat: String(point.latitude), lon: String(point.longitude), lang: document.querySelector('#language')?.value || 'en' });
        try {
          const response = await fetch(`https://photon.komoot.io/reverse?${params}`, { signal: controller.signal, headers: { Accept: 'application/geo+json' } });
          if (!response.ok) throw new Error('Place lookup unavailable');
          const result = await response.json();
          if (chosen?.latitude !== point.latitude || chosen?.longitude !== point.longitude) return;
          const place = result.features?.[0]?.properties;
          const unique = values => [...new Set(values.map(value => String(value || '').trim()).filter(Boolean))];
          const locality = place?.village || place?.hamlet || place?.town || place?.city || place?.suburb || place?.name || '';
          const subdistrict = place?.subdistrict || place?.city_district || place?.municipality || '';
          const district = place?.district || place?.county || place?.state_district || '';
          const parts = unique([
            locality && `${words().placeLabel}: ${locality}`,
            subdistrict && `${words().subdistrictLabel}: ${subdistrict}`,
            district && `${words().districtLabel}: ${district}`,
            place?.state && `${words().stateLabel}: ${place.state}`,
            place?.country
          ]);
          if (!parts.length) {
            mapAddress.textContent = words().addressMissing;
            return;
          }
          const details = parts.join(' · ');
          lookupCache.set(key, details);
          if (lookupCache.size > 30) lookupCache.delete(lookupCache.keys().next().value);
          mapAddress.textContent = words().addressLabel(details);
        } catch (error) {
          if (error.name !== 'AbortError' && chosen?.latitude === point.latitude && chosen?.longitude === point.longitude) mapAddress.textContent = words().addressMissing;
        }
      }, wait);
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
      const params = new URLSearchParams({ api: '1', query: `${chosen.latitude},${chosen.longitude}`, utm_source: 'Punjab_CSC', utm_campaign: 'location_sharing' });
      googleMapsLink.href = `https://www.google.com/maps/search/?${params}`;
      googleMapsLink.hidden = false;
      if (consent.checked) reverseLookup(chosen);
    };

    const clearPoint = () => {
      chosen = null;
      source = '';
      latitude.value = '';
      longitude.value = '';
      accuracy.value = '';
      clearTimeout(lookupTimer);
      lookupController?.abort();
      mapAddress.textContent = '';
      mapAddress.hidden = true;
      googleMapsLink.hidden = true;
      renderMap();
      status.textContent = words().idle;
    };

    const selectMapPoint = event => {
      const rect = map.getBoundingClientRect();
      const point = unproject(center.x + event.clientX - rect.left - rect.width / 2, center.y + event.clientY - rect.top - rect.height / 2, zoom);
      setPoint(point, 'map', 250);
    };

    const clampZoom = value => Math.max(8, Math.min(17, value));
    const zoomAt = (nextZoom, clientX, clientY) => {
      const rect = map.getBoundingClientRect();
      const screenX = clientX == null ? rect.width / 2 : clientX - rect.left;
      const screenY = clientY == null ? rect.height / 2 : clientY - rect.top;
      const point = unproject(center.x + screenX - rect.width / 2, center.y + screenY - rect.height / 2, zoom);
      zoom = clampZoom(nextZoom);
      const world = project(point.latitude, point.longitude, zoom);
      center = { x: world.x - screenX + rect.width / 2, y: world.y - screenY + rect.height / 2 };
      renderMap();
    };
    const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const midpoint = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    map.addEventListener('pointerdown', event => {
      if (event.target.closest('.booking-map-attribution')) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      event.preventDefault();
      if (pointers.size === 0) suppressTap = false;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      map.setPointerCapture(event.pointerId);
      if (pointers.size === 1) drag = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, dy: 0 };
      else if (pointers.size === 2) {
        suppressTap = true;
        const [a, b] = [...pointers.values()];
        const middle = midpoint(a, b);
        const rect = map.getBoundingClientRect();
        pinch = {
          distance: Math.max(1, distance(a, b)),
          zoom,
          anchor: unproject(center.x + middle.x - rect.left - rect.width / 2, center.y + middle.y - rect.top - rect.height / 2, zoom)
        };
        drag = null;
      }
    });
    map.addEventListener('pointermove', event => {
      if (!pointers.has(event.pointerId)) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 1 && drag?.id === event.pointerId) {
        drag.dx = event.clientX - drag.x;
        drag.dy = event.clientY - drag.y;
        if (Math.abs(drag.dx) + Math.abs(drag.dy) > 4) {
          suppressTap = true;
          tileLayer.style.transform = `translate(${drag.dx}px, ${drag.dy}px)`;
        }
      } else if (pointers.size === 2 && pinch) {
        const [a, b] = [...pointers.values()];
        const middle = midpoint(a, b);
        const ratio = distance(a, b) / pinch.distance;
        zoom = clampZoom(pinch.zoom + Math.round(Math.log2(Math.max(0.25, ratio)) * 2));
        const rect = map.getBoundingClientRect();
        const world = project(pinch.anchor.latitude, pinch.anchor.longitude, zoom);
        center = { x: world.x - middle.x + rect.left + rect.width / 2, y: world.y - middle.y + rect.top + rect.height / 2 };
        scheduleMapRender();
      }
    });
    map.addEventListener('pointerup', event => {
      if (event.target.closest('.booking-map-attribution')) return;
      const wasPinch = Boolean(pinch);
      const moved = drag?.id === event.pointerId && Math.abs(drag.dx) + Math.abs(drag.dy) > 6;
      if (moved) {
        center.x -= drag.dx;
        center.y -= drag.dy;
      }
      pointers.delete(event.pointerId);
      if (pointers.size === 1) {
        const [id, point] = [...pointers.entries()][0];
        drag = { id, x: point.x, y: point.y, dx: 0, dy: 0 };
        pinch = null;
      } else {
        drag = null;
        pinch = null;
      }
      renderMap();
      if (!wasPinch && !moved && !suppressTap && pointers.size === 0) selectMapPoint(event);
      if (pointers.size === 0) suppressTap = false;
    });
    map.addEventListener('pointercancel', event => {
      pointers.delete(event.pointerId);
      drag = null;
      pinch = null;
      renderMap();
    });
    map.addEventListener('wheel', event => {
      event.preventDefault();
      event.stopPropagation();
      wheelRemainder += event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? map.clientHeight : 1);
      if (Math.abs(wheelRemainder) < 36) return;
      zoomAt(zoom + (wheelRemainder < 0 ? 1 : -1), event.clientX, event.clientY);
      wheelRemainder = 0;
    }, { passive: false, capture: true });
    map.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        setPoint(unproject(center.x, center.y, zoom), 'map', 250);
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        zoomAt(zoom + 1);
      } else if (event.key === '-' || event.key === '_') {
        event.preventDefault();
        zoomAt(zoom - 1);
      }
    });
    zoomIn.addEventListener('click', () => zoomAt(zoom + 1));
    zoomOut.addEventListener('click', () => zoomAt(zoom - 1));
    recenter.addEventListener('click', () => {
      center = project(sangrur.latitude, sangrur.longitude, zoom);
      renderMap();
    });
    consent.addEventListener('change', () => {
      if (!consent.checked) clearPoint();
      else if (chosen) status.textContent = source === 'gps' ? words().saved(Number(accuracy.value)) : words().selected;
      else status.textContent = words().idle;
      if (consent.checked && chosen) reverseLookup(chosen);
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

    fieldset.append(legend, consentLabel, mapTools, map, mapAddress, googleMapsLink, mapNote, gpsButton, status, latitude, longitude, accuracy);
    const anchor = form.querySelector('.booking-map-anchor') || form.querySelector('.form-consent') || form.querySelector('button[type="submit"]');
    if (anchor) form.insertBefore(fieldset, anchor);
    else form.append(fieldset);
    renderCopy();
    if ('IntersectionObserver' in window) {
      const mapObserver = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        mapReady = true;
        mapObserver.disconnect();
        renderMap();
      }, { rootMargin: '240px' });
      mapObserver.observe(map);
    } else {
      mapReady = true;
      renderMap();
    }
    if ('ResizeObserver' in window) new ResizeObserver(renderMap).observe(map);
    else window.addEventListener('resize', renderMap, { passive: true });
    document.querySelector('#language')?.addEventListener('change', renderCopy);
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('#booking-form, #shop-booking-form').forEach(addLocationControl);
  }, { once: true });
})();
