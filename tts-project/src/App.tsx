import React, { useState, useCallback } from 'react';

// --- Global Type Declaration for Canvas Variables ---
// This resolves the TypeScript error 'Property '__app_id' does not exist on type 'Window & typeof globalThis'.'
declare global {
    interface Window {
        __app_id?: string;
    }
}

// --- Type Definitions ---
interface Voice {
    name: string;
    value: string;
    description: string;
}

// --- Utility Functions for Audio Conversion (PCM to WAV) ---

/**
 * Converts Base64 audio data received from the API into a standard ArrayBuffer.
 * @param base64 The base64 encoded string of the PCM audio.
 * @returns The audio data as an ArrayBuffer.
 */
const base64ToArrayBuffer = (base64: string): ArrayBuffer => {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
};

/**
 * Converts raw signed 16-bit PCM audio data into a playable WAV file Blob.
 * @param pcm16 The audio data as an Int16Array.
 * @param sampleRate The sample rate (Hz) specified by the API.
 * @returns A Blob containing the WAV audio file.
 */
const pcmToWav = (pcm16: Int16Array, sampleRate: number): Blob => {
    // Calculate the size of the WAV file header (44 bytes) plus the PCM data size
    const buffer = new ArrayBuffer(44 + pcm16.length * 2);
    const view = new DataView(buffer);
    
    // Helper function to write ASCII strings to the DataView
    const writeString = (view: DataView, offset: number, string: string) => {
        for (let i = 0; i < string.length; i++) {
            view.setUint8(offset + i, string.charCodeAt(i));
        }
    };

    let offset = 0;
    
    // RIFF chunk
    writeString(view, offset, 'RIFF'); offset += 4;
    view.setUint32(offset, 36 + pcm16.length * 2, true); offset += 4; // Chunk Size (36 + data size)
    writeString(view, offset, 'WAVE'); offset += 4;
    
    // fmt chunk
    writeString(view, offset, 'fmt '); offset += 4;
    view.setUint32(offset, 16, true); offset += 4; // Sub-chunk 1 size (16 for PCM)
    view.setUint16(offset, 1, true); offset += 2; // Audio Format (1 for PCM)
    view.setUint16(offset, 1, true); offset += 2; // Number of Channels (Mono)
    view.setUint32(offset, sampleRate, true); offset += 4; // Sample Rate
    view.setUint32(offset, sampleRate * 2, true); offset += 4; // Byte Rate (SampleRate * NumChannels * BitsPerSample/8)
    view.setUint16(offset, 2, true); offset += 2; // Block Align (NumChannels * BitsPerSample/8)
    view.setUint16(offset, 16, true); offset += 2; // Bits Per Sample (16-bit)
    
    // data chunk
    writeString(view, offset, 'data'); offset += 4;
    view.setUint32(offset, pcm16.length * 2, true); offset += 4; // Sub-chunk 2 size (data size)

    // Write PCM data
    for (let i = 0; i < pcm16.length; i++, offset += 2) {
        view.setInt16(offset, pcm16[i], true);
    }
    
    return new Blob([view], { type: 'audio/wav' });
};

// --- Voice Data ---

const VOICES: Voice[] = [
    { name: "Charon", value: "Charon", description: "Informative, Clear Male" },
    { name: "Kore", value: "Kore", description: "Firm, Professional Male" },
    { name: "Puck", value: "Puck", description: "Upbeat, Energetic Female" },
    { name: "Zephyr", value: "Zephyr", description: "Bright, Friendly Female" },
];

// --- App Component ---

const App: React.FC = () => {
    // State variables with explicit TypeScript types
    const [text, setText] = useState<string>("Hello! I am an AI voice from the Gemini Text-to-Speech model. I can turn any written text into human speech.");
    const [selectedVoice, setSelectedVoice] = useState<string>(VOICES[0].value);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    /**
     * Handles playing the audio data received from the API.
     * @param audioData Base64 encoded PCM audio data.
     * @param mimeType Mime type string containing the sample rate (e.g., 'audio/L16;rate=24000').
     */
    const playAudio = useCallback(async (audioData: string, mimeType: string) => {
        try {
            // Extract the sample rate from the mimeType string
            const rateMatch = mimeType.match(/rate=(\d+)/);
            if (!rateMatch || !rateMatch[1]) {
                throw new Error("Could not determine sample rate from API response.");
            }
            const sampleRate: number = parseInt(rateMatch[1], 10);
            
            // 1. Convert base64 string to ArrayBuffer
            const pcmDataBuffer: ArrayBuffer = base64ToArrayBuffer(audioData);
            
            // 2. Convert raw PCM data to Int16Array
            const pcm16: Int16Array = new Int16Array(pcmDataBuffer);
            
            // 3. Convert PCM to WAV format Blob
            const wavBlob: Blob = pcmToWav(pcm16, sampleRate);
            
            // 4. Create a playable URL and play
            const audioUrl: string = URL.createObjectURL(wavBlob);
            const audio: HTMLAudioElement = new Audio(audioUrl);
            await audio.play();
            
            // 5. Clean up the object URL after playback stops
            audio.onended = () => {
                URL.revokeObjectURL(audioUrl);
            };

        } catch (e: unknown) {
            const errorMessage = e instanceof Error ? e.message : "An unknown error occurred during audio playback.";
            console.error("Audio playback error:", e);
            setError(`Failed to play audio: ${errorMessage}`);
        }
    }, []);

    /**
     * Calls the Gemini TTS API to synthesize speech from the current text and voice selection.
     */
    const synthesizeSpeech = useCallback(async () => {
        if (!text.trim() || isLoading) return;

        setIsLoading(true);
        setError(null);

        // Core API configuration
        // !!! IMPORTANT: If running this project locally (outside of the Canvas environment), !!!
        // !!! replace the empty string below with your actual Gemini API Key.             !!!
        const apiKey = import.meta.env.VITE_GEMINI_TTS_API_KEY;
        const apiUrl: string = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${apiKey}`;
        
        // --- API Key Check for local development ---
        // This check ensures a key is present if not running in the Canvas environment (which provides __app_id)
        if (!apiKey && !window.__app_id) {
             setIsLoading(false);
             setError("API Key missing. If running locally, please add your Gemini API Key directly into the 'apiKey' variable in App.tsx.");
             return;
        }

        const payload = {
            contents: [{ parts: [{ text }] }],
            generationConfig: {
                responseModalities: ["AUDIO"],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: selectedVoice }
                    }
                }
            },
            model: "gemini-2.5-flash-preview-tts"
        };
        
        let response: Response | null = null;
        const maxRetries: number = 5;
        for (let i = 0; i < maxRetries; i++) {
            try {
                // Fetch call with exponential backoff
                response = await fetch(apiUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                
                if (response.ok) break; 
                
                if (i < maxRetries - 1) {
                    const delay: number = Math.pow(2, i) * 1000 + Math.random() * 1000;
                    await new Promise(resolve => setTimeout(resolve, delay));
                } else {
                    throw new Error(`API failed after ${maxRetries} attempts.`);
                }
            } catch (err: unknown) {
                console.error(`Fetch attempt ${i + 1} failed:`, err);
                if (i === maxRetries - 1) throw err;
            }
        }
        
        if (!response) {
            setIsLoading(false);
            setError("Failed to get a response from the API after multiple retries.");
            return;
        }

        try {
            const result = await response.json();
            const part = result?.candidates?.[0]?.content?.parts?.[0];
            const audioData: string | undefined = part?.inlineData?.data;
            const mimeType: string | undefined = part?.inlineData?.mimeType;

            if (audioData && mimeType && mimeType.startsWith("audio/L16")) {
                playAudio(audioData, mimeType);
            } else {
                // Check for API-specific error message
                const apiErrorMessage = result?.error?.message || "Could not retrieve valid audio data from the API. Try a shorter prompt.";
                setError(apiErrorMessage);
                console.error("API Result:", result);
            }
        } catch (e: unknown) {
            const message = e instanceof Error ? e.message : "An unknown error occurred while processing the response.";
            setError(`Processing error: ${message}`);
            console.error("Processing Error:", e);
        } finally {
            setIsLoading(false);
        }
    }, [text, selectedVoice, isLoading, playAudio]);

    // --- Button Styling Logic for Visibility Fix ---
    const isTextEmpty = text.trim().length === 0;
    let buttonClasses: string;

    if (isLoading) {
        // State 1: Loading - Darker gray for clear visibility
        buttonClasses = 'bg-gray-600 text-white cursor-not-allowed';
    } else if (isTextEmpty) {
    // Disabled: Light gray background but add a border
    buttonClasses = 'bg-gray-200 text-gray-600 border border-gray-400 cursor-not-allowed';
} else {
        // State 3: Active/Ready - Primary green color
        buttonClasses = 'bg-green-600 text-white hover:bg-green-700 active:bg-green-800';
    }
    // --- End Button Styling Logic ---


    return (
        // Outer container uses grid centering.
<div className=" w-full min-h-screen bg-gradient-to-br from-indigo-50 to-green-100 flex items-center justify-center p-4 font-sans">
            <style>
                {`
                    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap');
                    body { font-family: 'Inter', sans-serif; }
                `}
            </style>
            <div className="w-full max-w-xl bg-white rounded-3xl shadow-2xl p-6 md:p-10 border-t-8 border-green-500 mx-auto">
                <h1 className="text-3xl font-bold text-gray-800 mb-6 text-center">AI Voice Synthesizer</h1>
                <p className="text-gray-600 mb-6 text-center">
                    Type any text below and choose a voice to convert it into realistic human speech using the Gemini Text-to-Speech API.
                </p>

                {/* Voice Selection Dropdown */}
                <div className="mb-6">
                    <label htmlFor="voice-select" className="block text-sm font-semibold text-gray-700 mb-2">
                        Select Voice:
                    </label>
                    <select
                        id="voice-select"
                        className="w-full p-3 border border-gray-300 rounded-xl focus:ring-green-500 focus:border-green-500 transition duration-150 shadow-sm appearance-none bg-white"
                        value={selectedVoice}
                        onChange={(e) => setSelectedVoice(e.target.value)}
                        disabled={isLoading}
                    >
                        {VOICES.map((voice: Voice) => (
                            <option key={voice.value} value={voice.value}>
                                {voice.name} ({voice.description})
                            </option>
                        ))}
                    </select>
                </div>

                {/* Text Area Input */}
                <div className="mb-6">
                    <label htmlFor="text-input" className="block text-sm font-semibold text-gray-700 mb-2">
                        Text to Speak (Max 500 characters):
                    </label>
                    <textarea
                        id="text-input"
                        className="w-full p-4 border border-gray-300 rounded-xl shadow-inner resize-none focus:ring-green-500 focus:border-green-500 transition duration-150"
                        rows={4}
                        placeholder="Enter your words here..."
                        maxLength={500}
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        disabled={isLoading}
                    />
                </div>

                {/* Submit Button & Loading/Error State */}
                <button
                    onClick={synthesizeSpeech}
                    disabled={isTextEmpty || isLoading}
                    className={`w-full py-3 px-6 rounded-xl font-bold transition duration-200 shadow-lg flex items-center justify-center ${buttonClasses}`}
                >
                    {isLoading ? (
                        <>
                            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Synthesizing Speech...
                        </>
                    ) : (
                        "Generate and Play Voice"
                    )}
                </button>

                {error && (
                    <div className="mt-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-xl text-center">
                        <p className="font-medium">Error:</p>
                        <p>{error}</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default App;
