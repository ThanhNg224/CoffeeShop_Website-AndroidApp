import { Platform } from 'react-native';
import axios from 'axios';
import { createMobileApi, resolveApiBase } from './mobileApi';

export const mobileApi = createMobileApi(
  axios,
  resolveApiBase(process.env.EXPO_PUBLIC_API_URL, Platform.OS),
);
