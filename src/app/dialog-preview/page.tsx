'use client';

import { useState } from 'react';
import { Button } from '@chakra-ui/react';
import ConfirmDialog from '@/components/ConfirmDialog';

export default function DialogPreviewPage() {
  const [open, setOpen] = useState(false);

  return (
    <div style={{ padding: 24 }}>
      <Button onClick={() => setOpen(true)}>Avaa poistovahvistus</Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={() => setOpen(false)}
        title="Poista muistiinpano"
        description="Haluatko varmista poistaa tämän muistiinpanon? Toimintoa ei voi perua."
      />
    </div>
  );
}