import * as React from 'react';
import RecordRTC from 'recordrtc';

import { buildApiErrorMessage, extractTechnicalFromResponse } from 'src/utils/api-error';

// ----------------------------------------------------------------------

type UseSpeechOptions = {
  apiToken: string;
  apiEndpoint: string;
  transcriptionLanguage: string;
  /** Called with the final transcript (and optional audio blob URL in mock mode). */
  onTranscript: (text: string, audioUrl?: string) => void;
  /** Called when transcription fails with a user-facing error message and optional audio URL. */
  onError?: (message: string, audioUrl?: string) => void;
};

type UseSpeechReturn = {
  isListening: boolean;
  isTranscribing: boolean;
  isSpeaking: boolean;
  speakingId: string | null;
  audioLevel: number; // 0–1, live mic level while recording
  sttSupported: boolean;
  ttsSupported: boolean;
  startListening: () => void;
  stopListening: () => void;
  speak: (text: string, id: string) => void;
  stopSpeaking: () => void;
};

// ----------------------------------------------------------------------

/** Derive Whisper endpoint from the configured chat endpoint.
 *  e.g. https://api.openai.com/v1/chat/completions → https://api.openai.com/v1/audio/transcriptions */
function getWhisperEndpoint(chatEndpoint: string): string {
  try {
    const url = new URL(chatEndpoint);
    const parts = url.pathname.split('/');
    const v1Index = parts.indexOf('v1');
    if (v1Index !== -1) {
      url.pathname = [...parts.slice(0, v1Index + 1), 'audio', 'transcriptions'].join('/');
    } else {
      url.pathname = '/v1/audio/transcriptions';
    }
    return url.toString();
  } catch {
    return 'https://api.openai.com/v1/audio/transcriptions';
  }
}

const sttSupported =
  typeof window !== 'undefined' &&
  typeof (navigator as any).mediaDevices?.getUserMedia === 'function' &&
  typeof MediaRecorder !== 'undefined';

const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

// ----------------------------------------------------------------------

export function useSpeech({
  apiToken,
  apiEndpoint,
  transcriptionLanguage,
  onTranscript,
  onError,
}: UseSpeechOptions): UseSpeechReturn {
  const [isListening, setIsListening] = React.useState(false);
  const [isTranscribing, setIsTranscribing] = React.useState(false);
  const [isSpeaking, setIsSpeaking] = React.useState(false);
  const [speakingId, setSpeakingId] = React.useState<string | null>(null);
  const [audioLevel, setAudioLevel] = React.useState(0);

  const recorderRef = React.useRef<RecordRTC | null>(null);
  // Stream, AudioContext and analyser are kept alive between recordings to avoid re-acquisition delay.
  const streamRef = React.useRef<MediaStream | null>(null);
  const audioCtxRef = React.useRef<AudioContext | null>(null);
  const analyserRef = React.useRef<AnalyserNode | null>(null);
  const analyserBufRef = React.useRef<Uint8Array<ArrayBuffer> | null>(null);
  const analyserRafRef = React.useRef<number | null>(null);
  const onTranscriptRef = React.useRef(onTranscript);
  const onErrorRef = React.useRef(onError);
  const apiTokenRef = React.useRef(apiToken);
  const apiEndpointRef = React.useRef(apiEndpoint);
  const transcriptionLanguageRef = React.useRef(transcriptionLanguage);

  React.useLayoutEffect(() => {
    onTranscriptRef.current = onTranscript;
    onErrorRef.current = onError;
    apiTokenRef.current = apiToken;
    apiEndpointRef.current = apiEndpoint;
    transcriptionLanguageRef.current = transcriptionLanguage;
  }, [onTranscript, onError, apiToken, apiEndpoint, transcriptionLanguage]);

  /** Acquire mic stream + set up AudioContext/analyser. No-op if already done. */
  const ensureStream = React.useCallback(async (): Promise<boolean> => {
    if (streamRef.current) return true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;
      analyserBufRef.current = new Uint8Array(analyser.frequencyBinCount);
      return true;
    } catch (err) {
      console.error('[useSpeech] Microphone access denied:', err);
      return false;
    }
  }, []);

  const startVUMeter = React.useCallback(() => {
    const analyser = analyserRef.current;
    const buf = analyserBufRef.current;
    if (!analyser || !buf) return;
    const tick = () => {
      analyser.getByteFrequencyData(buf);
      const avg = buf.reduce((a, b) => a + b, 0) / buf.length;
      setAudioLevel(avg / 128);
      analyserRafRef.current = requestAnimationFrame(tick);
    };
    analyserRafRef.current = requestAnimationFrame(tick);
  }, []);

  const stopVUMeter = React.useCallback(() => {
    if (analyserRafRef.current !== null) {
      cancelAnimationFrame(analyserRafRef.current);
      analyserRafRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  const startListening = React.useCallback(async () => {
    if (!sttSupported) return;
    if (recorderRef.current) return; // already recording

    const ok = await ensureStream();
    if (!ok || !streamRef.current) return;

    const recorder = new RecordRTC(streamRef.current, {
      type: 'audio',
      mimeType: 'audio/webm',
      recorderType: RecordRTC.MediaStreamRecorder,
    });

    recorder.startRecording();
    recorderRef.current = recorder;
    startVUMeter();
    setIsListening(true);
  }, [ensureStream, startVUMeter]);

  const stopListening = React.useCallback(() => {
    const recorder = recorderRef.current;
    if (!recorder) return;

    // Nullify immediately so re-clicks are safe
    recorderRef.current = null;
    stopVUMeter();
    setIsListening(false);
    setIsTranscribing(true);

    // Safety: if stopRecording callback never fires (e.g. recorder wasn't fully started),
    // reset isTranscribing after 15s so the button doesn't stay stuck.
    const transcribingTimeout = setTimeout(() => setIsTranscribing(false), 15_000);

    recorder.stopRecording(async () => {
      clearTimeout(transcribingTimeout);
      let audioUrl: string | undefined;
      try {
        // Mock mode: skip Whisper API and return a canned transcript
        if (import.meta.env.VITE_MOCK_CHAT === 'true') {
          await new Promise((r) => setTimeout(r, 300));
          const blob = recorder.getBlob();
          audioUrl = URL.createObjectURL(blob);
          onTranscriptRef.current('[Mock-Transkript] Testnachricht per Sprache', audioUrl);
          return;
        }

        const blob = recorder.getBlob();
        audioUrl = URL.createObjectURL(blob);
        const ext = blob.type.includes('ogg') ? 'ogg' : 'webm';

        const formData = new FormData();
        formData.append('file', blob, `recording.${ext}`);
        formData.append('model', 'whisper-1');
        formData.append(
          'language',
          transcriptionLanguageRef.current || navigator.language.split('-')[0]
        );

        const whisperEndpoint = getWhisperEndpoint(apiEndpointRef.current);
        const response = await fetch(whisperEndpoint, {
          method: 'POST',
          headers: { Authorization: `Bearer ${apiTokenRef.current}` },
          body: formData,
        });

        if (!response.ok) {
          const technical = await extractTechnicalFromResponse(response);
          console.error('Whisper API error:', response.status, technical);
          onErrorRef.current?.(buildApiErrorMessage(response.status, technical), audioUrl);
          return;
        }

        const data = await response.json();
        const transcript: string = data.text?.trim() ?? '';
        if (transcript) onTranscriptRef.current(transcript, audioUrl);
      } catch (err) {
        console.error('Whisper transcription failed:', err);
        onErrorRef.current?.('Spracherkennung fehlgeschlagen. Bitte versuche es erneut.', audioUrl);
      } finally {
        setIsTranscribing(false);
        recorder.destroy();
      }
    });
  }, [stopVUMeter]);

  const speak = React.useCallback((text: string, id: string) => {
    if (!ttsSupported) return;
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = navigator.language;

    utterance.onstart = () => {
      setIsSpeaking(true);
      setSpeakingId(id);
    };
    utterance.onend = () => {
      setIsSpeaking(false);
      setSpeakingId(null);
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      setSpeakingId(null);
    };

    window.speechSynthesis.speak(utterance);
  }, []);

  const stopSpeaking = React.useCallback(() => {
    if (!ttsSupported) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setSpeakingId(null);
  }, []);

  // Cleanup on unmount
  React.useEffect(
    () => () => {
      if (recorderRef.current) {
        recorderRef.current.stopRecording(() => recorderRef.current?.destroy());
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
      audioCtxRef.current?.close();
      if (ttsSupported) window.speechSynthesis.cancel();
    },
    []
  );

  return {
    isListening,
    isTranscribing,
    isSpeaking,
    speakingId,
    audioLevel,
    sttSupported,
    ttsSupported,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  };
}
