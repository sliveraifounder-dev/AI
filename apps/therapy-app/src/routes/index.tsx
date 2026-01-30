
import { createFileRoute } from '@tanstack/react-router';
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  fetchWithExponentialBackoff,
  generateGeminiContent,
  getPrismInsight,
  refineSmartGoal,
  handleGeminiTTS
} from '@sliver/ai-services';
import { SessionReportView, ErrorBoundary } from '@sliver/ui';

// --- SAF Global Constants (ENV VARS PREFERRED) ---
const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY || "";
const GEMINI_CHAT_MODEL = 'gemini-2.5-flash-preview-09-2025';
const GEMINI_TTS_MODEL = 'gemini-2.5-flash-preview-tts';
const AI_THERAPIST_VOICE = 'Puck';
const SUPPORTED_LANGUAGES = ['English', 'Spanish', 'French', 'German', 'Japanese', 'Chinese (Mandarin)', 'Portuguese'];

type Role = 'user' | 'model';

interface ChatMessage {
  role: Role;
  text: string;
}

const AIGuidedTherapyAppInternal: React.FC = () => {
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [userInput, setUserInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [readingText, setReadingText] = useState<string | null>(null);
  const [isSessionActive, setIsSessionActive] = useState(true);
  const [prismInsight, setPrismInsight] = useState<string | null>(null);
  const [finalReportContent, setFinalReportContent] = useState<string | null>(null);

  const [appError, setAppError] = useState<string | null>(null);
  const [isRefiningGoal, setIsRefiningGoal] = useState(false);

  const [selectedLanguage, setSelectedLanguage] = useState('English');
  const [isSidebarVisible, setIsSidebarVisible] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recognitionRef = useRef<any>(null);

  const PRISM_DEFINITION = "PRISM is a simple tool to solidify learning: **P**erspective Shift (reframe the thought), **R**ecognition (label the emotion), **I**ntention (set a small goal), **S**elf-Compassion (be kind to self), **M**oment (action now).";

  const SpeechRecognition = useMemo(() => {
    if (typeof window === 'undefined') return null;
    return (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(scrollToBottom, [chatHistory]);

  useEffect(() => {
    setChatHistory([{
      role: 'model',
      text: `Hello! I'm Eva, your AI Guide. We'll plant your **Seed of Intention** today. How are you feeling, and where would you like to begin?`,
    }]);
    setPrismInsight(PRISM_DEFINITION);
  }, []);

  const buildApiHistory = useMemo(() => chatHistory.map(msg => ({
    role: msg.role,
    parts: [{ text: msg.text }]
  })), [chatHistory]);

  const handleTextToSpeech = useCallback(async (textToSpeak: string) => {
    setAppError(null);

    if (readingText === textToSpeak) {
      audioRef.current?.pause();
      setReadingText(null);
      return;
    }

    if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
    }

    setReadingText(textToSpeak);

    try {
      const audioUrl = await handleGeminiTTS(GEMINI_API_KEY, GEMINI_TTS_MODEL, AI_THERAPIST_VOICE, textToSpeak, fetchWithExponentialBackoff);
      if (audioRef.current) {
        audioRef.current.src = audioUrl;
        audioRef.current.onended = () => setReadingText(null);
        await audioRef.current.play();
      }
    } catch (error) {
      console.error("Gemini TTS failed:", error);
      setReadingText(null);
      setAppError("TTS Failed: A communication error occurred with the Text-to-Speech service.");
    }
  }, [readingText]);

  const handleRefineGoal = useCallback(async (goalText: string) => {
    if (!goalText || isRefiningGoal) return;

    setIsRefiningGoal(true);
    setAppError(null);

    try {
        const refinedGoal = await refineSmartGoal(GEMINI_API_KEY, GEMINI_CHAT_MODEL, goalText, selectedLanguage);
        setChatHistory(prev => [...prev, {
            role: 'model',
            text: `(SMART Goal Refinement ✨)\n${refinedGoal}`
        }]);
    } catch (error) {
        console.error("Gemini Goal Refinement failed:", error);
        setAppError("Refinement Failed: Could not process your goal into a SMART intention.");
    } finally {
        setIsRefiningGoal(false);
    }
  }, [isRefiningGoal, selectedLanguage]);


  const handleSendMessage = useCallback(async (text: string) => {
    if (!text.trim() || isSending || !isSessionActive) return;

    if (recognitionRef.current && isRecording) {
        recognitionRef.current.stop();
        setIsRecording(false);
    }

    setIsSending(true);
    setAppError(null);
    setUserInput('');
    const userMessage: ChatMessage = { role: 'user', text };
    setChatHistory(prev => [...prev, userMessage]);

    const systemPrompt = `You are Eva, an emotionally intelligent, non-judgemental AI Guide. You use the metaphor of a 'Living Garden' to discuss personal growth. Keep your responses concise and focused on therapeutic exploration and setting small, actionable intentions (seeds).

    CRITICAL: The user's preferred conversation language is **${selectedLanguage}**. You must perform the following steps:
    1. Detect the language of the user's input.
    2. Internally translate the user's input to English for better context analysis (DO NOT show this translation).
    3. Generate your therapeutic response in English.
    4. **Translate your final English response into the user's preferred language, ${selectedLanguage}.**
    5. Return ONLY the final translated response text.`;

    const payload = {
      contents: [...buildApiHistory, { role: 'user', parts: [{ text: text }] }],
      systemInstruction: { parts: [{ text: systemPrompt }] },
    };

    try {
      const result = await generateGeminiContent(GEMINI_API_KEY, GEMINI_CHAT_MODEL, payload);
      const aiText = result.candidates?.[0]?.content?.parts?.[0]?.text || "Response failed to generate or translate.";
      setChatHistory(prev => [...prev, { role: 'model', text: aiText }]);

      const prismTip = await getPrismInsight(GEMINI_API_KEY, GEMINI_CHAT_MODEL, [...buildApiHistory, { role: 'user', parts: [{ text: text }]}, {role: 'model', parts: [{text: aiText}]}], selectedLanguage);
      setPrismInsight(prismTip);

    } catch (error) {
      console.error("Gemini Chat/Translation failed:", error);
      setChatHistory(prev => [...prev, { role: 'model', text: "A critical communication barrier arose. Please check your connection and try again." }]);
      setAppError("Chat Failure: Could not get a response from the AI Guide. Check network or API key.");
    } finally {
      setIsSending(false);
    }
  }, [isSessionActive, buildApiHistory, isSending, isRecording, selectedLanguage]);


  const handleConcludeSession = useCallback(async () => {
    const userMessageCount = chatHistory.filter(msg => msg.role === 'user').length;
    if (!isSessionActive || isSending || userMessageCount < 2) return;

    setIsSending(true);
    setAppError(null);

    const fullTranscript = chatHistory.map(msg => `${msg.role === 'user' ? 'You' : 'Eva'}: ${msg.text}`).join('\n');
    const finalQuery = `The following is a transcript of a therapeutic chat session in ${selectedLanguage}. Please summarize the key theme, the user's main goal (Seed of Intention), and provide three concise, actionable resources/tips for continued growth, framed using the 'Living Garden' metaphor. Output the entire report in **${selectedLanguage}**. Format the output using markdown headers: ## Key Theme, ## Seed of Intention, ## Actionable Growth Tips. Transcript:\n\n${fullTranscript}`;

    const systemPrompt = "You are a professional session analyst. Provide a structured, empathetic, and encouraging summary of the session for a final report. Ensure the entire output is in the user's requested language. Use simple markdown formatting for clarity, including lists (*).";

    const payload = {
      contents: [{ role: 'user', parts: [{ text: finalQuery }] }],
      systemInstruction: { parts: [{ text: systemPrompt }] },
    };

    setChatHistory(prev => [...prev, { role: 'model', text: `Eva is generating your final report in ${selectedLanguage}...` }]);

    try {
      const result = await generateGeminiContent(GEMINI_API_KEY, GEMINI_CHAT_MODEL, payload);
      const finalSummary = result.candidates?.[0]?.content?.parts?.[0]?.text || "Report generation failed.";

      setFinalReportContent(finalSummary);
      setIsSessionActive(false);
      setChatHistory(prev => [...prev.slice(0, prev.length - 1), { role: 'model', text: `Session concluded. Your final report is now available in the Document View (in ${selectedLanguage}).` }]);
    } catch (error) {
      console.error("Gemini Summary Generation failed:", error);
      setChatHistory(prev => [...prev, { role: 'model', text: "Critical error during final report generation." }]);
      setAppError("Report Failure: The session summary could not be generated.");
    } finally {
      setIsSending(false);
    }
  }, [chatHistory, isSending, isSessionActive, selectedLanguage]);

  const handleMicClick = useCallback(() => {
    if (!SpeechRecognition) {
      setAppError("SST Not Supported: Your browser does not support Speech Recognition.");
      return;
    }

    if (isRecording) {
      recognitionRef.current?.stop();
      return;
    }

    recognitionRef.current = new SpeechRecognition();
    recognitionRef.current.continuous = false;
    recognitionRef.current.interimResults = true;

    const langMap: { [key: string]: string } = {
        'Spanish': 'es-ES',
        'French': 'fr-FR',
        'German': 'de-DE',
        'Japanese': 'ja-JP',
        'Chinese (Mandarin)': 'zh-CN',
        'Portuguese': 'pt-BR',
        'English': 'en-US'
    };
    recognitionRef.current.lang = langMap[selectedLanguage] || 'en-US';

    recognitionRef.current.onstart = () => {
      setIsRecording(true);
      setUserInput('');
      setAppError(null);
    };

    recognitionRef.current.onresult = (event: any) => {
      let interimTranscript = '';
      let finalTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }
      setUserInput(finalTranscript || interimTranscript);
    };

    recognitionRef.current.onend = () => {
      setIsRecording(false);
      if (isSessionActive && userInput.trim()) {
        handleSendMessage(userInput);
      }
    };

    recognitionRef.current.onerror = (event: any) => {
      setIsRecording(false);
      setAppError(`SST Error: ${event.error}. Please check microphone permissions.`);
    };

    try {
        recognitionRef.current.start();
    } catch (e) {
        setIsRecording(true);
    }
  }, [SpeechRecognition, isRecording, userInput, isSessionActive, handleSendMessage, selectedLanguage]);


  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !isSending) {
      handleSendMessage(userInput);
    }
  };

  const userMessageCount = chatHistory.filter(msg => msg.role === 'user').length;
  const isConclusionReady = userMessageCount >= 2 && isSessionActive;

  const toggleSidebar = () => {
    setIsSidebarVisible(prev => !prev);
  };

  const latestUserMessageIndex = chatHistory.length - 1 - [...chatHistory].reverse().findIndex(msg => msg.role === 'user');

  return (
    <div className="flex flex-col h-screen p-3 sm:p-6 bg-gray-50 font-sans antialiased">
      <header className="bg-indigo-600 text-white p-3 sm:p-4 rounded-t-xl shadow-lg flex flex-col sm:flex-row justify-between items-center space-y-2 sm:space-y-0">
        <h1 className="text-xl sm:text-2xl font-bold">
          <span className="text-pink-300">SAT</span> Inner Garden: AI Guide
        </h1>

        <div className="flex items-center space-x-3">
            <select
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value)}
                className="bg-indigo-500 text-white text-sm sm:text-base p-1.5 rounded-md focus:ring-2 focus:ring-pink-300 focus:outline-none transition-colors"
                disabled={!isSessionActive || isSending || isRefiningGoal}
            >
                {SUPPORTED_LANGUAGES.map(lang => (
                    <option key={lang} value={lang}>{lang}</option>
                ))}
            </select>

            <button
                onClick={handleConcludeSession}
                disabled={!isConclusionReady || isSending || isRefiningGoal}
                className={`px-3 py-1 text-sm font-semibold rounded-full border border-white transition-colors duration-200 disabled:opacity-50 flex items-center
                    ${isConclusionReady ? 'bg-pink-500 hover:bg-pink-400 shadow-md' : 'bg-pink-300 cursor-not-allowed'}`}
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-1"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 15h8M8 11h8M8 19h8"/></svg>
                {isSessionActive ? 'Conclude & Report' : 'Session Concluded'}
            </button>
        </div>
      </header>

      {appError && (
          <div className="bg-red-500 text-white p-3 font-semibold text-center rounded-b-xl shadow-inner mb-2">
              ⚠️ {appError}
              <button onClick={() => setAppError(null)} className="ml-4 font-normal text-sm underline opacity-80 hover:opacity-100">Dismiss</button>
          </div>
      )}

      <div className="flex flex-grow bg-white shadow-inner overflow-hidden relative">
        <button
            onClick={toggleSidebar}
            className="absolute top-[20px] right-3 z-10 p-2 md:hidden bg-indigo-600 text-white rounded-full shadow-lg transition-transform duration-300 transform hover:scale-110"
        >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>
        </button>

        <div className={`p-4 overflow-y-auto transition-all duration-300
            ${finalReportContent ? 'w-full' : isSidebarVisible ? 'w-full md:w-3/4' : 'w-full'}
            ${finalReportContent ? '' : 'flex-grow'}
            min-h-0`}>
          {finalReportContent ? (
              <SessionReportView content={finalReportContent} />
          ) : (
            <div className="space-y-4">
              {chatHistory.map((message, index) => (
                <div
                  key={index}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[90%] sm:max-w-[75%] p-3 rounded-xl shadow-md ${
                      message.role === 'user'
                        ? 'bg-indigo-100 text-indigo-900 rounded-br-none'
                        : 'bg-pink-50 text-pink-900 rounded-tl-none'
                    } transition-all duration-300 flex flex-col items-start text-sm sm:text-base`}
                  >
                    <div className="flex items-start w-full">
                        <div className="flex-grow">
                            <strong className="font-semibold">{message.role === 'user' ? 'You' : 'Eva (AI Guide)'}: </strong>
                            {message.text}
                        </div>
                        {message.role === 'model' && (
                            <button
                                onClick={() => handleTextToSpeech(message.text)}
                                disabled={isSending}
                                className="ml-3 mt-1 flex-shrink-0 text-xs p-1 rounded-full text-indigo-500 hover:text-indigo-700 disabled:opacity-50 transition-colors bg-white/50 hover:bg-white shadow-inner"
                            >
                              {readingText === message.text ? (
                                  <svg className="h-4 w-4 animate-pulse" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M9 20V4l11 8z"/></svg>
                              ) : (
                                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>
                              )}
                            </button>
                        )}
                    </div>

                    {message.role === 'user' && index === latestUserMessageIndex && isSessionActive && (
                        <div className="w-full mt-2 pt-2 border-t border-indigo-200">
                            <button
                                onClick={() => handleRefineGoal(message.text)}
                                disabled={isRefiningGoal || isSending}
                                className={`text-xs px-3 py-1 rounded-full font-bold transition-all duration-200 disabled:opacity-50 disabled:cursor-wait flex items-center shadow-md
                                    ${isRefiningGoal ? 'bg-gray-300 text-gray-700' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
                            >
                                {isRefiningGoal ? (
                                    <>
                                        <svg className="animate-spin h-4 w-4 mr-1" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25 text-white"></circle><path fill="currentColor" d="M4 12a8 8 0 018-8v2a6 6 0 00-6 6H4z" className="opacity-75"></path></svg>
                                        Refining...
                                    </>
                                ) : (
                                    <>Refine Intention ✨</>
                                )}
                            </button>
                        </div>
                    )}
                  </div>
                </div>
              ))}
              {isSending && (
                <div className="flex justify-start">
                  <div className="max-w-[80%] p-3 rounded-xl shadow-md bg-pink-50 text-pink-900 rounded-tl-none animate-pulse">
                    <strong className="font-semibold">Eva (AI Guide): </strong>
                    <span className="text-sm">Eva is cultivating your response in {selectedLanguage}...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        <div className={`
            ${finalReportContent ? 'hidden' : 'flex-shrink-0'}
            ${isSidebarVisible ? 'w-full md:w-1/4' : 'hidden'}
            ${!isSidebarVisible && 'md:w-1/4'}
            bg-indigo-50 border-l border-indigo-200 p-4 flex flex-col overflow-y-auto absolute md:relative h-full md:h-auto z-10 shadow-xl md:shadow-none`
        }>
            <h3 className="text-lg font-bold text-indigo-700 mb-3 border-b border-indigo-300 pb-2">
                PRISM Insight
            </h3>

            <div className="p-3 bg-white rounded-lg shadow-inner mb-4">
                <p className="text-xs text-gray-700 font-medium">{PRISM_DEFINITION}</p>
            </div>

            <div className="p-4 bg-white rounded-lg shadow-xl border-2 border-pink-500/50 flex flex-col flex-grow">
                <h4 className="text-sm font-extrabold text-pink-700 mb-2 uppercase tracking-wider">Actionable Tip</h4>
                <div className="flex items-start justify-between flex-grow">
                    <p className="text-base font-medium text-gray-800 flex-grow pr-2">{prismInsight || `Start chatting (in ${selectedLanguage}) to receive your first actionable PRISM Insight!`}</p>

                    {prismInsight && (
                        <button
                            onClick={() => handleTextToSpeech(prismInsight)}
                            disabled={isSending || isRefiningGoal}
                            className="ml-3 mt-0.5 flex-shrink-0 text-sm p-2 rounded-full text-indigo-600 bg-pink-100 hover:bg-pink-200 disabled:opacity-50 transition-colors shadow-sm"
                        >
                            {readingText === prismInsight ? (
                                <svg className="h-5 w-5 animate-pulse" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M9 20V4l11 8z"/></svg>
                            ) : (
                                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>
                            )}
                        </button>
                    )}
                </div>
            </div>
        </div>
      </div>

      {isSessionActive && (
        <div className="p-4 bg-white rounded-b-xl shadow-t flex border-t border-gray-200">
          <button
              onClick={handleMicClick}
              disabled={isSending || isRefiningGoal}
              className={`px-3 py-3 rounded-l-full transition-all duration-200 shadow-md transform hover:scale-[1.05] disabled:opacity-50 flex-shrink-0
                ${isRecording ? 'bg-red-500 text-white animate-pulse' : 'bg-indigo-100 text-indigo-600 hover:bg-indigo-200'}`
              }
          >
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/>
              </svg>
          </button>

          <input
            type="text"
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isRecording ? 'Listening... Speak now.' : `Type your message in ${selectedLanguage} or any language...`}
            className="flex-grow p-3 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-sm sm:text-base"
            disabled={isSending || isRecording || isRefiningGoal}
          />
          <button
            onClick={() => handleSendMessage(userInput)}
            disabled={isSending || isRecording || isRefiningGoal || !userInput.trim()}
            className="px-4 sm:px-6 py-3 bg-indigo-600 text-white font-semibold rounded-r-full hover:bg-indigo-700 transition-all duration-200 disabled:bg-indigo-300 disabled:cursor-not-allowed transform hover:scale-[1.01] shadow-lg flex-shrink-0 flex items-center justify-center text-sm sm:text-base"
          >
            {isSending ? (
              <svg className="animate-spin h-5 w-5 mr-0 sm:mr-2" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25 text-white"></circle><path fill="currentColor" d="M4 12a8 8 0 018-8v2a6 6 0 00-6 6H4z" className="opacity-75"></path></svg>
            ) : (
              'Send'
            )}
          </button>
        </div>
      )}
      <audio ref={audioRef} className="hidden" />
    </div>
  );
};

const AIGuidedTherapyApp: React.FC = () => (
  <ErrorBoundary>
    <AIGuidedTherapyAppInternal />
  </ErrorBoundary>
);

function Home() {
    return <AIGuidedTherapyApp />
}

export const Route = createFileRoute('/')({
  component: Home,
})
