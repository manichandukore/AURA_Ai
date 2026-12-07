import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AuraFloatingButton } from './AuraFloatingButton';
import { AuraChatWindow } from './AuraChatWindow';

/**
 * AuraAssistant - Global Floating AI Assistant Integration
 * Uses React Portal to document.body to ensure the assistant is permanently
 * anchored to the viewport (bottom-right) and immune to ancestor scroll, filters, or transforms.
 */
export const AuraAssistant: React.FC = () => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const content = (
    <>
      <AuraFloatingButton />
      <AuraChatWindow />
    </>
  );

  if (!mounted || typeof document === 'undefined') {
    return null;
  }

  return createPortal(content, document.body);
};

export default AuraAssistant;

