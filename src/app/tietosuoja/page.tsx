import type { Metadata } from 'next';
import PrivacyPage from '@/components/PrivacyPage';

export const metadata: Metadata = {
  title: 'Tietosuoja - Paperi',
  description: 'Paperin tietosuojakäytäntö',
};

export default function Page() {
  return <PrivacyPage />;
}
