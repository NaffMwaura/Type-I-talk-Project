# **NafZoe-Text_to_Speech 🗣️**

A fast, modern, and fully responsive Text-to-Speech (TTS) synthesizer application built with React, TypeScript, and Tailwind CSS. This app uses the Gemini Text-to-Speech API to convert typed text into natural-sounding human voices.

**✨ Features**

AI-Powered TTS: Converts any text input (up to 500 characters) into high-quality, spoken audio using Google's powerful Gemini TTS model.

Voice Selection: Allows users to choose from a variety of distinct AI voices (e.g., Charon, Kore, Puck, Zephyr) to tailor the output tone.

Fully Responsive UI: Designed with Tailwind CSS and centered using modern CSS Grid techniques, ensuring a seamless experience on both mobile devices and desktop screens.

Secure API Handling: Utilizes environment variables (.env) via Vite for secure, non-committed storage of the Gemini API Key.

Real-time Audio Playback: Instantly streams and plays the synthesized audio after generation.

**💻 Tech Stack**

Frontend Framework: React

Language: TypeScript (TSX)

Styling: Tailwind CSS

Build Tool: Vite / pnpm

API: Gemini 2.5 Flash TTS API

**🚀 Local Setup and Development**

To run this project locally, you must first set up your API key securely.

# 1. Prerequisites
You need Node.js and pnpm installed globally.

# 2. Installation
Clone the repository:

      _git clone [https://github.com/YourUsername/NafZoe-Text_to_Speech.git](https://github.com/YourUsername/NafZoe-Text_to_Speech.git)
      cd NafZoe-Text_to_Speech_



**Install dependencies:**

    _pnpm install_



# 3. API Key Configuration
Get Your Key: Obtain a Gemini API Key from Google AI Studio.

      _Create .env: In the root of your project folder, create a file named .env.
      
      Add Key: Add your API key to the file using the required Vite prefix:
      
      VITE_GEMINI_TTS_API_KEY="YOUR_ACTUAL_API_KEY_HERE"
      
      
      
      (Note: This key is ignored by Git using the .gitignore file.)
_
# 4. Run the Application
pnpm run dev



# The application will be available in your browser at the local host address provided by Vite (e.g., http://localhost:5173).

# **🌐 Deployment on Netlify**

This project is configured for seamless deployment on Netlify.

Connect your GitHub repository to Netlify.

Set the Build command to: pnpm install && pnpm run build

Set the Publish directory to: dist

_Crucially, add the environment variable in Netlify's Site Settings under Build & deploy > Environment:
_
Key: VITE_GEMINI_TTS_API_KEY

Value: [Your actual API key]
