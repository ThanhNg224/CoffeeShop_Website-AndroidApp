import 'react-native-gesture-handler';
import axios from 'axios';
import { Stack } from 'expo-router';
import { Platform } from 'react-native';
import { ShopProvider } from '../src/composition/ShopProvider';
import { createShopGateway } from '../src/shared/gateway';
import { resolveApiConfig } from '../src/shared/config';

const gateway = createShopGateway(
  (request) => axios.request(request),
  resolveApiConfig(process.env.EXPO_PUBLIC_API_URL, Platform.OS),
);

export default function RootLayout() {
  return <ShopProvider gateway={gateway}><Stack screenOptions={{ headerShown: false }} /></ShopProvider>;
}
