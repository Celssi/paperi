import type { Metadata } from 'next';
import HomePage from '@/components/HomePage';

export const metadata: Metadata = {
  title: 'Paperi - Yhteistyömuistiinpanot',
  description: 'Dropbox Paperista inspiroitunut yhteistyömuistiinpano-sovellus',
};

export default function Page() {
  return <HomePage />;
}
