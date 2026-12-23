'use client';

import {
  Box,
  Container,
  Flex,
  Heading,
  HStack,
  IconButton,
  Button,
  useDisclosure,
  useBreakpointValue,
  Image,
  TabsRoot,
  TabsList,
  TabsTrigger,
} from '@chakra-ui/react';
import { Menu as MenuIcon, Download } from 'lucide-react';
import { toaster } from '@/components/ui/toaster-instance';
import { useAuth } from '@/context/AuthContext';
import { NoteCategory } from '@/types';
import {
  NOTE_SECTION_ORDER,
  NOTE_SECTIONS,
  type NoteSectionKey,
} from '@/lib/noteSections';
import { AppHeaderMobileMenu } from '@/components/AppHeaderMobileMenu';
import { AppHeaderUserMenu } from '@/components/AppHeaderUserMenu';

const MOBILE_MENU_ID = 'paperi-mobiilivalikko';

interface AppHeaderProps {
  activeTab: NoteCategory | 'all';
  onTabChange: (tab: NoteCategory | 'all') => void;
  isInstallable?: boolean;
  onInstall?: () => void;
  onExportMarkdown?: () => void;
  onImportMarkdown?: () => void;
}

export default function AppHeader({
  activeTab,
  onTabChange,
  isInstallable,
  onInstall,
  onExportMarkdown,
  onImportMarkdown,
}: AppHeaderProps) {
  const { user, signOut } = useAuth();
  const { open: isOpen, onOpen, onClose } = useDisclosure();
  const isMobile = useBreakpointValue({ base: true, md: false });
  const iconSize = useBreakpointValue({ base: 24, md: 20 });

  const handleSignOut = async () => {
    try {
      await signOut();
      onClose();
    } catch (error) {
      console.error('Error signing out:', error);
      toaster.error({
        title: 'Virhe',
        description: 'Kirjautuminen ulos epäonnistui. Yritä uudelleen.',
      });
    }
  };

  const handleTabClick = (tab: NoteCategory | 'all') => {
    onTabChange(tab);
    if (isMobile) {
      onClose();
    }
  };

  return (
    <>
      <Box
        as="header"
        w="full"
        bg="bg"
        borderBottom="1px"
        borderColor="border"
        position="sticky"
        top={0}
        zIndex={100}
      >
        <Container maxW="6xl" px={{ base: 3, md: 6 }}>
          <Flex align="center" justify="space-between" py={{ base: 3, md: 4 }}>
            <HStack gap={3}>
              <Image
                src="/icons/icon-96x96.png"
                alt=""
                width="32px"
                height="32px"
                borderRadius="full"
              />
              {/* Brand, not the page heading: the list title is the h1. */}
              <Heading as="p" size={{ base: 'md', md: 'lg' }} color="fg.ink">
                Paperi
              </Heading>
            </HStack>

            {!isMobile && (
              <HStack gap={4}>
                <TabsRoot
                  value={activeTab}
                  onValueChange={details =>
                    onTabChange(details.value as NoteCategory | 'all')
                  }
                  variant="outline"
                  colorPalette="ink"
                  size="md"
                >
                  <TabsList gap={1} px={1} py={1}>
                    {NOTE_SECTION_ORDER.map((key: NoteSectionKey) => (
                      <TabsTrigger key={key} value={key} fontSize="sm" px={4}>
                        {NOTE_SECTIONS[key].tabLabel}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </TabsRoot>

                {isInstallable && (
                  <Button
                    onClick={onInstall}
                    size="md"
                    colorPalette="ink"
                    variant="outline"
                  >
                    <Download size={16} />
                    Asenna sovellus
                  </Button>
                )}

                <AppHeaderUserMenu
                  user={user}
                  onExportMarkdown={onExportMarkdown}
                  onImportMarkdown={onImportMarkdown}
                  onSignOut={handleSignOut}
                />
              </HStack>
            )}

            {isMobile && (
              <IconButton
                onClick={onOpen}
                variant="ghost"
                aria-label="Avaa valikko"
                aria-haspopup="dialog"
                aria-expanded={isOpen}
                aria-controls={MOBILE_MENU_ID}
                size="md"
                minH="44px"
                minW="44px"
                me={-1}
              >
                <MenuIcon size={iconSize} aria-hidden />
              </IconButton>
            )}
          </Flex>
        </Container>
      </Box>

      <AppHeaderMobileMenu
        open={isOpen}
        onClose={onClose}
        user={user}
        activeTab={activeTab}
        onTabClick={handleTabClick}
        isInstallable={isInstallable}
        onInstall={onInstall}
        onExportMarkdown={onExportMarkdown}
        onImportMarkdown={onImportMarkdown}
        onSignOut={handleSignOut}
        menuId={MOBILE_MENU_ID}
      />
    </>
  );
}
