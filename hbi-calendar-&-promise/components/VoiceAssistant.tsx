
import React, { useState } from 'react';
import { Mic, Loader2, StopCircle } from 'lucide-react';
import { processVoiceCommand } from '../services/geminiService';

interface VoiceAssistantProps {
  onCommand: (intent: any) => void;
}

const VoiceAssistant: React.FC<VoiceAssistantProps> = ({ onCommand }) => {
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcript, setTranscript] = useState('');

  const startListening = () => {
    // Basic check for browser support
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Voice recognition is not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.continuous = false;
    
    recognition.onstart = () => {
      setIsListening(true);
      setTranscript('');
    };

    recognition.onresult = (event: any) => {
      const text = event.results[0][0].transcript;
      setTranscript(text);
      handleCommandProcessing(text);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.onerror = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  const handleCommandProcessing = async (text: string) => {
    setIsProcessing(true);
    const result = await processVoiceCommand(text);
    setIsProcessing(false);
    
    if (result.intent !== 'UNKNOWN') {
      onCommand(result);
    } else {
      alert(`Could not understand command: "${text}"`);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-2">
      {transcript && (
         <div className="bg-darkbrown text-ivory p-3 rounded-xl rounded-tr-none shadow-lg max-w-[200px] text-xs">
            "{transcript}"
         </div>
      )}
      
      <button
        onClick={isListening ? () => {} : startListening}
        disabled={isProcessing}
        className={`p-4 rounded-full shadow-retro transition-all flex items-center justify-center
          ${isListening ? 'bg-red-600 animate-pulse' : 'bg-maroon hover:bg-darkbrown'}
          ${isProcessing ? 'cursor-wait opacity-80' : ''}
        `}
      >
        {isProcessing ? (
           <Loader2 className="text-ivory animate-spin" size={24} />
        ) : isListening ? (
           <div className="w-6 h-6 flex items-center justify-center">
             <div className="w-2 h-2 bg-white rounded-full animate-ping absolute"></div>
             <StopCircle className="text-white relative z-10" size={24} />
           </div>
        ) : (
           <Mic className="text-ivory" size={24} />
        )}
      </button>
    </div>
  );
};

export default VoiceAssistant;
