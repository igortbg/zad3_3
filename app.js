const API_KEY = 'xF7ys73kTmGV3A04Rfb0Of4jETpNZh2o';
const API_URL = 'https://api.giphy.com/v1/gifs/random';

const btn = document.getElementById('draw-btn');
const statusEl = document.getElementById('status');
const container = document.getElementById('gif-container');

async function loadRandomGif() {
  btn.disabled = true;
  statusEl.className = 'status';
  statusEl.textContent = 'Ładowanie...';

  try {
    if (!API_KEY.trim()) {
      throw new Error('Brak klucza API.');
    }

    const params = new URLSearchParams({
      api_key: API_KEY.trim(),
      rating: 'g',
    });

    const response = await fetch(`${API_URL}?${params}`);

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new Error('Nieprawidłowy lub brakujący klucz API.');
      }
      if (response.status === 429) {
        throw new Error('Przekroczono limit zapytań. Spróbuj później.');
      }
      throw new Error(`Błąd serwera (${response.status}).`);
    }

    const json = await response.json();
    const gifUrl = json.data?.images?.original?.url;

    if (!gifUrl) {
      throw new Error('Nie udało się pobrać adresu GIF-a.');
    }

    container.innerHTML = '';

    const img = document.createElement('img');
    img.src = gifUrl;
    img.alt = json.data.title || 'Losowy GIF';
    container.appendChild(img);

    statusEl.textContent = '';
  } catch (err) {
    container.innerHTML = '';
    statusEl.className = 'status error';
    statusEl.textContent =
      err.name === 'TypeError'
        ? 'Brak połączenia z internetem.'
        : err.message;
  } finally {
    btn.disabled = false;
  }
}

btn.addEventListener('click', loadRandomGif);
document.addEventListener('DOMContentLoaded', loadRandomGif);
