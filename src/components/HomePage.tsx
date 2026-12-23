'use client';

import { useState, useRef, useCallback } from 'react';
import { Box, Container, Skeleton } from '@chakra-ui/react';
import NotesListSkeleton from '@/components/NotesListSkeleton';
import { useAuth } from '@/context/AuthContext';
import { NoteCategory } from '@/types';
import { usePWA } from '@/hooks/usePWA';
import LoginPage from '@/components/LoginPage';
import AppHeader from '@/components/AppHeader';
import NotesList from '@/components/NotesList';

export default function HomePage() {
  const { user, loading, isAllowedUser } = useAuth();
  const [activeTab, setActiveTab] = useState<NoteCategory | 'all'>('all');
  const exportMarkdownRef = useRef<(() => void) | null>(null);
  const importMarkdownRef = useRef<(() => void) | null>(null);
  const registerMarkdownExport = useCallback((fn: (() => void) | null) => {
    exportMarkdownRef.current = fn;
  }, []);
  const registerMarkdownImport = useCallback((fn: (() => void) | null) => {
    importMarkdownRef.current = fn;
  }, []);

  const { isInstallable, installPWA } = usePWA();

  if (loading) {
    return (
      <Box minH="100vh" bg="bg.canvas">
        <Container maxW="6xl" py={{ base: 4, md: 8 }} px={{ base: 3, md: 6 }}>
          <Skeleton height="10" width="40%" mb={8} />
          <Skeleton height="12" borderRadius="xl" mb={6} />
          <NotesListSkeleton />
        </Container>
      </Box>
    );
  }

  if (!user || !isAllowedUser(user.email)) {
    return <LoginPage />;
  }

  return (
    <Box minH="100vh" bg="bg.canvas">
      <AppHeader
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isInstallable={isInstallable}
        onInstall={installPWA}
        onExportMarkdown={() => exportMarkdownRef.current?.()}
        onImportMarkdown={() => importMarkdownRef.current?.()}
      />
      <NotesList
        category={activeTab}
        onRegisterMarkdownExport={registerMarkdownExport}
        onRegisterMarkdownImport={registerMarkdownImport}
      />
    </Box>
  );
}
