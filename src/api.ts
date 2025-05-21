import axios from 'axios';
import { getApiBaseURL } from './Utils/helper';

const api = axios.create({
  //baseURL: 'https://api.example.com',
  baseURL:`${getApiBaseURL()}`,
  withCredentials: true,
});

export default api;
