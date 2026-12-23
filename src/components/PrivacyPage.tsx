'use client';

import {
  Box,
  Button,
  Container,
  Heading,
  Text,
  VStack,
} from '@chakra-ui/react';
import Link from 'next/link';

export default function PrivacyPage() {
  return (
    <Box minH="100vh" bg="bg.canvas">
      <Container maxW="3xl" py={{ base: 6, md: 10 }} px={{ base: 3, md: 6 }}>
        <Heading as="h1" size="xl" color="fg.heading" mb={6}>
          Tietosuoja
        </Heading>
        <VStack align="stretch" gap={5} color="fg.body">
          <Text>
            Paperi on rajattu muistiinpanosovellus valtuutetuille käyttäjille.
            Kirjautuminen tapahtuu Google-tilillä.
          </Text>
          <Box>
            <Heading as="h2" size="md" mb={2} color="fg.heading">
              Mitä tietoja tallennetaan
            </Heading>
            <Text>
              Tallennamme Google-tilin perustiedot (nimi, sähköposti ja
              profiilikuva), muistiinpanojen otsikot ja sisällön, kategorian
              sekä aikaleimat. Muistiinpanojen kuvat tallennetaan Firebase
              Storageen.
            </Text>
          </Box>
          <Box>
            <Heading as="h2" size="md" mb={2} color="fg.heading">
              Jaetut muistiinpanot
            </Heading>
            <Text>
              Yksityiset muistiinpanot näkyvät vain niiden luojalle. Jaetut
              muistiinpanot näkyvät kaikille sovelluksen sallituille
              käyttäjille.
            </Text>
          </Box>
          <Box>
            <Heading as="h2" size="md" mb={2} color="fg.heading">
              Vienti ja poisto
            </Heading>
            <Text>
              Voit viedä muistiinpanot Markdown-tiedostona tilisivulta. Tilin
              poisto hävittää luomasi muistiinpanot ja niihin liittyvät kuvat.
              Muiden luomat jaetut muistiinpanot säilyvät.
            </Text>
          </Box>
          <Box>
            <Heading as="h2" size="md" mb={2} color="fg.heading">
              Palveluntarjoajat
            </Heading>
            <Text>
              Tunnistus ja tietojen tallennus käyttävät Google Firebasea. Paperi
              ei myy henkilötietoja.
            </Text>
          </Box>
        </VStack>
        <Button asChild mt={8} variant="outline" colorPalette="ink" minH="44px">
          <Link href="/">Takaisin Paperiin</Link>
        </Button>
      </Container>
    </Box>
  );
}
