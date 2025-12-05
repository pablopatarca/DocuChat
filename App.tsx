import React, { useState, useRef, useEffect } from 'react';
import { Send, FileText, Trash2, StopCircle, Info, Sparkles } from 'lucide-react';
import { GenerateContentResponse } from "@google/genai";
import { FileUpload } from './components/FileUpload';
import { ChatMessage } from './components/ChatMessage';
import { Button } from './components/Button';
import { initializeChat, sendMessageStream, resetChat } from './services/geminiService';
import { Message, UploadedFile, ChatState } from './types';
import { generateId, formatFileSize } from './utils';

const App: React.FC = () => {
  const [state, setState] = useState<ChatState>({
    file: null,
    messages: [],
    isTyping: false,
  });
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [state.messages]);

  // Focus input when chat starts
  useEffect(() => {
    if (state.file && inputRef.current) {
      inputRef.current.focus();
    }
  }, [state.file]);

  const handleFileSelect = async (file: UploadedFile) => {
    try {
      // Initialize Gemini Chat with the file
      initializeChat(file);
      
      setState({
        file,
        messages: [{
          id: generateId(),
          role: 'model',
          content: `Hi! I've read **${file.name}**. \n\nI'm ready to answer your questions based on this document.`,
          timestamp: Date.now()
        }],
        isTyping: false
      });
    } catch (error) {
      console.error("Error initializing chat:", error);
      alert("Failed to initialize chat with the document.");
    }
  };

  const handleReset = () => {
    resetChat();
    setState({
      file: null,
      messages: [],
      isTyping: false
    });
    setInputValue('');
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim() || state.isTyping) return;

    const userMessage: Message = {
      id: generateId(),
      role: 'user',
      content: inputValue.trim(),
      timestamp: Date.now()
    };

    setInputValue('');
    
    // Add user message immediately
    setState(prev => ({
      ...prev,
      messages: [...prev.messages, userMessage],
      isTyping: true
    }));

    // Create a placeholder for the bot response
    const botMessageId = generateId();
    const botMessagePlaceholder: Message = {
      id: botMessageId,
      role: 'model',
      content: '', // Start empty
      timestamp: Date.now(),
      isLoading: true
    };

    setState(prev => ({
      ...prev,
      messages: [...prev.messages, botMessagePlaceholder]
    }));

    try {
      const streamResult = await sendMessageStream(userMessage.content);
      
      let fullText = '';
      
      for await (const chunk of streamResult) {
        const c = chunk as GenerateContentResponse;
        const textChunk = c.text || '';
        fullText += textChunk;
        
        // Update the specific message in state with the accumulated text
        setState(prev => ({
          ...prev,
          messages: prev.messages.map(msg => 
            msg.id === botMessageId 
              ? { ...msg, content: fullText, isLoading: false }
              : msg
          )
        }));
      }

      // Final state update to ensure "isTyping" is false
      setState(prev => ({
        ...prev,
        isTyping: false
      }));

    } catch (error) {
      console.error("Error sending message:", error);
      setState(prev => ({
        ...prev,
        isTyping: false,
        messages: prev.messages.map(msg => 
          msg.id === botMessageId 
            ? { ...msg, content: "Sorry, I encountered an error while processing your request.", isLoading: false }
            : msg
        )
      }));
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  if (!state.file) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-blue-50 flex flex-col">
        <header className="py-6 px-8 border-b border-gray-200/50 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
          <div className="max-w-7xl mx-auto flex items-center">
            <div className="bg-blue-600 p-2 rounded-lg mr-3 shadow-lg shadow-blue-600/20">
              <Sparkles className="text-white" size={24} />
            </div>
            <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-700 to-indigo-600">
              DocuChat AI
            </h1>
          </div>
        </header>

        <main className="flex-1 flex flex-col items-center justify-center p-4">
          <div className="text-center mb-10 max-w-2xl mx-auto animate-fade-in-up">
            <h2 className="text-4xl font-bold text-gray-900 mb-4 tracking-tight">
              Chat with your Documents
            </h2>
            <p className="text-lg text-gray-600 leading-relaxed">
              Upload a PDF to instantly get answers, summaries, and insights using Gemini's advanced 
              document understanding.
            </p>
          </div>
          
          <FileUpload onFileSelect={handleFileSelect} />
        </main>
        
        <footer className="py-6 text-center text-gray-400 text-sm">
          Powered by Gemini 2.5 Flash
        </footer>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex w-80 bg-white border-r border-gray-200 flex-col shadow-sm z-20">
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-center space-x-3 mb-6">
            <div className="bg-blue-600 p-2 rounded-lg shadow-lg shadow-blue-600/20">
              <Sparkles className="text-white" size={20} />
            </div>
            <span className="font-bold text-xl text-gray-800">DocuChat AI</span>
          </div>
          
          <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
            <div className="flex items-start space-x-3">
              <div className="bg-white p-2 rounded-lg shadow-sm">
                <FileText className="text-blue-600" size={24} />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-gray-900 text-sm truncate" title={state.file.name}>
                  {state.file.name}
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  {formatFileSize(state.file.size)}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 p-6">
          <div className="bg-indigo-50 rounded-xl p-4 text-sm text-indigo-900 mb-4">
            <div className="flex items-center mb-2 font-semibold">
              <Info size={16} className="mr-2" />
              Tip
            </div>
            You can ask for summaries, specific details, or explanations of complex topics found in the document.
          </div>
        </div>

        <div className="p-4 border-t border-gray-100">
          <Button 
            variant="secondary" 
            className="w-full flex items-center justify-center text-red-600 hover:bg-red-50 hover:text-red-700 hover:border-red-200"
            onClick={handleReset}
          >
            <Trash2 size={16} className="mr-2" />
            Clear & New Chat
          </Button>
        </div>
      </aside>

      {/* Main Chat Area */}
      <main className="flex-1 flex flex-col h-full relative">
        {/* Header - Mobile Only */}
        <header className="md:hidden bg-white border-b border-gray-200 p-4 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center space-x-2 overflow-hidden">
             <FileText className="text-blue-600 flex-shrink-0" size={20} />
             <span className="font-semibold text-gray-800 truncate text-sm">{state.file.name}</span>
          </div>
          <button 
            onClick={handleReset}
            className="p-2 text-gray-500 hover:bg-gray-100 rounded-full"
          >
            <Trash2 size={18} />
          </button>
        </header>

        {/* Messages List */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 scrollbar-hide">
          <div className="max-w-3xl mx-auto w-full">
            {state.messages.map((msg) => (
              <ChatMessage key={msg.id} message={msg} />
            ))}
            <div ref={messagesEndRef} className="h-4" />
          </div>
        </div>

        {/* Input Area */}
        <div className="bg-white border-t border-gray-200 p-4 md:p-6 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-20">
          <div className="max-w-3xl mx-auto relative">
            <div className="relative flex items-end bg-gray-50 border border-gray-300 rounded-2xl focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500 transition-all shadow-inner">
              <textarea
                ref={inputRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask a question about the document..."
                className="w-full bg-transparent border-none text-gray-900 placeholder-gray-500 focus:ring-0 p-4 min-h-[56px] max-h-32 resize-none py-4"
                rows={1}
                disabled={state.isTyping}
                style={{ height: '56px' }} // Initial height
              />
              <div className="p-2 pb-2">
                <button
                  onClick={handleSendMessage}
                  disabled={!inputValue.trim() || state.isTyping}
                  className={`
                    p-2.5 rounded-xl transition-all duration-200 flex items-center justify-center
                    ${!inputValue.trim() || state.isTyping
                      ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                      : 'bg-blue-600 text-white shadow-md hover:bg-blue-700 hover:scale-105 active:scale-95'}
                  `}
                >
                  {state.isTyping ? <StopCircle size={20} /> : <Send size={20} />}
                </button>
              </div>
            </div>
            <div className="text-center mt-3">
              <p className="text-xs text-gray-400">
                Gemini may display inaccurate info, including about people, so double-check its responses.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;