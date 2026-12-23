'use client';

import { IconButton } from '@chakra-ui/react';
import { Download, LogOut, Upload, UserRound } from 'lucide-react';
import Link from 'next/link';
import type { User } from 'firebase/auth';
import {
  MenuRoot,
  MenuTrigger,
  MenuContent,
  MenuItem,
  MenuSeparator,
} from '@/components/ui/menu';
import { Avatar } from '@/components/ui/avatar';
import { ColorModeMenuGroup } from '@/components/ColorModeSwitcher';

export function AppHeaderUserMenu({
  user,
  onExportMarkdown,
  onImportMarkdown,
  onSignOut,
}: {
  user: User | null;
  onExportMarkdown?: () => void;
  onImportMarkdown?: () => void;
  onSignOut: () => void;
}) {
  return (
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
          <MenuItem value="export-md" onClick={onExportMarkdown} fontSize="sm">
            <Download size={16} />
            Vie Markdown
          </MenuItem>
        )}
        {onImportMarkdown && (
          <MenuItem value="import-md" onClick={onImportMarkdown} fontSize="sm">
            <Upload size={16} />
            Tuo Markdown
          </MenuItem>
        )}
        <MenuItem value="account" asChild fontSize="sm">
          <Link href="/tili">
            <UserRound size={16} />
            Tili
          </Link>
        </MenuItem>
        <MenuItem value="privacy" asChild fontSize="sm">
          <Link href="/tietosuoja">Tietosuoja</Link>
        </MenuItem>
        <MenuSeparator />
        <ColorModeMenuGroup />
        <MenuSeparator />
        <MenuItem value="sign-out" onClick={onSignOut} fontSize="sm">
          <LogOut size={16} />
          Kirjaudu ulos
        </MenuItem>
      </MenuContent>
    </MenuRoot>
  );
}
