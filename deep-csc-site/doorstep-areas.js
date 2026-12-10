(() => {
  const rows = [
    { id: 'bhawanigarh', name: 'Bhawanigarh', towns: ['Bhawanigarh'], villages: `
Akbarpur
Aloarkh
Bakhatra
Bakhopir
Bakhtri
Balad Kalan
Balad Khurd
Balial
Basiarkh
Batriana
Bharo
Bhatiwal Kalan
Bhatiwal Khurd
Bhuraj
Bijalpur
Bimber
Bimbri
Bir Masumpur
Chanon
Chunehri
Dehlewal
Dialgarh Harian
Ditupur
Fatehgarh Bhadson
Fatehnagar Alias Munshiwala
Fhamanwal
Gehlan
Gharachon
Harditpura
Harkishanpura
Jaulian
Kakra
Kala Jahar
Kapial
Kheri Chandaun
Kheri Gilan
Lakhewal
Majhah
Majhi
Masani
Masum Pur
Matran
Nadampur
Nagra
Nakta
Nandgarh
Nandgarh Alias Thaman Singh Wala
Naraingarh
Noorpur
Panjbiri
Panwan
Phaguwala
Raisingh Wala
Raitgarh
Rajpura
Ram Nagar (Ghamand Singh Wala)
Ramgarh
Rampura
Rasoolpur Chhanna
Roshanwala
Sajuma
Sakraudi
Sangatpura
Sargheri
Shahpur
Turi` },
    { id: 'dhuri', name: 'Dhuri', towns: ['Dhuri'], villages: `
Alal
Alipur Khalsa
Babanpur
Badi
Badshapur
Balamgarh
Balewal
Balian
Bangawala
Baradwal
Batnhia
Benra
Bhadalbad
Bhagwanpura
Bhalwan
Bhanbouri
Bhasor
Bhojowali
Bhomal
Bhularheri
Bugra
Buraj Gohra
Buraj Seda
Changli
Cheema
Daulatpur
Dhadhogal
Dhandiwal
Dhandra
Dhola
Dhura
Dhuri
Didargarh
Ena Bajwa
Esra
Essapur
Essi
Fatehgarh
Ghanour Kalan
Ghanour Khurd
Ghanouri Kalan
Ghanouri Khurd
Gobindpura
Gurbaxpura
Harchandpura
Hasanpur
Herike
Jahangir
Jainpur
Jakhlan
Jatimajra
Kakarwala
Kalabula
Kaleran
Kandhargarh
Kanjla
Kanjli
Katron
Kaulseri
Kehru
Kheri Chehlan
Kheri Jatan
Kheri Khurd
Kila Hakima
Kumberwal
Kuram
Ladda
Lohar Majra
Malumajra
Mamedpur
Mana
Manwala
Mimsa
Mirheri
Mohamdpur Alias Dugni
Mulowal
Natt
Palasour
Patti Khalil
Pedni Kalan
Pharwahi
Punawal
Rajindrapuri
Rajomajra
Ramgarh
Ramnagar Chana
Rangian
Ranike
Ruldu Singhwala
Rurgarh
Salempur
Samundgarh
Sherpur
Sherpur Sodian
Sultanpur
Tibba
Vazirpur` },
    { id: 'dirba', name: 'Dirba', towns: ['Dirba'], villages: `
Bhagrol
Dhandial
Dhandoli Kalan
Dhandoli Khurad
Dharamgarh Chhanna
Dialgarh Jajian
Dirba
Diwangarh Alias Kaimpur
Ghanaur Rajputan
Gujjran
Harigarh
Janal
Kadar Nagar Alias Munsiwala
Kaku Wala
Kamalpur
Karial
Khanal Kalan
Khanal Khurd
Khanpur Faquiran
Kheri Naga
Khetla
Lad Banjara Kalan
Lad Banjara Khurad
Nihalgarh
Rampur Gujran
Rattangarh Shindhran
Rogla
Samuran
Santpura
Shadi Hari
Shafipur Kalan
Shafipur Khurd
Sihal
Sular
Toor Banjara
Ubha` },
    { id: 'lehra', name: 'Lehra', towns: ['Lehragaga'], villages: `
Alampur
Alisher
Arakwas
Bhai Ki Phasaur
Bhkhaura Kalan
Bhkhaura Khurd
Bhutal Kalan
Chingaliwala
Chotian
Churarah Kalan
Churarah Khurd
Daska
Fatehgarh
Gaga
Ghorenab
Gidariyani
Gobindpura Jawarwala
Gurne
Hariayo
Jhalur
Kalain
Kalbanjara
Khai
Khandebad
Khokhar
Kotla Lehal
Ladaal
Lehal Kalan
Lehal Khurd
Lehra
Nagla
Phlera
Rai Dhariayana
Ramgarh Sandua
Rampura Jawarwala
Ratta Khera
Rorewala
Sangatpura
Sangtiwal
Shikuwas` },
    { id: 'moonak', name: 'Moonak', towns: ['Khanouri', 'Moonak'], villages: `
Andana
Babangrah Alias Ghamur Ghat
Badalgarh
Balran
Banarsi
Bangan
Baupur
Bazidpur
Bhathuan
Bhulan
Bhundar Bhaini
Bhutal Khurd
Bishanpura Nauabad Alias Kokhar
Bushera
Chandu
Chatha Gobindpura
Dehla
Dhindsa
Dudian
Fatehgarh Nauabad Alias Bahmniwala
Ganota
Gobindpura Alias Maha Singhwala
Gobindpura Papra
Gulahri
Hamirgarh
Handa
Harigarh Gehlan
Jaswantpura Alias Hotipur
Kabirpur
Karail
Karoda
Khanauri Khurd
Khanouri Kalan
Kudni
Makorad Sahib
Mandvi
Maniana
Nawangaon
Phulad
Raja Heri
Ramgarh Gujran
Rampura Gujran
Salemgarh
Shahpur Nauabad Alias Thedi
Shergarh Alias Sihan Singh Wala
Surjan Bhaini
Thaska` },
    { id: 'sangrur', name: 'Sangrur', towns: ['Longowal', 'Sangrur'], villages: `
Akoi
Andheri
Badrukhan
Bahadarpur
Balian
Balwar Kalan
Banganwali
Bhagwanpura
Bhamabaddi
Bhindran
Bir Aishban
Bugar
Changal
Chatha Sekhwan
Deh Kalan
Dhadrian
Dialgarh
Duggan
Fatehgarh Chhanna
Gagarpur
Ghabdan
Gurdaspura
Hakikatpura
Illwal
Julan
Kalodi
Kammo Majra Khurd
Kammo Majra Kalan
Kanoi
Kheri
Khilrian
Khurana
Khurani
Kular Khurd
Kunran
Laddi
Lidran
Loha Khera
Mander Kalan
Mander Khurd
Mangwal
Mohamadpur Risaldarwala
Nanakpura
Nankiana Sahib
Patti Bharaj
Qila Bharian
Ramnagar Sibian
Rattoke
Rupaheri
Sahoke
Santokhpura
Saron
Sohian
Takipur
Thalesh
Togawal
Tung
Ubhawal
Upli` },
    { id: 'sunam', name: 'Sunam', towns: ['Cheema', 'Sunam'], villages: `
Akalgarh
Bakshiwala
Bhaniganduan
Bharur
Biggarwal
Bir Kalan
Chamar Tibbi, Moranwali, Model Town (R) and Gugapeer, Kothe - Harigarh and Kothe Singhpur (OG)
Chatha Nahera
Chatha Nakta
Cheema
Chhahar
Chhajla
Chhajli
Chobas
Daula Singh Wala
Dhaliwalbas
Dharamgarh
Ganduan
Ghamaur Jattan
Ghasiwal
Gobindgarh Jajian
Gobindpura Nagri
Hambalbas
Jakhepal Bas
Jharon
Kanakwal Bhanguan
Kauhrin
Khadial
Khangarh
Kotra Amru
Madewas
Mardkhera
Mauran
Mehlan
Mojowal
Namol
Nilowal
Ramgarh Jawanda
Ratolan
Rattangarh Alias Pattianwali
Sansarpura
Satoj
Shahpur Kalan
Shahpur Khurd Alias Lakhmirwala
Sheron (Part)
Taranji Khera
Tolawal
Ugharan` }
  ].map((tehsil) => ({
    ...tehsil,
    villages: tehsil.villages.trim().split('\n').map((name) => name.trim()).filter(Boolean)
  }));

  window.PunjabDoorstepAreas = rows;
})();
