import { useEffect } from 'react';

// ----------------------------------------------------------------------

function isInputFocused(): boolean {
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName.toLowerCase();
  return (
    tag === 'input' ||
    tag === 'textarea' ||
    (el as HTMLElement).getAttribute('contenteditable') === 'true'
  );
}

type EditorKeybindHandlers = {
  onFocusInput: () => void;
  onToggleRecording: () => void;
  onNewConversation: () => void;
  onToggleTheme: () => void;
  onShowKeybinds: () => void;
};

export function useEditorKeybinds({
  onFocusInput,
  onToggleRecording,
  onNewConversation,
  onToggleTheme,
  onShowKeybinds,
}: EditorKeybindHandlers) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Escape always blurs the active input
      if (e.key === 'Escape' && isInputFocused()) {
        e.preventDefault();
        (document.activeElement as HTMLElement).blur();
        return;
      }

      if (isInputFocused()) return;
      // Ignore modifier combos
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      switch (e.key.toLowerCase()) {
        case 't':
          e.preventDefault();
          onFocusInput();
          break;
        case 'a':
          e.preventDefault();
          onToggleRecording();
          break;
        case 'n':
          e.preventDefault();
          onNewConversation();
          break;
        case 'd':
          e.preventDefault();
          onToggleTheme();
          break;
        case '?':
          e.preventDefault();
          onShowKeybinds();
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onFocusInput, onToggleRecording, onNewConversation, onToggleTheme, onShowKeybinds]);
}
