const apiBase = (process.env.REACT_APP_API_URL || 'http://localhost:8080').replace(/\/+$/, '');

export default apiBase;
