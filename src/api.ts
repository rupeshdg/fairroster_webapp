import axios from 'axios';
import { getApiBaseURL } from './Utils/helper';

const api = axios.create({
  baseURL: getApiBaseURL(),
  withCredentials: true,
});

export default api;
