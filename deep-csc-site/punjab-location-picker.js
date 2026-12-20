(() => {
  let directoryPromise;

  function normalize(value) {
    return String(value || '').normalize('NFKC').trim().toLocaleLowerCase('en-IN').replace(/[.\s]+/g, ' ');
  }

  async function loadDirectory() {
    if (!directoryPromise) {
      directoryPromise = fetch('/punjab-locations.json?v=20261220a', { cache: 'force-cache' })
        .then(response => {
          if (!response.ok) throw new Error('Punjab location list could not be loaded. You can still enter your location manually.');
          return response.json();
        })
        .catch(error => {
          directoryPromise = null;
          throw error;
        });
    }
    return directoryPromise;
  }

  function addOption(select, value, label) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    select.append(option);
  }

  async function bindProfile(form) {
    const districtField = form.elements.district;
    const tehsilField = form.elements.tehsil;
    const villageField = form.elements.village;
    const localityList = form.querySelector('#customer-profile-localities');
    if (!districtField || !tehsilField || !villageField || !localityList) return { setLocation() {} };

    let directory;
    try {
      directory = await loadDirectory();
    } catch (error) {
      const toManualInput = (select, placeholder) => {
        const input = document.createElement('input');
        input.name = select.name;
        input.maxLength = 100;
        input.autocomplete = select.autocomplete;
        input.placeholder = placeholder;
        select.replaceWith(input);
        return input;
      };
      const districtInput = toManualInput(districtField, 'Enter your Punjab district');
      const tehsilInput = toManualInput(tehsilField, 'Enter your tehsil');
      form.querySelector('#customer-location-directory-note').textContent = error.message + ' You can still enter your location manually.';
      return {
        setLocation({ district = 'Sangrur', tehsil = '', village = '' } = {}) {
          districtInput.value = district;
          tehsilInput.value = tehsil;
          villageField.value = village;
        }
      };
    }

    const byDistrictName = value => directory.districts.find(item => normalize(item.name) === normalize(value));
    const findTehsil = (district, value) => district?.tehsils.find(item => normalize(item.name) === normalize(value));

    function fillLocalities(district, tehsil) {
      localityList.replaceChildren();
      const entries = tehsil?.localities || [];
      const seen = new Set();
      for (const item of entries) {
        const key = normalize(item.name);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        const option = document.createElement('option');
        option.value = item.name;
        option.label = item.localName ? `${item.name} · ${item.localName}` : `${item.name} · ${district.name}, Punjab`;
        localityList.append(option);
      }
    }

    function fillTehsils(district, selectedValue = '') {
      tehsilField.replaceChildren();
      addOption(tehsilField, '', 'Choose a tehsil');
      for (const item of district?.tehsils || []) addOption(tehsilField, item.name, item.name);
      const matched = findTehsil(district, selectedValue);
      if (selectedValue && !matched) addOption(tehsilField, selectedValue, `${selectedValue} · saved location`);
      tehsilField.value = matched?.name || selectedValue || '';
      fillLocalities(district, matched);
    }

    districtField.replaceChildren();
    addOption(districtField, '', 'Choose a district');
    for (const district of directory.districts) addOption(districtField, district.name, district.name);

    districtField.addEventListener('change', () => {
      fillTehsils(byDistrictName(districtField.value));
      villageField.value = '';
    });
    tehsilField.addEventListener('change', () => {
      fillLocalities(byDistrictName(districtField.value), findTehsil(byDistrictName(districtField.value), tehsilField.value));
      villageField.value = '';
    });

    return {
      setLocation({ district = 'Sangrur', tehsil = '', village = '' } = {}) {
        const districtMatch = byDistrictName(district) || byDistrictName('Sangrur');
        if (district && !districtMatch) addOption(districtField, district, `${district} · saved location`);
        districtField.value = districtMatch?.name || district || '';
        fillTehsils(districtMatch, tehsil);
        villageField.value = village;
      },
      sourceDate: directory.source_date,
      districts: directory.districts.length,
      tehsils: directory.districts.reduce((sum, item) => sum + item.tehsils.length, 0),
      localities: directory.districts.reduce((sum, item) => sum + item.tehsils.reduce((count, subdistrict) => count + subdistrict.localities.length, 0), 0)
    };
  }

  window.PunjabLocationPicker = { bindProfile };
})();
