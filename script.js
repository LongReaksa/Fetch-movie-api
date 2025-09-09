const API_KEY = '1d90ed352b2f206bee2f21d1992cb89c';
let currentPage = 1;
let totalPages = 1;
let currentSearch = { title: '', type: '' };
let allMovies = [];
const MOVIES_PER_PAGE = 3;

function showLoading(show) {
    document.getElementById('loading').style.display = show ? 'block' : 'none';
}

function clearSearch() {
    document.getElementById('searchTitle').value = '';
    document.getElementById('searchType').value = 'movie';
    document.getElementById('results').innerHTML = '';
    document.getElementById('pagination').innerHTML = '';
    document.getElementById('details').style.display = 'none';
    currentPage = 1;
    totalPages = 1;
    currentSearch = { title: '', type: '' };
    allMovies = [];
}

function searchMovies(page) {
    const title = document.getElementById('searchTitle').value.trim();
    const type = document.getElementById('searchType').value;
    currentSearch = { title, type };
    currentPage = page;

    if (!title) {
        alert('Please enter a movie title');
        return;
    }

    showLoading(true);
    const apiPage = Math.ceil(page * MOVIES_PER_PAGE / 20);
    const url = `https://api.themoviedb.org/3/search/${type}?api_key=${API_KEY}&query=${encodeURIComponent(title)}&page=${apiPage}`;
    
    fetch(url)
        .then(response => {
            if (!response.ok) {
                throw new Error(response.status === 401 ? 'Invalid API key' : 'API request failed');
            }
            return response.json();
        })
        .then(data => {
            showLoading(false);
            if (data.results && data.results.length > 0) {
                allMovies = data.results;
                totalPages = Math.ceil(data.total_results / MOVIES_PER_PAGE);
                if (totalPages > 500) totalPages = 500;
                displayMovies();
                displayPagination();
                document.getElementById('details').style.display = 'none';
            } else {
                document.getElementById('results').innerHTML = '<p class="error">Movie not found!</p>';
                document.getElementById('pagination').innerHTML = '';
                document.getElementById('details').style.display = 'none';
            }
        })
        .catch(error => {
            showLoading(false);
            console.error('Error:', error);
            document.getElementById('results').innerHTML = `
                <p class="error">Error: ${error.message}. Please try again.</p>
            `;
            document.getElementById('pagination').innerHTML = '';
            document.getElementById('details').style.display = 'none';
        });
}

function displayMovies() {
    const resultsDiv = document.getElementById('results');
    resultsDiv.innerHTML = '<h3>Films:</h3><div class="movie-grid"></div>';

    const movieGrid = resultsDiv.querySelector('.movie-grid');
    
    const startIndex = (currentPage - 1) * MOVIES_PER_PAGE;
    const endIndex = startIndex + MOVIES_PER_PAGE;
    const moviesToDisplay = allMovies.slice(startIndex % 20, endIndex % 20 || 20);

    if (endIndex > allMovies.length && allMovies.length < (currentPage * MOVIES_PER_PAGE)) {
        const nextApiPage = Math.ceil(endIndex / 20);
        const url = `https://api.themoviedb.org/3/search/${currentSearch.type}?api_key=${API_KEY}&query=${encodeURIComponent(currentSearch.title)}&page=${nextApiPage}`;
        showLoading(true);
        fetch(url)
            .then(response => response.json())
            .then(data => {
                showLoading(false);
                allMovies = allMovies.concat(data.results);
                displayMovies();
            })
            .catch(error => {
                showLoading(false);
                console.error('Error:', error);
                document.getElementById('results').innerHTML = `
                    <p class="error">Error: ${error.message}. Please try again.</p>
                `;
            });
        return;
    }

    moviesToDisplay.forEach(movie => {
        const movieCard = document.createElement('div');
        movieCard.className = 'movie-card';
        const posterPath = movie.poster_path 
            ? `https://image.tmdb.org/t/p/w200${movie.poster_path}`
            : 'https://via.placeholder.com/200x300?text=No+Poster';
        const title = movie.title || movie.name;
        const releaseDate = movie.release_date || movie.first_air_date || 'N/A';
        
        movieCard.innerHTML = `
            <img src="${posterPath}" alt="${title}">
            <h4>${title}</h4>
            <p>${releaseDate}</p>
            <button onclick="showDetails(${movie.id}, '${currentSearch.type}')" aria-label="View details for ${title}">Details</button>
        `;
        movieGrid.appendChild(movieCard);
    });
}

function displayPagination() {
    const paginationDiv = document.getElementById('pagination');
    paginationDiv.innerHTML = '';

    const prevButton = document.createElement('button');
    prevButton.textContent = '<<';
    prevButton.disabled = currentPage === 1;
    prevButton.setAttribute('aria-label', 'Previous page');
    prevButton.onclick = () => searchMovies(currentPage - 1);
    paginationDiv.appendChild(prevButton);

    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(totalPages, currentPage + 2);

    for (let i = startPage; i <= endPage; i++) {
        const pageButton = document.createElement('button');
        pageButton.textContent = i;
        pageButton.className = i === currentPage ? 'active' : '';
        pageButton.setAttribute('aria-label', `Go to page ${i}`);
        pageButton.onclick = () => searchMovies(i);
        paginationDiv.appendChild(pageButton);
    }

    const nextButton = document.createElement('button');
    nextButton.textContent = '>>';
    nextButton.disabled = currentPage === totalPages;
    nextButton.setAttribute('aria-label', 'Next page');
    nextButton.onclick = () => searchMovies(currentPage + 1);
    paginationDiv.appendChild(nextButton);
}

function showDetails(id, type) {
    showLoading(true);
    const detailsUrl = `https://api.themoviedb.org/3/${type}/${id}?api_key=${API_KEY}`;
    const creditsUrl = `https://api.themoviedb.org/3/${type}/${id}/credits?api_key=${API_KEY}`;
    
    Promise.all([fetch(detailsUrl), fetch(creditsUrl)])
        .then(responses => Promise.all(responses.map(res => {
            if (!res.ok) {
                throw new Error(res.status === 401 ? 'Invalid API key' : 'API request failed');
            }
            return res.json();
        })))
        .then(([details, credits]) => {
            showLoading(false);
            const detailsDiv = document.getElementById('details');
            const posterPath = details.poster_path 
                ? `https://image.tmdb.org/t/p/w200${details.poster_path}`
                : 'https://via.placeholder.com/200x300?text=No+Poster';
            const title = details.title || details.name;
            const releaseDate = details.release_date || details.first_air_date || 'N/A';
            const genres = details.genres.map(genre => genre.name).join(', ');
            const countries = details.production_countries?.map(country => country.name).join(', ') || 'N/A';
            const director = type === 'movie'
                ? credits.crew?.find(member => member.job === 'Director')?.name || 'N/A'
                : details.created_by?.map(creator => creator.name).join(', ') || 'N/A';
            const actors = credits.cast?.slice(0, 5).map(actor => actor.name).join(', ') || 'N/A';
            const overview = details.overview || 'No overview available';
    
            detailsDiv.innerHTML = `
                <button class="back-button" onclick="document.getElementById('details').style.display='none'" aria-label="Back to results">Back</button>
                <h3>Film info:</h3>
                <img src="${posterPath}" alt="${title}">
                <div class="info">
                    <p><strong>Title:</strong> ${title}</p>
                    <p><strong>Released:</strong> ${releaseDate}</p>
                    <p><strong>Genre:</strong> ${genres}</p>
                    <p><strong>Country:</strong> ${countries}</p>
                    <p><strong>Director:</strong> ${director}</p>
                    <p><strong>Actors:</strong> ${actors}</p>
                    <p><strong>Overview:</strong> ${overview}</p>
                </div>
            `;
            detailsDiv.style.display = 'block';
        })
        .catch(error => {
            showLoading(false);
            console.error('Error:', error);
            document.getElementById('details').innerHTML = `
                <p class="error">Error: ${error.message}. Please try again.</p>
            `;
            document.getElementById('details').style.display = 'block';
        });
}