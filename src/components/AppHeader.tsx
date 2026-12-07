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
  VStack,
  Text,
  useBreakpointValue,
  Image,
  TabsRoot,
  TabsList,
  TabsTrigger,
} from '@chakra-ui/react';
import { LogOut, Menu as MenuIcon, Download } from 'lucide-react';
import { toaster } from '@/components/ui/toaster-instance';
import { useAuth } from '@/context/AuthContext';
import { NoteCategory } from '@/types';
import {
  NOTE_SECTION_ORDER,
  NOTE_SECTIONS,
  type NoteSectionKey,
} from '@/lib/noteSections';
import {
  DrawerRoot,
  DrawerContent,
  DrawerHeader,
  DrawerBody,
  DrawerCloseTrigger,
  DrawerTitle,
} from '@/components/ui/drawer';
import {
  MenuRoot,
  MenuTrigger,
  MenuContent,
  MenuItem,
  MenuSeparator,
} from '@/components/ui/menu';
import { Avatar } from '@/components/ui/avatar';
import {
  ColorModeButtonGroup,
  ColorModeMenuGroup,
} from '@/components/ColorModeSwitcher';

const MOBILE_MENU_ID = 'paperi-mobiilivalikko';

interface AppHeaderProps {
  activeTab: NoteCategory | 'all';
  onTabChange: (tab: NoteCategory | 'all') => void;
  isInstallable?: boolean;
  onInstall?: () => void;
  onExportMarkdown?: () => void;
}

export default function AppHeader({
  activeTab,
  onTabChange,
  isInstallable,
  onInstall,
  onExportMarkdown,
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

                <MenuRoot positioning={{ placement: 'bottom-end', gutter: 8 }}>
                  <MenuTrigger asChild>
                    <IconButton
                      variant="ghost"
                      aria-label="Käyttäjävalikko"
                      size="md"
                      minH="44px"
                      minW="44px"
                      borderRadius="full"
                    >
                      <Avatar
                        size={{ base: 'md', md: 'sm' }}
                        name={user?.displayName || ''}
                        src={user?.photoURL || ''}
                      />
                    </IconButton>
                  </MenuTrigger>
                  <MenuContent zIndex="popover" minW="14rem">
                    <MenuItem value="user-info" fontSize="sm">
                      {user?.displayName || user?.email}
                    </MenuItem>
                    {onExportMarkdown && (
                      <MenuItem
                        value="export-md"
                        onClick={onExportMarkdown}
                        fontSize="sm"
                      >
                        <Download size={16} />
                        Vie Markdown
                      </MenuItem>
                    )}
                    <MenuSeparator />
                    <ColorModeMenuGroup />
                    <MenuSeparator />
                    <MenuItem
                      value="sign-out"
                      onClick={handleSignOut}
                      fontSize="sm"
                    >
                      <LogOut size={16} />
                      Kirjaudu ulos
                    </MenuItem>
                  </MenuContent>
                </MenuRoot>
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

      <DrawerRoot
        open={isOpen}
        placement="end"
        onOpenChange={e => !e.open && onClose()}
        ids={{ content: MOBILE_MENU_ID }}
      >
        <DrawerContent>
          <DrawerCloseTrigger aria-label="Sulje valikko" />
          <DrawerHeader borderBottomWidth="1px">
            <VStack align="start" gap={2}>
              <DrawerTitle fontSize="lg" fontWeight="bold">
                Valikko
              </DrawerTitle>
              <HStack gap={3}>
                <Avatar
                  size="sm"
                  name={user?.displayName || ''}
                  src={user?.photoURL || ''}
                />
                <VStack align="start" gap={0}>
                  <Text fontSize="sm" fontWeight="medium">
                    {user?.displayName || 'Käyttäjä'}
                  </Text>
                  <Text fontSize="xs" color="fg.ink">
                    {user?.email}
                  </Text>
                </VStack>
              </HStack>
            </VStack>
          </DrawerHeader>

          <DrawerBody pt={6}>
            <VStack align="start" gap={4} w="full">
              <Text
                fontSize="sm"
                fontWeight="semibold"
                color="fg.ink"
                textTransform="uppercase"
              >
                Muistiinpanot
              </Text>

              {NOTE_SECTION_ORDER.map((key: NoteSectionKey) => (
                <Button
                  key={key}
                  variant={activeTab === key ? 'solid' : 'ghost'}
                  colorPalette={activeTab === key ? 'ink' : 'gray'}
                  justifyContent="flex-start"
                  w="full"
                  onClick={() => handleTabClick(key)}
                  size="lg"
                  minH="44px"
                  aria-current={activeTab === key ? 'page' : undefined}
                >
                  {NOTE_SECTIONS[key].drawerLabel}
                </Button>
              ))}

              {onExportMarkdown && (
                <Button
                  onClick={() => {
                    onExportMarkdown();
                    onClose();
                  }}
                  w="full"
                  justifyContent="flex-start"
                  size="lg"
                  minH="44px"
                  variant="outline"
                  colorPalette="ink"
                  mt={2}
                >
                  <Download size={16} />
                  Vie Markdown
                </Button>
              )}

              {isInstallable && (
                <Button
                  onClick={() => {
                    onInstall?.();
                    onClose();
                  }}
                  w="full"
                  justifyContent="flex-start"
                  size="lg"
                  minH="44px"
                  colorPalette="ink"
                  variant="outline"
                  mt={4}
                >
                  <Download size={16} />
                  Asenna sovellus
                </Button>
              )}

              <Box borderTop="1px" borderColor="border" w="full" pt={4} mt={6}>
                <Text
                  fontSize="sm"
                  fontWeight="semibold"
                  color="fg.ink"
                  textTransform="uppercase"
                  mb={2}
                >
                  Teema
                </Text>
                <ColorModeButtonGroup />
              </Box>

              <Box borderTop="1px" borderColor="border" w="full" pt={4}>
                <Button
                  variant="ghost"
                  onClick={handleSignOut}
                  w="full"
                  justifyContent="flex-start"
                  size="lg"
                  minH="44px"
                  colorPalette="red"
                >
                  <LogOut size={16} />
                  Kirjaudu ulos
                </Button>
              </Box>
            </VStack>
          </DrawerBody>
        </DrawerContent>
      </DrawerRoot>
    </>
  );
}
