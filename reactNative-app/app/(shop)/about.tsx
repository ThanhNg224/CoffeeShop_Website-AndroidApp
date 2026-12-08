import { useRouter } from 'expo-router';
import { AboutScreen } from '../../src/features/info/InfoScreens';

export default function About() {
  const router = useRouter();
  return <AboutScreen onContact={() => router.push('/contact')} />;
}
