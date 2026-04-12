import * as React from 'react';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';

import { sendMessage } from 'src/state/chat/thunks';
import { useSelector, useDispatch } from 'src/state';
import { buildSystemPrompt } from 'src/state/chat/prompts';
import { chatReadAloudToggled } from 'src/state/chat/actions';
import { CHAT_SYSTEM_PROMPT_CHANGED } from 'src/state/chat/action-types';
import { onboardingCompleted } from 'src/state/onboarding/onboardingSlice';
import { selectIsOnboardingMode } from 'src/state/onboarding/onboardingSelectors';
import {
  generateText,
  generateQuestion,
} from 'src/state/lumi-editor/lumiEditorThunks';
import {
  selectChatLoading,
  selectChatMessages,
  selectReadAloudEnabled,
  selectCustomSystemPrompt,
} from 'src/state/chat/selectors';
import {
  selectTitle,
  selectProvider,
  selectApiToken,
  providerChanged,
  apiTokenChanged,
  selectHasContent,
  selectApiEndpoint,
  apiEndpointChanged,
  createContentHelper,
  selectOrderedContent,
  worksheetContentsSet,
  worksheetTitleChanged,
  worksheetContentAdded,
  worksheetContentUpdated,
  worksheetContentDeleted,
  worksheetContentDuplicated,
} from 'src/state/lumi-editor';

import { useMenus } from './hooks/use-menus';
import { useSpeech } from './hooks/use-speech';
import { metadata, drawerWidth } from './constants';
import { useDragDrop } from './hooks/use-drag-drop';
import { CommandMenu } from './components/command-menu';
import { ContentMenu } from './components/content-menu';
import { useFocusState } from './hooks/use-focus-state';
import { EditorHeader } from './components/editor-header';
import { EditorCanvas } from './components/editor-canvas';
import { AIChatHandle } from './components/ai-chat-handle';
import { AIChatDrawer } from './components/ai-chat-drawer';
import { TurnIntoMenu } from './components/turn-into-menu';
import { OnboardingChat } from './components/onboarding-chat';
import { SystemPromptDialog } from './components/system-prompt-dialog';
import { generateH5PPackage, downloadH5PPackage } from '../../utils/h5p-generator';

import type { ContentType, CommandOption, GeneratingSkeleton } from './types';

// ----------------------------------------------------------------------

function EditorPage() {
  const dispatch = useDispatch();

  // Redux state (data only)
  const provider = useSelector(selectProvider);
  const apiEndpoint = useSelector(selectApiEndpoint);
  const apiToken = useSelector(selectApiToken);
  const title = useSelector(selectTitle);
  const content = useSelector(selectOrderedContent);
  const hasContent = useSelector(selectHasContent);
  const chatMessages = useSelector(selectChatMessages);
  const customSystemPrompt = useSelector(selectCustomSystemPrompt);
  const readAloudEnabled = useSelector(selectReadAloudEnabled);
  const isOnboardingMode = useSelector(selectIsOnboardingMode);

  // Auto-transition out of onboarding when the AI creates worksheet content
  React.useEffect(() => {
    if (isOnboardingMode && content.length > 0) {
      dispatch(onboardingCompleted());
    }
  }, [isOnboardingMode, content.length, dispatch]);

  // Local UI state - System Prompt Dialog
  const [systemPromptDialogOpen, setSystemPromptDialogOpen] = React.useState(false);

  // Local UI state - Chat
  const [chatDrawerOpen, setChatDrawerOpen] = React.useState(false);
  const [chatInput, setChatInput] = React.useState('');
  const chatLoading = useSelector(selectChatLoading);
  const chatMessagesEndRef = React.useRef<HTMLDivElement>(null);

  // Speech (STT + TTS)
  const speech = useSpeech({
    onTranscript: (text) => setChatInput(text),
  });

  // Auto-read the latest assistant message when read-aloud is enabled
  const lastMessageRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (!readAloudEnabled) return;
    const last = chatMessages[chatMessages.length - 1];
    if (!last || last.role !== 'assistant') return;
    if (last.id === lastMessageRef.current) return;
    lastMessageRef.current = last.id;
    // Strip suggestion markers before speaking
    const text = last.content.replace(/\[VORSCHLÄGE:.*?\]/s, '').trim();
    speech.speak(text, last.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatMessages, readAloudEnabled]);

  // Local UI state - Snackbar
  const [snackbar, setSnackbar] = React.useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'info';
  }>({
    open: false,
    message: '',
    severity: 'success',
  });

  // Local UI state - Download
  const [downloadLoading, setDownloadLoading] = React.useState(false);

  // Local UI state - Generating skeletons
  const [generatingSkeletons, setGeneratingSkeletons] = React.useState<GeneratingSkeleton[]>([]);

  // Hooks for transient UI state
  const menus = useMenus();
  const focusState = useFocusState();
  const dragDrop = useDragDrop(content, (newContent) =>
    dispatch(worksheetContentsSet(newContent))
  );

  // Auto-scroll chat
  React.useEffect(() => {
    chatMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // Download handler
  const handleDownload = async () => {
    setDownloadLoading(true);
    try {
      setSnackbar({ open: true, message: 'H5P-Paket wird vorbereitet...', severity: 'info' });
      const h5pBlob = await generateH5PPackage(title, content);
      downloadH5PPackage(h5pBlob, title.trim() || 'interactive-book');
      setSnackbar({ open: true, message: 'H5P-Paket erfolgreich heruntergeladen!', severity: 'success' });
    } catch (error) {
      setSnackbar({
        open: true,
        message: `Fehler beim Erstellen des H5P-Pakets: ${error instanceof Error ? error.message : 'Unbekannter Fehler'}`,
        severity: 'error',
      });
    } finally {
      setDownloadLoading(false);
    }
  };

  // AI generation helpers
  const handleGenerateQuestion = async (
    mode: 'create' | 'addBelow' | 'transform',
    targetContentId: string | null
  ) => {
    if (!apiToken.trim()) {
      setSnackbar({ open: true, message: 'Bitte geben Sie einen API-Token ein', severity: 'error' });
      return;
    }
    const skeletonId = `skeleton-${Date.now()}`;
    setGeneratingSkeletons((prev) => [
      ...prev,
      { id: skeletonId, type: 'multiple-choice', mode, targetContentId },
    ]);
    try {
      const result = await dispatch(generateQuestion({ mode, targetContentId })).unwrap();

      if (mode === 'create') {
        dispatch(worksheetContentAdded({ content: result, index: 0 }));
      } else if (mode === 'addBelow' && targetContentId) {
        const targetIndex = content.findIndex((c) => c.id === targetContentId);
        dispatch(worksheetContentAdded({ content: result, index: targetIndex + 1 }));
      } else if (mode === 'transform' && targetContentId) {
        dispatch(
          worksheetContentsSet(
            content.map((item) =>
              item.id === targetContentId ? { ...result, id: targetContentId } : item
            )
          )
        );
      }
      setSnackbar({
        open: true,
        message: mode === 'transform' ? 'Inhalt erfolgreich umgewandelt' : 'Frage erfolgreich generiert',
        severity: 'success',
      });
    } catch (error) {
      setSnackbar({
        open: true,
        message: error instanceof Error ? error.message : 'Fehler beim Generieren der Frage',
        severity: 'error',
      });
    } finally {
      setGeneratingSkeletons((prev) => prev.filter((s) => s.id !== skeletonId));
    }
  };

  const handleGenerateText = async (
    mode: 'create' | 'addBelow' | 'transform',
    targetContentId: string | null
  ) => {
    if (!apiToken.trim()) {
      setSnackbar({ open: true, message: 'Bitte geben Sie einen API-Token ein', severity: 'error' });
      return;
    }
    const skeletonId = `skeleton-${Date.now()}`;
    setGeneratingSkeletons((prev) => [
      ...prev,
      { id: skeletonId, type: 'text', mode, targetContentId },
    ]);
    try {
      const result = await dispatch(generateText({ mode, targetContentId })).unwrap();

      if (mode === 'create') {
        dispatch(worksheetContentAdded({ content: result, index: 0 }));
      } else if (mode === 'addBelow' && targetContentId) {
        const targetIndex = content.findIndex((c) => c.id === targetContentId);
        dispatch(worksheetContentAdded({ content: result, index: targetIndex + 1 }));
      } else if (mode === 'transform' && targetContentId) {
        dispatch(
          worksheetContentsSet(
            content.map((item) =>
              item.id === targetContentId ? { ...result, id: targetContentId } : item
            )
          )
        );
      }
      setSnackbar({
        open: true,
        message: mode === 'transform' ? 'Inhalt erfolgreich umgewandelt' : 'Text erfolgreich generiert',
        severity: 'success',
      });
    } catch (error) {
      setSnackbar({
        open: true,
        message: error instanceof Error ? error.message : 'Fehler beim Generieren des Textes',
        severity: 'error',
      });
    } finally {
      setGeneratingSkeletons((prev) => prev.filter((s) => s.id !== skeletonId));
    }
  };

  // Chat handlers
  const startGuidedCreation = () => {
    if (!apiToken.trim()) {
      setSnackbar({ open: true, message: 'Bitte geben Sie Ihren API-Token ein', severity: 'error' });
      return;
    }
    setChatDrawerOpen(true);
    dispatch(sendMessage('Hilf mir bitte ein Arbeitsblatt zu erstellen.', 'user'));
  };

  const handleSendChatMessage = () => {
    if (!apiToken.trim() || !chatInput.trim()) return;
    const userInput = chatInput;
    setChatInput('');
    dispatch(sendMessage(userInput, 'user'));
  };

  // Command menu handlers
  const handleCommandSelect = (option: CommandOption) => {
    if (menus.commandMenu.contentId === null) return;
    if (menus.commandMenu.mode === 'addBelow') {
      const newContent = createContentHelper(option.contentType);
      const currentIndex = content.findIndex((c) => c.id === menus.commandMenu.contentId);
      dispatch(worksheetContentAdded({ content: newContent, index: currentIndex + 1 }));
    }
    menus.setCommandMenu({ anchor: null, contentId: null, mode: 'transform' });
  };

  const handleWelcomeContentCreate = (option: CommandOption) => {
    if (!title || title.trim() === '') return;
    const newContent = createContentHelper(option.contentType);
    dispatch(worksheetContentsSet([newContent]));
  };

  const handleTurnInto = (contentId: string, targetType: ContentType) => {
    const newContent = createContentHelper(targetType);
    dispatch(
      worksheetContentsSet(
        content.map((item) => (item.id === contentId ? { ...newContent, id: contentId } : item))
      )
    );
    menus.setContentMenu({ anchor: null, contentId: null });
    menus.setTurnIntoMenuAnchor(null);
  };

  const handleAITurnInto = (contentId: string, targetType: ContentType) => {
    if (targetType === 'multiple-choice') {
      handleGenerateQuestion('transform', contentId);
    } else if (targetType === 'text') {
      handleGenerateText('transform', contentId);
    }
    menus.setContentMenu({ anchor: null, contentId: null });
    menus.setTurnIntoMenuAnchor(null);
  };

  const sharedChatProps = {
    apiToken,
    chatMessages,
    chatInput,
    chatLoading,
    chatMessagesEndRef,
    readAloudEnabled,
    isListening: speech.isListening,
    isSpeaking: speech.isSpeaking,
    speakingMessageId: speech.speakingId,
    sttSupported: speech.sttSupported,
    ttsSupported: speech.ttsSupported,
    onChatInputChange: setChatInput,
    onSendMessage: handleSendChatMessage,
    onSuggestionClick: (text: string) => dispatch(sendMessage(text, 'user')),
    onReadAloudToggle: () => dispatch(chatReadAloudToggled()),
    onMicClick: () => {
      if (speech.isListening) {
        speech.stopListening();
      } else {
        speech.startListening();
      }
    },
    onSpeakMessage: speech.speak,
    onStopSpeaking: speech.stopSpeaking,
  };

  const headerProps = {
    provider,
    apiEndpoint,
    apiToken,
    hasCustomSystemPrompt: customSystemPrompt !== null,
    downloadLoading,
    hasContent,
    onProviderChange: (newProvider: typeof provider) => dispatch(providerChanged(newProvider)),
    onEndpointChange: (endpoint: string) => dispatch(apiEndpointChanged(endpoint)),
    onTokenChange: (token: string) => dispatch(apiTokenChanged(token)),
    onSystemPromptEdit: () => setSystemPromptDialogOpen(true),
    onDownload: handleDownload,
  };

  return (
    <>
      <title>{metadata.title}</title>

      {isOnboardingMode ? (
        /* ── Onboarding mode: chat centered, editor hidden ── */
        <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
          <EditorHeader {...headerProps} />
          <OnboardingChat
            {...sharedChatProps}
            onSkipToEditor={() => dispatch(onboardingCompleted())}
          />
        </Box>
      ) : (
        /* ── Normal editor mode ── */
        <>
          {/* Main Content Area */}
          <Box
            sx={{
              minHeight: '100vh',
              pr: chatDrawerOpen ? `${drawerWidth}px` : 0,
              transition: (theme) =>
                theme.transitions.create('padding-right', {
                  easing: theme.transitions.easing.sharp,
                  duration: theme.transitions.duration.leavingScreen,
                }),
            }}
          >
            {/* Header */}
            <EditorHeader {...headerProps} />

            {/* Editor Canvas */}
            <EditorCanvas
              title={title}
              content={content}
              generatingSkeletons={generatingSkeletons}
              focusedTextId={focusState.focusedTextId}
              focusedMCQId={focusState.focusedMCQId}
              mcqTextValue={focusState.mcqTextValue}
              dropTargetId={dragDrop.dropTargetId}
              dropPosition={dragDrop.dropPosition}
              onTitleChange={(newTitle) => dispatch(worksheetTitleChanged(newTitle))}
              onContentUpdate={(id, updates) => dispatch(worksheetContentUpdated({ id, updates }))}
              onDeleteContent={(id) => dispatch(worksheetContentDeleted(id))}
              onAddBelowClick={(e, contentId) =>
                menus.setCommandMenu({ anchor: e.currentTarget, contentId, mode: 'addBelow' })
              }
              onContentMenuClick={(e, contentId) =>
                menus.setContentMenu({ anchor: e.currentTarget, contentId })
              }
              onDragStart={dragDrop.handleDragStart}
              onDragEnd={() => dragDrop.setDragId(null)}
              onDragOver={dragDrop.handleDragOver}
              onDrop={dragDrop.handleDrop}
              onTextFocus={focusState.setFocusedTextId}
              onTextBlur={() => focusState.setFocusedTextId(null)}
              onMCQFocus={(id, textValue) => {
                focusState.setFocusedMCQId(id);
                focusState.setMcqTextValue(textValue);
              }}
              onMCQBlur={() => focusState.setFocusedMCQId(null)}
              onMCQTextChange={focusState.setMcqTextValue}
              onStartGuidedCreation={startGuidedCreation}
              onWelcomeContentCreate={handleWelcomeContentCreate}
              onOpenAiQuestionDialog={() => handleGenerateQuestion('create', null)}
              onOpenAiTextDialog={() => handleGenerateText('create', null)}
            />

            {/* AI Chat Handle */}
            {!chatDrawerOpen && <AIChatHandle onClick={() => setChatDrawerOpen(true)} />}
          </Box>

          {/* AI Chat Drawer */}
          <AIChatDrawer
            {...sharedChatProps}
            open={chatDrawerOpen}
            onClose={() => setChatDrawerOpen(false)}
            onStartGuidedCreation={startGuidedCreation}
          />
        </>
      )}

      {/* Command Menu */}
      <CommandMenu
        menuState={menus.commandMenu}
        onClose={() => menus.setCommandMenu({ anchor: null, contentId: null, mode: 'transform' })}
        onSelect={handleCommandSelect}
        onAIButtonClick={(contentType, contentId) => {
          const mode = menus.commandMenu.mode === 'transform' ? 'transform' : 'addBelow';
          if (contentType === 'multiple-choice') {
            handleGenerateQuestion(mode, contentId);
          } else if (contentType === 'text') {
            handleGenerateText(mode, contentId);
          }
          menus.setCommandMenu({ anchor: null, contentId: null, mode: 'transform' });
        }}
      />

      {/* Content Menu */}
      <ContentMenu
        menuState={menus.contentMenu}
        onClose={() => menus.setContentMenu({ anchor: null, contentId: null })}
        onDuplicate={() => {
          if (menus.contentMenu.contentId) {
            dispatch(worksheetContentDuplicated(menus.contentMenu.contentId));
          }
          menus.setContentMenu({ anchor: null, contentId: null });
        }}
        onTurnIntoHover={(e) => menus.setTurnIntoMenuAnchor(e.currentTarget)}
        onTurnIntoClick={(e) => menus.setTurnIntoMenuAnchor(e.currentTarget)}
      />

      {/* Turn Into Submenu */}
      <TurnIntoMenu
        anchorEl={menus.turnIntoMenuAnchor}
        onClose={() => menus.setTurnIntoMenuAnchor(null)}
        onMouseLeave={() => menus.setTurnIntoMenuAnchor(null)}
        onSelect={(contentType) => {
          if (menus.contentMenu.contentId) handleTurnInto(menus.contentMenu.contentId, contentType);
        }}
        onAITransform={(contentType) => {
          if (menus.contentMenu.contentId) handleAITurnInto(menus.contentMenu.contentId, contentType);
        }}
      />

      {/* System Prompt Dialog */}
      <SystemPromptDialog
        open={systemPromptDialogOpen}
        customPrompt={customSystemPrompt}
        defaultPrompt={buildSystemPrompt(title, content)}
        onClose={() => setSystemPromptDialogOpen(false)}
        onSave={(prompt) => dispatch({ type: CHAT_SYSTEM_PROMPT_CHANGED, payload: prompt })}
      />

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
}

export default function Page() {
  return <EditorPage />;
}
