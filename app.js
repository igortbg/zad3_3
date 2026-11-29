const API_KEY = 'xF7ys73kTmGV3A04Rfb0Of4jETpNZh2o';
const RANDOM_URL = 'https://api.giphy.com/v1/gifs/random';
const SEARCH_URL = 'https://api.giphy.com/v1/gifs/search';
const LIMIT = 12;

const drawBtn = document.getElementById('draw-btn');
const searchForm = document.getElementById('search-form');
const searchInput = document.getElementById('search-input');
const searchBtn = document.getElementById('search-btn');
const statusEl = document.getElementById('status');
const container = document.getElementById('gif-container');
const backBtn = document.getElementById('back-btn');

let lastSearchQuery = '';
let lastSearchResults = [];

function setLoading(isLoading) {
  drawBtn.disabled = isLoading;
  searchBtn.disabled = isLoading;

  if (isLoading) {
    backBtn.hidden = true;
    statusEl.className = 'status';
    statusEl.textContent = 'Ładowanie...';
  }
}

async function fetchFromGiphy(url) {
  if (!API_KEY.trim()) {
    throw new Error('Brak klucza API.');
  }

  const response = await fetch(url);

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error('Nieprawidłowy lub brakujący klucz API.');
    }
    if (response.status === 429) {
      throw new Error('Przekroczono limit zapytań. Spróbuj później.');
    }
    throw new Error(`Błąd serwera (${response.status}).`);
  }

  return response.json();
}

async function runRequest(url, render) {
  container.innerHTML = '';
  setLoading(true);

  try {
    const json = await fetchFromGiphy(url);
    container.innerHTML = '';
    render(json);
    statusEl.textContent = '';
  } catch (err) {
    container.innerHTML = '';
    backBtn.hidden = true;
    statusEl.className = 'status error';
    statusEl.textContent =
      err.name === 'TypeError'
        ? 'Brak połączenia z internetem.'
        : err.message;
  } finally {
    setLoading(false);
  }
}

function showSingleGif(gifUrl, altText, showBackButton = false) {
  container.innerHTML = '';

  const img = document.createElement('img');
  img.src = gifUrl;
  img.alt = altText || 'Losowy GIF';
  container.appendChild(img);

  backBtn.hidden = !showBackButton;
}

function renderSearchResults(items) {
  container.innerHTML = '';
  backBtn.hidden = true;

  if (items.length === 0) {
    container.textContent = 'Brak wyników';
    return;
  }

  items.forEach((item) => {
    const gifUrl = item.images?.original?.url;
    if (!gifUrl) return;

    const img = document.createElement('img');
    img.src = gifUrl;
    img.alt = item.title || lastSearchQuery;
    img.className = 'selectable';
    img.addEventListener('click', () => {
      showSingleGif(gifUrl, item.title || lastSearchQuery, true);
    });
    container.appendChild(img);
  });
}

function loadRandomGif() {
  lastSearchQuery = '';
  lastSearchResults = [];
  backBtn.hidden = true;

  const params = new URLSearchParams({
    api_key: API_KEY.trim(),
    rating: 'g',
  });

  runRequest(`${RANDOM_URL}?${params}`, (json) => {
    const gifUrl = json.data?.images?.original?.url;
    if (!gifUrl) {
      throw new Error('Nie udało się pobrać adresu GIF-a.');
    }

    showSingleGif(gifUrl, json.data.title);
  });
}

function searchGifs(event) {
  event.preventDefault();
  const query = searchInput.value.trim();

  if (!query) {
    statusEl.className = 'status error';
    statusEl.textContent = 'Wpisz frazę do wyszukania.';
    return;
  }

  lastSearchQuery = query;
  const url = `${SEARCH_URL}?api_key=${encodeURIComponent(API_KEY.trim())}&q=${encodeURIComponent(query)}&limit=${LIMIT}&rating=g`;

  runRequest(url, (json) => {
    if (!Array.isArray(json.data)) {
      throw new Error('Nie udało się pobrać wyników wyszukiwania.');
    }

    lastSearchResults = json.data;
    renderSearchResults(json.data);
  });
}

drawBtn.addEventListener('click', loadRandomGif);
searchForm.addEventListener('submit', searchGifs);
backBtn.addEventListener('click', () => renderSearchResults(lastSearchResults));
document.addEventListener('DOMContentLoaded', loadRandomGif);
