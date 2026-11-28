import axios from 'axios';
import { sanitize } from '../utils/safety';

const tmdb = axios.create({
  baseURL: import.meta.env.VITE_TMDB_BASE_URL || 'https://api.themoviedb.org/3',
  params: { api_key: import.meta.env.VITE_TMDB_API_KEY },
  timeout: 15000,
});

// Send results in the user's current UI language (en-US / ar-SA)
tmdb.interceptors.request.use((config) => {
  const lang = localStorage.getItem('lang') === 'ar' ? 'ar-SA' : 'en-US';
  config.params = { language: lang, ...config.params };
  return config;
});

// Turn any axios error into a readable message
tmdb.interceptors.response.use(
  (res) => { sanitize(res.data); return res; }, // indecent titles never reach the UI
  (err) => {
    if (!err.response) err.friendly = 'network';
    else if (err.response.status === 401) err.friendly = 'invalid_key';
    else if (err.response.status === 429) err.friendly = 'rate_limit';
    else if (err.response.status === 404) err.friendly = 'not_found';
    else err.friendly = 'unknown';
    return Promise.reject(err);
  }
);

export const getTrendingMovies = () => tmdb.get('/trending/movie/week');
export const getTrendingTV = () => tmdb.get('/trending/tv/week');
export const getPopularMovies = () => tmdb.get('/movie/popular');
export const getTopRatedMovies = () => tmdb.get('/movie/top_rated');
export const getPopularTV = () => tmdb.get('/tv/popular');
export const getTopRatedTV = () => tmdb.get('/tv/top_rated');

export const searchMulti = (query, page = 1) => tmdb.get('/search/multi', { params: { query, page, include_adult: false } });
export const getPopularPeople = (page = 1) => tmdb.get('/person/popular', { params: { page } });
export const searchMovies = (query) => tmdb.get('/search/movie', { params: { query } });
export const searchTV = (query) => tmdb.get('/search/tv', { params: { query } });

export const getMovieDetails = (id) => tmdb.get(`/movie/${id}`);
export const getMovieCredits = (id) => tmdb.get(`/movie/${id}/credits`);
export const getMovieVideos = (id) => tmdb.get(`/movie/${id}/videos`);
export const getSimilarMovies = (id) => tmdb.get(`/movie/${id}/similar`);
export const getMovieRecommendations = (id) => tmdb.get(`/movie/${id}/recommendations`);

export const getTVDetails = (id) => tmdb.get(`/tv/${id}`);
export const getTVCredits = (id) => tmdb.get(`/tv/${id}/credits`);
export const getTVVideos = (id) => tmdb.get(`/tv/${id}/videos`);
export const getSimilarTV = (id) => tmdb.get(`/tv/${id}/similar`);
export const getTVRecommendations = (id) => tmdb.get(`/tv/${id}/recommendations`);

export const discoverMovieByGenre = (genres) =>
  tmdb.get('/discover/movie', { params: { with_genres: genres, sort_by: 'popularity.desc' } });
export const discoverTVByGenre = (genres) =>
  tmdb.get('/discover/tv', { params: { with_genres: genres, sort_by: 'popularity.desc' } });

// ── used by the Affinity Engine, home page and picker ──
export const getDetailsFull = (type, id) =>
  tmdb.get(`/${type}/${id}`, { params: { append_to_response: 'credits,keywords' } });
export const discover = (type, params = {}) =>
  tmdb.get(`/discover/${type}`, { params: { sort_by: 'popularity.desc', 'vote_count.gte': 40, include_adult: false, ...params } });
export const getRecs = (type, id) => tmdb.get(`/${type}/${id}/recommendations`);
export const getSimilar = (type, id) => tmdb.get(`/${type}/${id}/similar`);
export const getPersonCredits = (id) => tmdb.get(`/person/${id}/combined_credits`);

export const getPerson = (id, language) => tmdb.get(`/person/${id}`, { params: language ? { language } : {} });
export const getPersonFull = (id) =>
  tmdb.get(`/person/${id}`, { params: { append_to_response: 'combined_credits,external_ids' } });
// everything the details page needs in ONE request
export const getDetailsPage = (type, id) =>
  tmdb.get(`/${type}/${id}`, {
    params: {
      append_to_response: 'credits,videos,images,reviews,recommendations,external_ids',
      include_image_language: 'en,ar,null', include_video_language: 'en,ar,null',
    },
  });

const isoDate = (offsetDays) => new Date(Date.now() + offsetDays * 86400000).toISOString().slice(0, 10);
// upcoming (and just-released) movies, most popular first
export const getUpcoming = () =>
  discover('movie', {
    'primary_release_date.gte': isoDate(-7),
    'primary_release_date.lte': isoDate(300),
    'vote_count.gte': 0,
    sort_by: 'popularity.desc',
  });

const IMG = import.meta.env.VITE_TMDB_IMAGE_BASE || 'https://image.tmdb.org/t/p';
export const getImageUrl = (path, size = 'w500') => (path ? `${IMG}${'/' + size}${path}` : null);

export const hasTmdbKey = () => Boolean(import.meta.env.VITE_TMDB_API_KEY);

export default tmdb;
