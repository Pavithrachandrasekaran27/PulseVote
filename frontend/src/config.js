export const API_URL = import.meta.env.DEV
  ? 'http://localhost:8080'
  : 'https://pulsevote-backend-djo7.onrender.com'

export const WS_URL = API_URL.replace(/^http/, 'ws')