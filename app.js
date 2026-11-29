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
const paginationEl = document.getElementById('pagination');
const backBtn = document.getElementById('back-btn');

let lastSearchQuery = '';
let currentOffset = 0;
let totalCount = 0;
let lastSearchResults = [];

function setLoading(isLoading) {
  drawBtn.disabled = isLoading;
  searchBtn.disabled = isLoading;

  if (isLoading) {
    backBtn.hidden = true;
    paginationEl.querySelectorAll('button').forEach((btn) => {
      btn.disabled = true;
    });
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
    paginationEl.innerHTML = '';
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
  paginationEl.innerHTML = '';

  const img = document.createElement('img');
  img.src = gifUrl;
  img.alt = altText || 'Losowy GIF';
  container.appendChild(img);

  backBtn.hidden = !showBackButton;
}

function renderPagination() {
  paginationEl.innerHTML = '';

  const currentPage = Math.floor(currentOffset / LIMIT) + 1;
  const hasMoreResults =
    lastSearchResults.length === LIMIT &&
    currentOffset + lastSearchResults.length < totalCount;

  if (currentOffset <= 0 && !hasMoreResults) {
    return;
  }

  const totalPages = hasMoreResults
    ? Math.max(currentPage, Math.ceil(totalCount / LIMIT))
    : currentPage;

  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.textContent = 'Poprzednia';
  prevBtn.disabled = currentOffset <= 0;
  prevBtn.addEventListener('click', () => {
    loadSearchPage(Math.max(0, currentOffset - LIMIT));
  });

  const info = document.createElement('span');
  info.textContent = `Strona ${currentPage} / ${totalPages}`;

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.textContent = 'Następna';
  nextBtn.disabled = !hasMoreResults;
  nextBtn.addEventListener('click', () => {
    loadSearchPage(currentOffset + LIMIT);
  });

  paginationEl.append(prevBtn, info, nextBtn);
}

function renderSearchResults(items) {
  container.innerHTML = '';
  backBtn.hidden = true;

  if (items.length === 0) {
    container.textContent = 'Brak wyników';
    renderPagination();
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

  renderPagination();
}

function loadRandomGif() {
  lastSearchQuery = '';
  currentOffset = 0;
  totalCount = 0;
  lastSearchResults = [];
  paginationEl.innerHTML = '';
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

function loadSearchPage(offset) {
  currentOffset = Math.max(0, offset);
  const url = `${SEARCH_URL}?api_key=${encodeURIComponent(API_KEY.trim())}&q=${encodeURIComponent(lastSearchQuery)}&limit=${LIMIT}&offset=${currentOffset}&rating=g`;

  runRequest(url, (json) => {
    if (!Array.isArray(json.data)) {
      throw new Error('Nie udało się pobrać wyników wyszukiwania.');
    }

    totalCount = json.pagination?.total_count ?? currentOffset + json.data.length;
    lastSearchResults = json.data;
    renderSearchResults(json.data);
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
  loadSearchPage(0);
}

drawBtn.addEventListener('click', loadRandomGif);
searchForm.addEventListener('submit', searchGifs);
backBtn.addEventListener('click', () => renderSearchResults(lastSearchResults));
document.addEventListener('DOMContentLoaded', loadRandomGif);
