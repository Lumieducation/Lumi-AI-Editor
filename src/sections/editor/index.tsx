import * as React from 'react';

import Box from '@mui/material/Box';

import { sendMessage } from 'src/state/chat/thunks';
import { useSelector, useDispatch } from 'src/state';
import { selectApiToken } from 'src/state/lumi-editor';

import { metadata, drawerWidth } from './constants';
import { EditorHeader } from './components/editor-header';
import { EditorCanvas } from './components/editor-canvas';
import { AIChatHandle } from './components/ai-chat-handle';
import { AIChatDrawer } from './components/ai-chat-drawer';

// ----------------------------------------------------------------------

function EditorPage() {
  const dispatch = useDispatch();
  const apiToken = useSelector(selectApiToken);

  const [chatDrawerOpen, setChatDrawerOpen] = React.useState(false);

  const startGuidedCreation = () => {
    if (!apiToken.trim()) return;
    setChatDrawerOpen(true);
    dispatch(sendMessage('Hilf mir bitte ein Arbeitsblatt zu erstellen.', 'user'));
  };

  return (
    <>
      <title>{metadata.title}</title>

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
        <EditorHeader />
        <EditorCanvas onStartGuidedCreation={startGuidedCreation} />
        {!chatDrawerOpen && <AIChatHandle onClick={() => setChatDrawerOpen(true)} />}
      </Box>

      <AIChatDrawer
        open={chatDrawerOpen}
        onClose={() => setChatDrawerOpen(false)}
        onStartGuidedCreation={startGuidedCreation}
      />
    </>
  );
}

export default function Page() {
  return <EditorPage />;
}
