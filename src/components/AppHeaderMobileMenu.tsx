'use client';

import { Box, Button, HStack, Text, VStack } from '@chakra-ui/react';
import { Download, LogOut, Upload, UserRound } from 'lucide-react';
import Link from 'next/link';
import type { User } from 'firebase/auth';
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
import { Avatar } from '@/components/ui/avatar';
import { ColorModeButtonGroup } from '@/components/ColorModeSwitcher';

export function AppHeaderMobileMenu({
  open,
  onClose,
  user,
  activeTab,
  onTabClick,
  isInstallable,
  onInstall,
  onExportMarkdown,
  onImportMarkdown,
  onSignOut,
  menuId,
}: {
  open: boolean;
  onClose: () => void;
  user: User | null;
  activeTab: NoteCategory | 'all';
  onTabClick: (tab: NoteCategory | 'all') => void;
  isInstallable?: boolean;
  onInstall?: () => void;
  onExportMarkdown?: () => void;
  onImportMarkdown?: () => void;
  onSignOut: () => void;
  menuId: string;
}) {
  return (
    <DrawerRoot
      open={open}
      placement="end"
      onOpenChange={e => !e.open && onClose()}
      ids={{ content: menuId }}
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
                onClick={() => onTabClick(key)}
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

            {onImportMarkdown && (
              <Button
                onClick={() => {
                  onImportMarkdown();
                  onClose();
                }}
                w="full"
                justifyContent="flex-start"
                size="lg"
                minH="44px"
                variant="outline"
                colorPalette="ink"
              >
                <Upload size={16} />
                Tuo Markdown
              </Button>
            )}

            <Button
              asChild
              w="full"
              justifyContent="flex-start"
              size="lg"
              minH="44px"
              variant="ghost"
              colorPalette="ink"
            >
              <Link href="/tili" onClick={onClose}>
                <UserRound size={16} />
                Tili
              </Link>
            </Button>

            <Button
              asChild
              w="full"
              justifyContent="flex-start"
              size="lg"
              minH="44px"
              variant="ghost"
              colorPalette="ink"
            >
              <Link href="/tietosuoja" onClick={onClose}>
                Tietosuoja
              </Link>
            </Button>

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
                onClick={onSignOut}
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
  );
}
