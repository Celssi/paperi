'use client';

import { useState, useRef, useCallback } from 'react';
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
  const exportMarkdownRef = useRef<(() => void) | null>(null);
  const registerMarkdownExport = useCallback((fn: (() => void) | null) => {
    exportMarkdownRef.current = fn;
  }, []);

  // Register PWA service worker and get install state
  const { isInstallable, installPWA } = usePWA();

  if (loading) {
    return (
      <Center h="100vh">
        <Spinner size="xl" color="ink.500" />
      </Center>
    );
  }

  if (!user || !isAllowedUser(user.email)) {
    return <LoginPage />;
  }

  return (
    <Box minH="100vh" bg="paper.50">
      <AppHeader
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isInstallable={isInstallable}
        onInstall={installPWA}
        onExportMarkdown={() => exportMarkdownRef.current?.()}
      />
      <NotesList
        category={activeTab}
        onRegisterMarkdownExport={registerMarkdownExport}
      />
    </Box>
  );
}
