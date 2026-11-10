import type { NoteCategory } from '@/types';

export type NoteSectionKey = NoteCategory | 'all';

export interface NoteSectionLabels {
  tabLabel: string;
  pageTitle: string;
  drawerLabel: string;
}

export const NOTE_SECTIONS: Record<NoteSectionKey, NoteSectionLabels> = {
  all: {
    tabLabel: 'Kaikki',
    pageTitle: 'Kaikki muistiinpanot',
    drawerLabel: 'Kaikki muistiinpanot',
  },
  shared: {
    tabLabel: 'Jaetut',
    pageTitle: 'Jaetut muistiinpanot',
    drawerLabel: 'Jaetut muistiinpanot',
  },
  private: {
    tabLabel: 'Yksityiset',
    pageTitle: 'Yksityiset muistiinpanot',
    drawerLabel: 'Yksityiset muistiinpanot',
  },
};

export const NOTE_SECTION_ORDER: NoteSectionKey[] = [
  'all',
  'shared',
  'private',
];
