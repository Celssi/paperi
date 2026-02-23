'use client';

import { useState } from 'react';
import { Box, Spinner, Center } from '@chakra-ui/react';
import { useAuth } from '@/context/AuthContext';
import { NoteCategory } from '@/types';
import { usePWA } from '@/hooks/usePWA';
import LoginPage from '@/components/LoginPage';
import AppHeader from '@/components/AppHeader';
import NotesList from '@/components/NotesList';

export default function Home() {
  const { user, loading, isAllowedUser } = useAuth();
  const [activeTab, setActiveTab] = useState<NoteCategory | 'all'>('all');

  // Register PWA service worker and get install state
  const { isInstallable, installPWA } = usePWA();

  if (loading) {
    return (
      <Center h="100vh">
        <Spinner size="xl" color="blue.500" />
      </Center>
    );
  }

  if (!user || !isAllowedUser(user.email)) {
    return <LoginPage />;
  }

  return (
    <Box minH="100vh" bg="gray.50">
      <AppHeader
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isInstallable={isInstallable}
        onInstall={installPWA}
      />
      <NotesList category={activeTab} />
    </Box>
  );
}
