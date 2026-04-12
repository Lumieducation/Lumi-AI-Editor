import * as React from 'react';

import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';

import { sendMessage } from 'src/state/chat/thunks';
import { useSelector, useDispatch } from 'src/state';
import { selectApiToken } from 'src/state/lumi-editor';

import { metadata } from './constants';
import { ChatPanel } from './components/chat-panel';
import { EditorHeader } from './components/editor-header';
import { EditorCanvas } from './components/editor-canvas';
import { PreviewCanvas } from './components/preview-canvas';

// ----------------------------------------------------------------------

const PANEL_WIDTH = 420;

function EditorPage() {
  const dispatch = useDispatch();
  const apiToken = useSelector(selectApiToken);

  const [showEditor, setShowEditor] = React.useState(false);
  const [showCanvas, setShowCanvas] = React.useState(false);

  const startGuidedCreation = () => {
    if (!apiToken.trim()) return;
    dispatch(sendMessage('Hilf mir bitte ein Arbeitsblatt zu erstellen.', 'user'));
  };

  return (
    <>
      <title>{metadata.title}</title>

      <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <EditorHeader
          showEditor={showEditor}
          showCanvas={showCanvas}
          onToggleEditor={() => setShowEditor((v) => !v)}
          onToggleCanvas={() => setShowCanvas((v) => !v)}
        />

        <Box sx={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
          {/* Left: Editor panel */}
          {showEditor && (
            <>
              <Box
                sx={{
                  width: PANEL_WIDTH,
                  flexShrink: 0,
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <EditorCanvas onStartGuidedCreation={startGuidedCreation} />
              </Box>
              <Divider orientation="vertical" flexItem />
            </>
          )}

          {/* Center: AI Chat (always visible) */}
          <Box sx={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
            <ChatPanel onStartGuidedCreation={startGuidedCreation} />
          </Box>

          {/* Right: Preview / output canvas */}
          {showCanvas && (
            <>
              <Divider orientation="vertical" flexItem />
              <Box
                sx={{
                  width: PANEL_WIDTH,
                  flexShrink: 0,
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <PreviewCanvas />
              </Box>
            </>
          )}
        </Box>
      </Box>
    </>
  );
}

export default function Page() {
  return <EditorPage />;
}
