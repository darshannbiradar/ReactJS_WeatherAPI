import React, { useEffect, useRef, useState } from 'react';
import Globe from 'react-globe.gl';
import axios from 'axios';

const ResponsiveGlobeWrapper = () => {
  const globeRef = useRef();
  const [weather, setWeather] = useState(null);
  const [locationInfo, setLocationInfo] = useState('');
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const [marker, setMarker] = useState(null); // ⬅ Marker state
  const [searchInput, setSearchInput] = useState(''); // ⬅ Search input
  const [isCelsius, setIsCelsius] = useState(true); // C to F


  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
      if (globeRef.current) {
        globeRef.current.renderer().setSize(window.innerWidth, window.innerHeight);
        globeRef.current.camera().aspect = window.innerWidth / window.innerHeight;
        globeRef.current.camera().updateProjectionMatrix();
      }
    };
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (globeRef.current) {
      const controls = globeRef.current.controls();
      controls.autoRotate = true;
      controls.autoRotateSpeed = 0.4;
      controls.enableZoom = true;
      controls.enableDamping = true;
      controls.dampingFactor = 0.1;
    }
  }, []);

  const fetchWeather = async (lat, lng) => {
    try {
      setWeather(null);
      setLocationInfo('Loading...');
      setMarker({ lat, lng }); // ⬅ Set the marker

      const API_KEY = import.meta.env.VITE_WEATHER_KEY;

      const geo = await axios.get('https://nominatim.openstreetmap.org/reverse', {
        params: { lat, lon: lng, format: 'json' }
      });

      const address = geo.data.address;
      const locationLabel = geo.data.display_name;
      setLocationInfo(locationLabel);

      const queryLocation =
        address.city || address.town || address.village || address.state || address.county;

      if (!queryLocation) throw new Error('Could not resolve location');

      const weatherRes = await axios.get('https://api.weatherapi.com/v1/forecast.json', {
        params: {
          key: API_KEY,
          q: queryLocation,
          days: 3
        }
      });

      setWeather(weatherRes.data);
    } catch (error) {
      setLocationInfo('⚠️ Could not fetch weather. Click on valid land/city.');
      console.error('Weather fetch error:', error);
    }
  };

  const handleClick = ({ lat, lng }) => {
    fetchWeather(lat, lng);
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchInput) return;

    try {
      const geoRes = await axios.get('https://nominatim.openstreetmap.org/search', {
        params: {
          q: searchInput,
          format: 'json',
          limit: 1
        }
      });

      if (geoRes.data.length === 0) {
        setLocationInfo('❌ Location not found.');
        return;
      }

      const { lat, lon } = geoRes.data[0];
      globeRef.current.pointOfView({ lat: +lat, lng: +lon }, 1000);
      fetchWeather(+lat, +lon);
    } catch (error) {
      setLocationInfo('❌ Search failed.');
    }
  };

  return (
    <div style={{ height: '100vh', width: '100vw', position: 'relative', overflow: 'hidden' }}>
      <Globe
        ref={globeRef}
        onGlobeClick={handleClick}
        globeImageUrl="https://raw.githubusercontent.com/jeromeetienne/threex.planets/master/images/earthmap1k.jpg"
        bumpImageUrl="https://raw.githubusercontent.com/jeromeetienne/threex.planets/master/images/earthbump1k.jpg"
        backgroundImageUrl="https://raw.githubusercontent.com/jeromeetienne/threex.planets/master/images/galaxy_starfield.png"
        pointsData={marker ? [marker] : []}
        pointLat="lat"
        pointLng="lng"
        pointAltitude={0.01}
        pointColor={() => 'red'}
        pointLabel={() => '📍 You clicked here'}
      />

      {/* 🔍 Search Box */}
      <form
        onSubmit={handleSearch}
        style={{
          position: 'absolute',
          top: 20,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 20,
          display: 'flex',
          gap: '0.5rem',
          background: 'white',
          padding: '0.5rem 1rem',
          borderRadius: '10px'
        }}
      >
        <input
          type="text"
          placeholder="Enter city / location"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          style={{ border: 'none', padding: '0.5rem', borderRadius: '6px', fontSize: '1rem' }}
        />
        <button type="submit" style={{ padding: '0.5rem 1rem', cursor: 'pointer' }}>
          Search
        </button>
      </form>


      {/* 🌦 Weather Card */}
      <div
        style={{
          position: 'absolute',
          top: isMobile ? 'auto' : 20,
          bottom: isMobile ? 20 : 'auto',
          left: isMobile ? '30%' : 20,
          transform: isMobile ? 'translateX(-22.5%)' : 'none',
          background: '#000000cc',
          color: 'white',
          padding: '1rem',
          borderRadius: '12px',
          maxWidth: isMobile ? '90vw' : '300px',
          fontSize: 'clamp(14px, 2.5vw, 16px)',
          zIndex: 10,
          backdropFilter: 'blur(5px)'
        }}
      >
        <h3>📍 Location</h3>
        <p>{locationInfo || 'Click or search to view weather'}</p>

        {weather && (
          <>
            <h4>Weather:</h4>
            <p>
              <strong>Temp:</strong>{' '}
              {isCelsius
              ? `${weather.current.temp_c}°C`
              : `${weather.current.temp_f}°F`}
            </p>

            <p><strong>Condition:</strong> {weather.current.condition.text}</p>
            <p><strong>Humidity:</strong> {weather.current.humidity}%</p>
            <button
        onClick={() => setIsCelsius(prev => !prev)}
        style={{
          marginTop: '0.5rem',
          background: '#007BFF',
          color: 'white',
          border: 'none',
          padding: '0.4rem 0.8rem',
          borderRadius: '5px',
          cursor: 'pointer',
          fontSize: '0.9rem'
        }}
      >
        Show in {isCelsius ? '°F' : '°C'}
      </button>
          </>
        )}
      </div>
    </div>
  );
};

export default ResponsiveGlobeWrapper;
