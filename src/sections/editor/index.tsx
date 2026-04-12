import * as React from 'react';

import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import Typography from '@mui/material/Typography';

import { Iconify } from 'src/components/iconify';
import type { IconifyName } from 'src/components/iconify/register-icons';
import { useColorScheme } from '@mui/material/styles';

import { sendMessage } from 'src/state/chat/thunks';
import { useSelector, useDispatch } from 'src/state';
import { chatCleared } from 'src/state/chat/actions';
import { selectApiToken } from 'src/state/lumi-editor';

import { metadata } from './constants';
import { ChatPanel } from './components/chat-panel';
import type { ChatPanelHandle } from './components/chat-panel';
import { EditorHeader } from './components/editor-header';
import { EditorCanvas } from './components/editor-canvas';
import { PreviewCanvas } from './components/preview-canvas';
import { DatenschutzDialog } from './components/datenschutz-dialog';
import { KeybindsDialog } from './components/keybinds-dialog';
import { useEditorKeybinds } from './hooks/use-editor-keybinds';

// ----------------------------------------------------------------------

const PANEL_WIDTH = 420;

type DrawerTabProps = {
  label: string;
  icon: IconifyName;
  open: boolean;
  side: 'left' | 'right';
  onClick: () => void;
};

function DrawerTab({ label, icon, open, side, onClick }: DrawerTabProps) {
  return (
    <Box
      onClick={onClick}
      sx={{
        position: 'absolute',
        top: '50%',
        ...(side === 'left'
          ? { left: open ? PANEL_WIDTH : 0, transform: 'translateY(-50%)' }
          : { right: open ? PANEL_WIDTH : 0, transform: 'translateY(-50%)' }),
        zIndex: 1200,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 1,
        px: 1.25,
        py: 2.5,
        cursor: 'pointer',
        bgcolor: 'background.paper',
        border: 1,
        borderColor: 'divider',
        borderRadius: side === 'left' ? '0 6px 6px 0' : '6px 0 0 6px',
        ...(side === 'left' ? { borderLeft: 0 } : { borderRight: 0 }),
        boxShadow: 2,
        transition: (theme) =>
          theme.transitions.create(['left', 'right'], {
            easing: theme.transitions.easing.sharp,
            duration: theme.transitions.duration.leavingScreen,
          }),
        '&:hover': { bgcolor: 'action.hover' },
      }}
    >
      <Iconify icon={icon} width={22} sx={{ color: open ? 'primary.main' : 'text.secondary' }} />
      <Typography
        variant="body2"
        sx={{
          writingMode: 'vertical-rl',
          textOrientation: 'mixed',
          transform: side === 'left' ? 'rotate(180deg)' : 'none',
          color: open ? 'primary.main' : 'text.secondary',
          fontWeight: open ? 600 : 400,
          userSelect: 'none',
          lineHeight: 1,
        }}
      >
        {label}
      </Typography>
      <Iconify
        icon={
          side === 'left'
            ? open
              ? 'solar:alt-arrow-left-bold'
              : 'solar:alt-arrow-right-bold'
            : open
              ? 'solar:alt-arrow-right-bold'
              : 'solar:alt-arrow-left-bold'
        }
        width={16}
        sx={{ color: 'text.disabled' }}
      />
    </Box>
  );
}

// ----------------------------------------------------------------------

function EditorPage() {
  const dispatch = useDispatch();
  const apiToken = useSelector(selectApiToken);
  const { mode, systemMode, setMode } = useColorScheme();

  const [showEditor, setShowEditor] = React.useState(false);
  const [showCanvas, setShowCanvas] = React.useState(false);
  const [keybindsOpen, setKeybindsOpen] = React.useState(false);

  const chatPanelRef = React.useRef<ChatPanelHandle>(null);

  const startGuidedCreation = () => {
    if (!apiToken.trim()) return;
    dispatch(sendMessage('Hilf mir bitte ein Arbeitsblatt zu erstellen.', 'user'));
  };

  const isDark = (mode === 'system' ? systemMode : mode) === 'dark';

  useEditorKeybinds({
    onFocusInput: () => chatPanelRef.current?.focusInput(),
    onToggleRecording: () => chatPanelRef.current?.toggleRecording(),
    onNewConversation: () => dispatch(chatCleared()),
    onToggleTheme: () => setMode(isDark ? 'light' : 'dark'),
    onShowKeybinds: () => setKeybindsOpen((v) => !v),
  });

  return (
    <>
      <title>{metadata.title}</title>
      <DatenschutzDialog />
      <KeybindsDialog open={keybindsOpen} onClose={() => setKeybindsOpen(false)} />

      <Box component="main" sx={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <EditorHeader onShowKeybinds={() => setKeybindsOpen(true)} />

        <Box sx={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
          {/* Left drawer: Editor */}
          <Drawer
            variant="persistent"
            anchor="left"
            open={showEditor}
            sx={{
              width: showEditor ? PANEL_WIDTH : 0,
              flexShrink: 0,
              '& .MuiDrawer-paper': {
                width: PANEL_WIDTH,
                position: 'absolute',
                height: '100%',
                boxSizing: 'border-box',
              },
            }}
          >
            <EditorCanvas
              onStartGuidedCreation={startGuidedCreation}
              onClose={() => setShowEditor(false)}
            />
          </Drawer>

          {/* Pull tab: Editor */}
          <DrawerTab
            label="Editor"
            icon="solar:pen-bold"
            open={showEditor}
            side="left"
            onClick={() => setShowEditor((v) => !v)}
          />

          {/* Center: AI Chat (always visible) */}
          <Box
            sx={{
              height: '100%',
              overflow: 'hidden',
              ml: showEditor ? `${PANEL_WIDTH}px` : 0,
              mr: showCanvas ? `${PANEL_WIDTH}px` : 0,
              transition: (theme) =>
                theme.transitions.create(['margin'], {
                  easing: theme.transitions.easing.sharp,
                  duration: theme.transitions.duration.leavingScreen,
                }),
            }}
          >
            <ChatPanel ref={chatPanelRef} onStartGuidedCreation={startGuidedCreation} />
          </Box>

          {/* Pull tab: Vorschau */}
          <DrawerTab
            label="Vorschau"
            icon="solar:eye-bold"
            open={showCanvas}
            side="right"
            onClick={() => setShowCanvas((v) => !v)}
          />

          {/* Right drawer: Preview */}
          <Drawer
            variant="persistent"
            anchor="right"
            open={showCanvas}
            sx={{
              width: showCanvas ? PANEL_WIDTH : 0,
              flexShrink: 0,
              '& .MuiDrawer-paper': {
                width: PANEL_WIDTH,
                position: 'absolute',
                height: '100%',
                boxSizing: 'border-box',
              },
            }}
          >
            <PreviewCanvas onClose={() => setShowCanvas(false)} />
          </Drawer>
        </Box>
      </Box>
    </>
  );
}

export default function Page() {
  return <EditorPage />;
}
