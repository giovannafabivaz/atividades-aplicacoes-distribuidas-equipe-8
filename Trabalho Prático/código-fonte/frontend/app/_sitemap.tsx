import { Redirect } from 'expo-router';

// S6: substitui o mapa de telas padrão do Expo Router (que listava inclusive as do admin).
export default function Sitemap() {
  return <Redirect href="/" />;
}
