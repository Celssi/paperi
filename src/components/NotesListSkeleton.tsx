'use client';

import { Box, SimpleGrid, Skeleton, SkeletonText } from '@chakra-ui/react';

const PLACEHOLDER_CARDS = ['a', 'b', 'c', 'd', 'e', 'f'];

/** Card-shaped placeholders shown while the first notes snapshot loads. */
export default function NotesListSkeleton() {
  return (
    <SimpleGrid
      columns={{ base: 1, md: 2, lg: 3 }}
      gap={6}
      aria-busy="true"
      aria-label="Ladataan muistiinpanoja"
    >
      {PLACEHOLDER_CARDS.map(key => (
        <Box
          key={key}
          bg="white"
          borderWidth="1px"
          borderColor="paper.200"
          borderRadius="xl"
          p={4}
        >
          <Skeleton height="5" width="70%" mb={3} />
          <SkeletonText noOfLines={3} gap={2} mb={4} />
          <Skeleton height="3" width="40%" />
        </Box>
      ))}
    </SimpleGrid>
  );
}
