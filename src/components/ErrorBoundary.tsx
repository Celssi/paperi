'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Box, Button, Container, Heading, Text, VStack } from '@chakra-ui/react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <Container maxW="md" py={20}>
          <VStack gap={6} align="center" textAlign="center">
            <Heading size="lg">Jotain meni pieleen</Heading>
            <Text color="gray.600">
              Sovelluksessa tapahtui odottamaton virhe. Yritä päivittää sivu.
            </Text>
            <Button
              colorPalette="blue"
              onClick={this.handleReload}
              size="lg"
            >
              Päivitä sivu
            </Button>
          </VStack>
        </Container>
      );
    }

    return this.props.children;
  }
}
