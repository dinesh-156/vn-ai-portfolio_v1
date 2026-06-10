import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API_BASE = `${BACKEND_URL}/api`;
export const STORAGE_BASE = BACKEND_URL; // /storage/... paths returned by backend

export const http = axios.create({ baseURL: API_BASE, timeout: 600000 });

export const api = {
    health: () => http.get('/health').then(r => r.data),
    listPoems: () => http.get('/poems').then(r => r.data),
    getPoem: (id) => http.get(`/poems/${id}`).then(r => r.data),
    uploadPoem: (file, title) => {
        const fd = new FormData();
        fd.append('file', file);
        if (title) fd.append('title', title);
        return http.post('/poems', fd, { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => r.data);
    },
    deletePoem: (id) => http.delete(`/poems/${id}`).then(r => r.data),
    ocr: (id) => http.post(`/poems/${id}/ocr`).then(r => r.data),
    updateText: (id, body) => http.put(`/poems/${id}/text`, body).then(r => r.data),
    lock: (id) => http.post(`/poems/${id}/lock`).then(r => r.data),
    unlock: (id) => http.post(`/poems/${id}/unlock`).then(r => r.data),
    translate: (id, langs) => http.post(`/poems/${id}/translate`, langs ? { languages: langs } : {}).then(r => r.data),
    updateTranslation: (id, lang, body) => http.put(`/poems/${id}/translations/${lang}`, body).then(r => r.data),
    generateAudio: (id, voice, pace) => http.post(`/poems/${id}/audio`, { voice, pace }).then(r => r.data),
    deleteAudio: (id, takeId) => http.delete(`/poems/${id}/audio/${takeId}`).then(r => r.data),
    generateVideo: (id, body) => http.post(`/poems/${id}/video`, body).then(r => r.data),
    deleteVideo: (id, vid) => http.delete(`/poems/${id}/video/${vid}`).then(r => r.data),
    captions: (id) => http.get(`/poems/${id}/captions`).then(r => r.data),
    exportUrl: (id) => `${API_BASE}/poems/${id}/export`,
    cost: () => http.get('/cost/summary').then(r => r.data),
};

export const fileUrl = (relUrl) => relUrl?.startsWith('http') ? relUrl : `${STORAGE_BASE}${relUrl}`;
