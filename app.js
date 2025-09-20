 // OpenWeather config (yours)
    const apiConfig = {
      url: 'https://api.openweathermap.org/data/2.5/weather?q=',
      key: 'b7ddccde26a3f92d38560202eb5f6324',
    };

    const el = {
      searchInput: document.getElementById('searchInput'),
      searchBtn:   document.getElementById('searchBtn'),
      loading:     document.getElementById('loading'),
      content:     document.getElementById('weatherContent'),
      datetime:    document.getElementById('datetime'),
      time:        document.getElementById('time'),
      location:    document.getElementById('location'),
      icon:        document.getElementById('weatherIcon'),
      temp:        document.getElementById('temperature'),
      cond:        document.getElementById('condition'),
      feels:       document.getElementById('feelsLike'),
      wind:        document.getElementById('windSpeed'),
      hum:         document.getElementById('humidity'),
      vis:         document.getElementById('visibility'),
      pres:        document.getElementById('pressure'),
      rise:        document.getElementById('sunrise'),
      set:         document.getElementById('sunset'),
    };

    // Date/time in English
    function updateDateTime(){
      const now = new Date();
      el.datetime.textContent = now.toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'});
      el.time.textContent     = now.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
    }
    setInterval(updateDateTime, 1000); updateDateTime();

    // Small helpers
    const fmt = (n,u='') => (typeof n==='number' && isFinite(n)) ? Math.round(n)+u : '—';
    const toKm = (meters) => (typeof meters==='number') ? (meters/1000).toFixed(1) : '—';
    const hm = (ts, tz) => new Date((ts + tz)*1000).toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'});

    function bgClassFor(main){
      const m = (main||'').toLowerCase();
      if (m==='clear') return 'sunny';
      if (m==='clouds') return 'cloudy';
      if (m==='rain' || m==='drizzle' || m==='thunderstorm') return 'rainy';
      return 'partly-cloudy';
    }

    // Map OpenWeather code → Weather Icons (day/night)
    function wiClassFromCode(code, isDay){
      if (code === 800) return isDay ? 'wi-day-sunny' : 'wi-night-clear';
      const g = Math.floor(code/100);
      switch(g){
        case 2:  return isDay ? 'wi-day-thunderstorm'   : 'wi-night-alt-thunderstorm';
        case 3:  return isDay ? 'wi-day-sprinkle'       : 'wi-night-alt-sprinkle';
        case 5:
          if (code === 511) return isDay ? 'wi-day-sleet' : 'wi-night-alt-sleet';
          if (code >= 520)  return isDay ? 'wi-day-showers' : 'wi-night-alt-showers';
          return isDay ? 'wi-day-rain' : 'wi-night-alt-rain';
        case 6:
          if (code === 611 || code === 612) return isDay ? 'wi-day-sleet' : 'wi-night-alt-sleet';
          return isDay ? 'wi-day-snow' : 'wi-night-alt-snow';
        case 7:
          if (code === 781) return 'wi-tornado';
          return isDay ? 'wi-day-haze' : 'wi-night-fog';
        case 8:
          if (code === 801) return isDay ? 'wi-day-sunny-overcast' : 'wi-night-alt-partly-cloudy';
          if (code === 802) return isDay ? 'wi-day-cloudy'        : 'wi-night-alt-cloudy';
          return 'wi-cloudy';
        default: return isDay ? 'wi-day-cloudy-high' : 'wi-night-alt-cloudy-high';
      }
    }

    function showLoading(){ el.loading.classList.remove('hidden'); el.content.classList.add('hidden'); }
    function hideLoading(){ el.loading.classList.add('hidden'); el.content.classList.remove('hidden'); }

    // API
    async function fetchByCity(city){
      const url = `${apiConfig.url}${encodeURIComponent(city)}&appid=${apiConfig.key}&units=metric`;
      const res = await fetch(url);
      if(!res.ok) throw new Error('city_not_found');
      return res.json();
    }
    async function fetchByCoords(lat, lon){
      const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiConfig.key}&units=metric`;
      const res = await fetch(url);
      if(!res.ok) throw new Error('coord_error');
      return res.json();
    }

    // Render
    function renderCurrent(d){
      const w = d.weather?.[0] || {};
      const m = d.main || {};
      const tz = d.timezone || 0;

      const isDay = (typeof d.dt==='number' && d.sys?.sunrise && d.sys?.sunset)
        ? (d.dt >= d.sys.sunrise && d.dt < d.sys.sunset) : true;

      const wi = wiClassFromCode(w.id || 800, isDay);
      el.icon.className = `weather-icon wi ${wi}`;
      el.icon.setAttribute('aria-label', w.description || '');

      el.location.textContent = `${d.name||'—'}${d.sys?.country ? ', ' + d.sys.country : ''}`;
      el.temp.textContent     = fmt(m.temp, '°');
      el.cond.textContent     = w.description || '—';
      el.feels.textContent    = `Feels like ${fmt(m.feels_like,'°')}`;
      el.wind.textContent     = (typeof d.wind?.speed==='number') ? d.wind.speed.toFixed(1)+' m/s' : '— m/s';
      el.hum.textContent      = fmt(m.humidity, '%');
      el.vis.textContent      = `${toKm(d.visibility)} km`;
      el.pres.textContent     = fmt(m.pressure, ' hPa');
      el.rise.textContent     = d.sys?.sunrise ? hm(d.sys.sunrise, tz) : '--:--';
      el.set.textContent      = d.sys?.sunset  ? hm(d.sys.sunset,  tz) : '--:--';

      document.body.className = document.body.className.replace(/\b(sunny|cloudy|rainy|partly-cloudy)\b/g,'').trim();
      document.body.classList.add(bgClassFor(w.main));
    }

    // Controller
    async function loadCity(city){
      try{
        showLoading();
        const d = await fetchByCity(city);
        renderCurrent(d);
      }catch{
        alert('City not found or API error.');
      }finally{
        hideLoading();
      }
    }

    async function loadGeolocation(){
      if(!('geolocation' in navigator)) return loadCity('Tehran');
      try{
        showLoading();
        const pos = await new Promise((ok,err)=> navigator.geolocation.getCurrentPosition(ok, err, {enableHighAccuracy:true, timeout:8000}));
        const { latitude: lat, longitude: lon } = pos.coords;
        const d = await fetchByCoords(lat, lon);
        renderCurrent(d);
      }catch{
        await loadCity('Tehran');
      }finally{
        hideLoading();
      }
    }

    // Events
    function onSearch(){
      const city = el.searchInput.value.trim();
      if(city){ loadCity(city); el.searchInput.value=''; }
    }
    el.searchBtn.addEventListener('click', onSearch);
    el.searchInput.addEventListener('keydown', e=>{ if(e.key==='Enter') onSearch(); });

    // Init
    (function init(){
      updateDateTime();
      loadGeolocation(); // try geolocation; fallback to Tehran
    })();