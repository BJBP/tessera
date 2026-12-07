/**
 * The `notes` module: a fixed page (`/notes`) with the signed-in user's notes. It has no block.
 * Its id, version and category are copied in modules/notes/module.json; a test checks that both agree.
 */
import type { ModuleManifest } from '../../core/types';
import NotesPage from './NotesPage';

export const notes: ModuleManifest = {
  id: 'notes',
  name: 'notes.name',
  description: 'notes.description',
  version: '0.1.0',
  category: 'operation',
  enabledByDefault: true,
  blocks: [],
  pages: [
    {
      id: 'notes',
      path: '/notes',
      title: 'notes.title',
      icon: 'notes',
      Component: NotesPage,
    },
  ],
};
