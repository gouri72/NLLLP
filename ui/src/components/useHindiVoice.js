import { useEffect, useRef, useState } from 'react';

export default function useHindiVoice() {
  const session = useRef(null);
  const utterance = useRef(null);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [notice, setNotice] = useState('');
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const synth = window.speechSynthesis;

  function cancel() {
    const mic = session.current;
    session.current = null;
    mic?.abort();
    if (utterance.current) {
      utterance.current = null;
      synth.cancel();
    }
  }

  useEffect(() => () => cancel(), []);

  function clear() {
    cancel();
    setListening(false);
    setSpeaking(false);
    setNotice('');
  }

  function dictate(prefix, update) {
    if (session.current) {
      session.current.stop();
      return;
    }
    clear();
    try {
      const mic = new Recognition();
      session.current = mic;
      mic.lang = 'hi-IN';
      mic.continuous = true;
      mic.interimResults = true;
      mic.onresult = event => {
        if (session.current !== mic) return;
        const transcript = Array.from(event.results, result => result[0].transcript.trim()).filter(Boolean).join(' ');
        const value = [prefix.trimEnd(), transcript].filter(Boolean).join(' ');
        update(value.slice(0, 1200));
        if (value.length >= 1200) {
          setNotice('The text box has reached its 1,200-character limit.');
          mic.stop();
        }
      };
      mic.onerror = event => {
        if (session.current !== mic) return;
        const messages = {
          'not-allowed': 'Allow microphone access in your browser to dictate.',
          'audio-capture': 'Check that a microphone is connected.',
          'no-speech': 'No speech detected. Try speaking again.',
          network: 'The speech service could not connect. Check your connection and retry.',
        };
        setNotice(messages[event.error] || 'Hindi dictation is unavailable. You can still type.');
      };
      mic.onend = () => {
        if (session.current === mic) {
          session.current = null;
          setListening(false);
        }
      };
      mic.start();
      setListening(true);
    } catch {
      clear();
      setNotice('Unable to start the microphone. Check browser permissions.');
    }
  }

  function read(value) {
    if (speaking) { clear(); return; }
    clear();
    const speech = new SpeechSynthesisUtterance(value);
    speech.lang = 'hi-IN';
    const voice = synth.getVoices().find(v => /^hi(?:[-_]|$)/i.test(v.lang));
    if (voice) speech.voice = voice;
    utterance.current = speech;
    function finish(error) {
      if (utterance.current !== speech) return;
      utterance.current = null;
      setSpeaking(false);
      if (error) setNotice('Playback failed. Check that a Hindi voice is available on your device.');
    }
    speech.onend = () => finish(false);
    speech.onerror = () => finish(true);
    setSpeaking(true);
    synth.speak(speech);
  }

  return { dictate, clear, read, listening, speaking, notice,
    canDictate: Boolean(Recognition && window.isSecureContext),
    canRead: Boolean(synth && window.SpeechSynthesisUtterance) };
}
