import { Platform } from 'react-native';

const apiBase = (process.env.EXPO_PUBLIC_API_URL || (Platform.OS === 'android' ? 'http://10.0.2.2:8080' : 'http://localhost:8080')).replace(/\/+$/, '');

export default apiBase;
