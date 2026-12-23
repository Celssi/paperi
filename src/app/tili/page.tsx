import type { Metadata } from 'next';
import AccountPage from '@/components/AccountPage';

export const metadata: Metadata = {
  title: 'Tili - Paperi',
  description: 'Paperin tili, vienti, tuonti ja tilin poisto',
};

export default function Page() {
  return <AccountPage />;
}
