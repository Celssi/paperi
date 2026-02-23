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
      await signInWithGoogle();
      toaster.success({
        title: 'Onnistui',
        description: 'Kirjautuminen onnistui.',
      });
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
    <Container maxW="md" py={20}>
      <VStack gap={8} align="center">
        <Box textAlign="center">
          <Heading size="2xl" mb={4}>
            Paperi
          </Heading>
          <Text fontSize="lg" color="gray.600">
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
            borderWidth={2}
            _hover={{
              bg: 'gray.50',
              borderColor: 'gray.300',
            }}
          >
            <FcGoogle />
            Kirjaudu Google-tilillä
          </Button>

          <Text fontSize="sm" color="gray.500" textAlign="center" mt={4}>
            Tämä sovellus on saatavilla vain valtuutetuille käyttäjille.
          </Text>
        </Box>
      </VStack>
    </Container>
  );
}
