'use client';

import {
  Box,
  Button,
  Container,
  Heading,
  Text,
  VStack,
} from '@chakra-ui/react';
import Image from 'next/image';
import { useState } from 'react';
import { LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion';
import { useAuth } from '@/context/AuthContext';
import { FcGoogle } from 'react-icons/fc';
import { Alert } from '@/components/ui/alert';
import { toaster } from '@/components/ui/toaster-instance';
import Link from 'next/link';

export default function LoginPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { signInWithGoogle } = useAuth();
  const prefersReducedMotion = useReducedMotion();

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const signedIn = await signInWithGoogle();
      if (signedIn) {
        toaster.success({
          title: 'Onnistui',
          description: 'Kirjautuminen onnistui.',
        });
      }
    } catch (error: any) {
      const errorMessage =
        error.message || 'Kirjautuminen epäonnistui. Yritä uudelleen.';
      setError(errorMessage);
      toaster.error({
        title: 'Virhe',
        description: errorMessage,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Box
      minH="100vh"
      bg={{
        base: 'linear-gradient(165deg, #faf9f6 0%, #f3f1eb 45%, #eef1e8 100%)',
        _dark: 'linear-gradient(165deg, #161b21 0%, #1e252d 45%, #1c2420 100%)',
      }}
    >
      <Container
        as="main"
        maxW="md"
        py={{ base: 12, md: 20 }}
        px={{ base: 3, md: 6 }}
      >
        <LazyMotion features={domAnimation} strict>
          <m.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
            transition={
              prefersReducedMotion
                ? undefined
                : { duration: 0.35, ease: [0.22, 1, 0.36, 1] }
            }
          >
            <VStack gap={8} align="center">
              <Box textAlign="center">
                <Box asChild mx="auto" mb={5} borderRadius="22%" boxShadow="sm">
                  <Image
                    priority
                    src="/icons/icon-192x192.png"
                    width={96}
                    height={96}
                    alt="Paperi-siili"
                  />
                </Box>
                <Heading
                  as="h1"
                  size="2xl"
                  mb={4}
                  color="fg.inkStrong"
                  letterSpacing="-0.02em"
                >
                  Paperi
                </Heading>
                <Text fontSize="lg" color="fg.ink">
                  Yhteiset muistiinpanot, listat ja tehtävät
                </Text>
              </Box>

              <Box w="full" maxW="sm">
                {error && (
                  <Alert
                    status="error"
                    mb={4}
                    borderRadius="md"
                    title={error}
                  />
                )}

                <Button
                  w="full"
                  size="lg"
                  onClick={handleGoogleSignIn}
                  loading={isLoading}
                  loadingText="Kirjaudutaan sisään..."
                  variant="outline"
                  colorPalette="ink"
                  borderWidth={2}
                  borderColor="border.ink"
                  _hover={{
                    bg: 'bg.subtle',
                    borderColor: 'ink.400',
                  }}
                >
                  <FcGoogle />
                  Kirjaudu Google-tilillä
                </Button>

                <Text fontSize="sm" color="fg.ink" textAlign="center" mt={4}>
                  Tämä sovellus on saatavilla vain valtuutetuille käyttäjille.
                </Text>
                <Text fontSize="sm" color="fg.ink" textAlign="center" mt={2}>
                  <Link href="/tietosuoja">Tietosuoja</Link>
                </Text>
              </Box>
            </VStack>
          </m.div>
        </LazyMotion>
      </Container>
    </Box>
  );
}
