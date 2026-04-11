'use client';

import {
  Box,
  Button,
  Container,
  Heading,
  Text,
  VStack,
} from '@chakra-ui/react';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '@/context/AuthContext';
import { FcGoogle } from 'react-icons/fc';
import { Alert } from '@/components/ui/alert';
import { toaster } from '@/components/ui/toaster';

export default function LoginPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { signInWithGoogle } = useAuth();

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
      bg="linear-gradient(165deg, #faf9f6 0%, #f3f1eb 45%, #eef1e8 100%)"
    >
      <Container maxW="md" py={20}>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          <VStack gap={8} align="center">
            <Box textAlign="center">
              <Heading
                size="2xl"
                mb={4}
                color="ink.700"
                letterSpacing="-0.02em"
              >
                Paperi
              </Heading>
              <Text fontSize="lg" color="ink.600">
                Dropbox Paperista inspiroitunut yhteistyömuistiinpano-sovellus
              </Text>
            </Box>

            <Box w="full" maxW="sm">
              {error && (
                <Alert status="error" mb={4} borderRadius="md" title={error} />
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
                borderColor="ink.200"
                _hover={{
                  bg: 'paper.100',
                  borderColor: 'ink.400',
                }}
              >
                <FcGoogle />
                Kirjaudu Google-tilillä
              </Button>

              <Text
                fontSize="sm"
                color="ink.500"
                textAlign="center"
                mt={4}
                opacity={0.85}
              >
                Tämä sovellus on saatavilla vain valtuutetuille käyttäjille.
              </Text>
            </Box>
          </VStack>
        </motion.div>
      </Container>
    </Box>
  );
}
