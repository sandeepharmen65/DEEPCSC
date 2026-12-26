(() => {
  'use strict';
  const normalize = value => String(value || '').normalize('NFKC').trim().toLocaleLowerCase('en-IN').replace(/[.\s-]+/g, ' ');
  const escapePhone = value => String(value || '').replace(/[^+\d]/g, '').slice(0, 16);
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  async function init() {
    const search = document.querySelector('#branch-search');
    const districtSelect = document.querySelector('#branch-district');
    const blockSelect = document.querySelector('#branch-block');
    const areaResults = document.querySelector('#branch-area-results');
    const physicalResults = document.querySelector('#verified-branch-list');
    const locationStatus = document.querySelector('#branch-location-status');
    let serviceDirectory;
    try {
      const response = await fetch('/punjab-service-areas.json?v=20261225a', { cache: 'default' });
      if (!response.ok) throw new Error('Punjab area list could not load. Please refresh this page.');
      serviceDirectory = await response.json();
    } catch (error) {
      areaResults.textContent = error.message;
      physicalResults.textContent = 'Verified branch details are not available right now.';
      return;
    }

    const districts = Array.isArray(serviceDirectory.districts) ? serviceDirectory.districts : [];
    for (const district of districts) districtSelect.add(new Option(district.name, district.name));
    let verifiedBranches = [];
    try {
      const appearance = await window.DeepCSCBackend?.getPublicAppearance?.();
      verifiedBranches = Array.isArray(appearance?.branches) ? appearance.branches : [];
    } catch { verifiedBranches = []; }

    function setBlocks() {
      const district = districts.find(item => item.name === districtSelect.value);
      blockSelect.replaceChildren(new Option(district ? 'All blocks in ' + district.name : 'Choose a district first', ''));
      blockSelect.disabled = !district;
      for (const block of district?.blocks || []) blockSelect.add(new Option(block, block));
    }

    function renderAreas() {
      areaResults.replaceChildren();
      const query = normalize(search.value);
      const selectedDistrict = districtSelect.value;
      const selectedBlock = blockSelect.value;
      const matches = [];
      for (const district of districts) {
        if (selectedDistrict && district.name !== selectedDistrict) continue;
        const blocks = district.blocks.filter(block => {
          if (selectedBlock && block !== selectedBlock) return false;
          if (!query) return true;
          return normalize(district.name).includes(query) || normalize(block).includes(query);
        });
        if (blocks.length) matches.push({ district, blocks });
      }
      if (!matches.length) {
        areaResults.append(el('p', 'branch-empty', 'No matching district or block. Check the spelling or clear the filters.'));
        return;
      }
      for (const { district, blocks } of matches) {
        const card = el('article', 'branch-area-card');
        const heading = el('div', 'branch-area-card-head');
        heading.append(el('h3', '', district.name), el('span', 'branch-count', blocks.length + (blocks.length === 1 ? ' block' : ' blocks')));
        card.append(heading, el('p', 'branch-area-label', 'ONLINE SERVICE COVERAGE · IN-PERSON VISITS CONFIRMED SEPARATELY'));
        const list = el('div', 'branch-block-list');
        for (const block of blocks) {
          const button = el('button', 'branch-block-chip', block);
          button.type = 'button';
          button.title = 'Select ' + block + ', ' + district.name;
          button.addEventListener('click', () => {
            districtSelect.value = district.name;
            setBlocks();
            blockSelect.value = block;
            search.value = '';
            renderAreas();
          });
          list.append(button);
        }
        card.append(list);
        areaResults.append(card);
      }
    }

    function renderPhysicalBranches() {
      physicalResults.replaceChildren();
      const shown = verifiedBranches.filter(branch => branch && branch.isActive === true && branch.showPublic === true && !branch.isMain);
      if (!shown.length) {
        physicalResults.append(el('p', 'branch-empty', 'No physical branch addresses have been published yet. Punjab-wide online service areas are listed above; in-person visits are confirmed separately.'));
        return;
      }
      for (const branch of shown) {
        const card = el('article', 'verified-branch-card');
        card.append(el('h3', '', branch.name || branch.block || branch.district || 'Punjab CSC branch'));
        card.append(el('p', 'verified-branch-area', [branch.block, branch.district, 'Punjab'].filter(Boolean).join(' · ')));
        if (branch.address) card.append(el('p', 'verified-branch-address', branch.address));
        if (branch.managerName) card.append(el('p', 'verified-branch-manager', 'Branch manager: ' + branch.managerName));
        if (branch.phone) {
          const phone = escapePhone(branch.phone);
          if (phone) {
            const link = el('a', 'verified-branch-contact', 'Call ' + branch.phone);
            link.href = 'tel:' + phone;
            card.append(link);
          }
        }
        if (Number.isFinite(Number(branch.latitude)) && Number.isFinite(Number(branch.longitude))) {
          const lat = Number(branch.latitude), lon = Number(branch.longitude);
          if (lat >= 27 && lat <= 33 && lon >= 73 && lon <= 78) {
            const map = el('a', 'verified-branch-map', 'Open map ↗');
            map.href = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=15/${lat}/${lon}`;
            map.target = '_blank';
            map.rel = 'noopener noreferrer';
            card.append(map);
          }
        }
        physicalResults.append(card);
      }
    }

    search.addEventListener('input', renderAreas);
    districtSelect.addEventListener('change', () => { setBlocks(); renderAreas(); });
    blockSelect.addEventListener('change', renderAreas);
    document.querySelector('#branch-use-location').addEventListener('click', () => {
      locationStatus.textContent = '';
      if (!navigator.geolocation) { locationStatus.textContent = 'This browser cannot read location. Choose your district and block from the list.'; return; }
      locationStatus.textContent = 'Waiting for your one-time location permission…';
      navigator.geolocation.getCurrentPosition(async position => {
        try {
          const params = new URLSearchParams({ lat: String(position.coords.latitude), lon: String(position.coords.longitude), limit: '1' });
          const response = await fetch('https://photon.komoot.io/reverse?' + params.toString());
          if (!response.ok) throw new Error();
          const result = await response.json();
          const properties = result.features?.[0]?.properties || {};
          const labels = [properties.state_district, properties.district, properties.county, properties.city, properties.state].filter(Boolean).map(normalize);
          const district = districts.find(item => labels.some(label => label === normalize(item.name) || label.includes(normalize(item.name)) || normalize(item.name).includes(label)));
          if (!district) { locationStatus.textContent = 'Could not match the map result to a Punjab district. Select the district and block manually. Your GPS point was not saved.'; return; }
          districtSelect.value = district.name;
          setBlocks();
          blockSelect.value = '';
          search.value = '';
          locationStatus.textContent = 'Map suggests ' + district.name + '. Choose the block that covers your address; this one-time GPS point was not saved to the website.';
          renderAreas();
        } catch {
          locationStatus.textContent = 'The map lookup could not identify your district. Select your district and block manually; your GPS point was not saved.';
        }
      }, error => {
        locationStatus.textContent = error.code === error.PERMISSION_DENIED ? 'Location permission was not granted. Choose your district and block manually.' : 'Location could not be read. Choose your district and block manually.';
      }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 0 });
    });
    renderAreas();
    renderPhysicalBranches();
  }

  document.addEventListener('DOMContentLoaded', init, { once: true });
})();
