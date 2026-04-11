'use client';

import { useEffect, useState, useCallback } from 'react';

interface KeyboardState {
  isVisible: boolean;
  height: number;
  viewportHeight: number;
}

export function useKeyboardAware() {
  const [keyboardState, setKeyboardState] = useState<KeyboardState>({
    isVisible: false,
    height: 0,
    viewportHeight: typeof window !== 'undefined' ? window.innerHeight : 0,
  });

  const updateViewport = useCallback(() => {
    if (typeof window === 'undefined') return;

    const currentHeight = window.innerHeight;
    const visualViewport = window.visualViewport;

    if (visualViewport) {
      // Use Visual Viewport API when available (modern browsers)
      const keyboardHeight = window.innerHeight - visualViewport.height;
      const isKeyboardVisible = keyboardHeight > 50; // Threshold for keyboard detection

      setKeyboardState({
        isVisible: isKeyboardVisible,
        height: keyboardHeight,
        viewportHeight: visualViewport.height,
      });
    } else {
      // Fallback for older browsers
      const initialHeight = window.screen.height;
      const currentViewportHeight = currentHeight;
      const heightDifference = initialHeight - currentViewportHeight;
      const isKeyboardVisible = heightDifference > 150; // Threshold for keyboard detection

      setKeyboardState({
        isVisible: isKeyboardVisible,
        height: heightDifference,
        viewportHeight: currentViewportHeight,
      });
    }
  }, []);

  const scrollToElement = useCallback(
    (element: HTMLElement) => {
      if (!keyboardState.isVisible) return;

      // Wait for keyboard animation to complete
      setTimeout(() => {
        const rect = element.getBoundingClientRect();
        const viewportHeight = keyboardState.viewportHeight;
        const elementBottom = rect.bottom;

        // If element is below visible area, scroll it into view
        if (elementBottom > viewportHeight - 50) {
          // 50px buffer
          element.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
          });
        }
      }, 300);
    },
    [keyboardState.isVisible, keyboardState.viewportHeight]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Defer to avoid synchronous setState in effect (see react-hooks/set-state-in-effect)
    queueMicrotask(() => {
      updateViewport();
    });

    // Listen for viewport changes
    const handleResize = () => updateViewport();
    const handleVisualViewportChange = () => updateViewport();

    window.addEventListener('resize', handleResize);

    if (window.visualViewport) {
      window.visualViewport.addEventListener(
        'resize',
        handleVisualViewportChange
      );
    }

    // iOS specific: listen for focusin/focusout events
    const handleFocusIn = (event: FocusEvent) => {
      const target = event.target as HTMLElement;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.contentEditable === 'true')
      ) {
        // Delay to allow keyboard to appear
        setTimeout(() => {
          updateViewport();
          scrollToElement(target);
        }, 300);
      }
    };

    const handleFocusOut = () => {
      // Delay to allow keyboard to disappear
      setTimeout(() => {
        updateViewport();
      }, 300);
    };

    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener(
          'resize',
          handleVisualViewportChange
        );
      }
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
    };
  }, [updateViewport, scrollToElement]);

  // Apply body class for modal behavior
  useEffect(() => {
    if (typeof document === 'undefined') return;

    if (keyboardState.isVisible) {
      document.body.classList.add('keyboard-visible');
    } else {
      document.body.classList.remove('keyboard-visible');
    }

    return () => {
      document.body.classList.remove('keyboard-visible');
    };
  }, [keyboardState.isVisible]);

  return {
    ...keyboardState,
    scrollToElement,
  };
}
