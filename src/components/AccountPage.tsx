'use client';

import {
  Box,
  Button,
  Container,
  Heading,
  HStack,
  Text,
  VStack,
} from '@chakra-ui/react';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import LoginPage from '@/components/LoginPage';
import ConfirmDialog from '@/components/ConfirmDialog';
import { toaster } from '@/components/ui/toaster-instance';
import {
  deleteAccountData,
  exportVisibleNotesMarkdown,
  importNotesFromMarkdown,
} from '@/lib/accountData';

export default function AccountPage() {
  const { user, loading, isAllowedUser, signOut } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<'export' | 'import' | 'delete' | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (loading) {
    return (
      <Box minH="100vh" bg="bg.canvas" px={4} py={12}>
        <Text color="fg.ink">Ladataan tiliä...</Text>
      </Box>
    );
  }

  if (!user || !isAllowedUser(user.email)) {
    return <LoginPage />;
  }

  const email = user.email;
  if (!email) {
    return <LoginPage />;
  }

  const handleExport = async () => {
    setBusy('export');
    try {
      const count = await exportVisibleNotesMarkdown(user.uid);
      toaster.success({
        title: 'Onnistui',
        description: `${count} muistiinpanoa viety markdownina.`,
      });
    } catch (error) {
      toaster.error({
        title: 'Virhe',
        description:
          error instanceof Error
            ? error.message
            : 'Vienti epäonnistui. Yritä uudelleen.',
      });
    } finally {
      setBusy(null);
    }
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy('import');
    try {
      const markdown = await file.text();
      const count = await importNotesFromMarkdown(user.uid, markdown);
      toaster.success({
        title: 'Onnistui',
        description: `${count} muistiinpanoa tuotu.`,
      });
    } catch (error) {
      toaster.error({
        title: 'Virhe',
        description:
          error instanceof Error
            ? error.message
            : 'Tuonti epäonnistui. Tarkista tiedosto.',
      });
    } finally {
      setBusy(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDelete = async () => {
    setConfirmDelete(false);
    setBusy('delete');
    try {
      const count = await deleteAccountData(user.uid, email);
      toaster.success({
        title: 'Tili poistettu',
        description:
          count === 0
            ? 'Profiili poistettiin. Jaetut muistiinpanot, joita et luonut, säilyivät.'
            : `${count} luomaasi muistiinpanoa poistettiin. Jaetut muistiinpanot, joita et luonut, säilyivät.`,
      });
      await signOut();
    } catch (error) {
      console.error('Account delete failed:', error);
      toaster.error({
        title: 'Virhe',
        description: 'Tilin poistaminen epäonnistui. Yritä uudelleen.',
      });
    } finally {
      setBusy(null);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch {
      toaster.error({
        title: 'Virhe',
        description: 'Kirjautuminen ulos epäonnistui. Yritä uudelleen.',
      });
    }
  };

  return (
    <Box minH="100vh" bg="bg.canvas">
      <Container maxW="3xl" py={{ base: 6, md: 10 }} px={{ base: 3, md: 6 }}>
        <HStack justify="space-between" mb={8} gap={3} flexWrap="wrap">
          <Heading as="h1" size="xl" color="fg.heading">
            Tili
          </Heading>
          <Button asChild variant="outline" colorPalette="ink" minH="44px">
            <Link href="/">Takaisin muistiinpanoihin</Link>
          </Button>
        </HStack>

        <VStack align="stretch" gap={6}>
          <Box
            bg="bg.panel"
            borderWidth="1px"
            borderColor="border.paper"
            borderRadius="xl"
            p={5}
          >
            <Heading as="h2" size="md" mb={2} color="fg.heading">
              Käyttäjä
            </Heading>
            <Text color="fg.ink">{user.displayName || 'Käyttäjä'}</Text>
            <Text color="fg.ink" fontSize="sm">
              {email}
            </Text>
          </Box>

          <Box
            bg="bg.panel"
            borderWidth="1px"
            borderColor="border.paper"
            borderRadius="xl"
            p={5}
          >
            <Heading as="h2" size="md" mb={2} color="fg.heading">
              Vie tiedot
            </Heading>
            <Text color="fg.ink" mb={4}>
              Vie muistiinpanot Markdown-tiedostona ennen tilin poistoa. Vienti
              sisältää näkemäsi yksityiset ja jaetut muistiinpanot.
            </Text>
            <Button
              colorPalette="ink"
              minH="44px"
              onClick={() => void handleExport()}
              loading={busy === 'export'}
              loadingText="Viedään..."
            >
              Vie Markdown
            </Button>
          </Box>

          <Box
            bg="bg.panel"
            borderWidth="1px"
            borderColor="border.paper"
            borderRadius="xl"
            p={5}
          >
            <Heading as="h2" size="md" mb={2} color="fg.heading">
              Tuo Markdown
            </Heading>
            <Text color="fg.ink" mb={4}>
              Tuo Paperin vientitiedosto tai muu Markdown. Tuodut muistiinpanot
              tallennetaan sinun luominasi. Kuvat eivät palaudu viennistä.
            </Text>
            <input
              ref={fileInputRef}
              type="file"
              accept=".md,text/markdown,text/plain"
              hidden
              onChange={event => void handleImportFile(event.target.files?.[0])}
            />
            <Button
              variant="outline"
              colorPalette="ink"
              minH="44px"
              onClick={() => fileInputRef.current?.click()}
              loading={busy === 'import'}
              loadingText="Tuodaan..."
            >
              Valitse Markdown-tiedosto
            </Button>
          </Box>

          <Box
            bg="bg.panel"
            borderWidth="1px"
            borderColor="border.paper"
            borderRadius="xl"
            p={5}
          >
            <Heading as="h2" size="md" mb={2} color="fg.heading">
              Tietosuoja
            </Heading>
            <Text color="fg.ink" mb={4}>
              Lue, mitä tietoja Paperi tallentaa ja miten voit poistaa ne.
            </Text>
            <Button asChild variant="outline" colorPalette="ink" minH="44px">
              <Link href="/tietosuoja">Avaa tietosuojasivu</Link>
            </Button>
          </Box>

          <Box
            bg="bg.panel"
            borderWidth="1px"
            borderColor="border.paper"
            borderRadius="xl"
            p={5}
          >
            <Heading as="h2" size="md" mb={2} color="fg.heading">
              Poista tili
            </Heading>
            <Text color="fg.ink" mb={4}>
              Poisto hävittää luomasi muistiinpanot ja niihin liittyvät kuvat.
              Muiden luomat jaetut muistiinpanot jäävät. Vie tiedot ensin, jos
              haluat säilyttää kopion.
            </Text>
            <HStack gap={3} flexWrap="wrap">
              <Button
                colorPalette="red"
                minH="44px"
                onClick={() => setConfirmDelete(true)}
                loading={busy === 'delete'}
                loadingText="Poistetaan..."
              >
                Poista tili ja omat muistiinpanot
              </Button>
              <Button
                variant="ghost"
                colorPalette="ink"
                minH="44px"
                onClick={() => void handleSignOut()}
              >
                Kirjaudu ulos
              </Button>
            </HStack>
          </Box>
        </VStack>
      </Container>

      {confirmDelete && (
        <ConfirmDialog
          open
          title="Poista tili?"
          description="Luomasi muistiinpanot poistetaan pysyvästi. Jaetut muistiinpanot, joita et luonut, säilyvät. Toimintoa ei voi perua."
          confirmLabel="Poista tili"
          onClose={() => setConfirmDelete(false)}
          onConfirm={() => void handleDelete()}
        />
      )}
    </Box>
  );
}
