# 🏛️ AI Debate Arena

**A real-time, multi-agent AI debating platform where LLMs argue, fact-check, and judge complex topics.**

The AI Debate Arena is an advanced Full-Stack application demonstrating complex LLM orchestration. Instead of a simple chatbot interface, this project spins up multiple specialized AI personas that interact with each other in real-time, streamed directly to a responsive Next.js frontend over WebSockets.

## 🌟 Features
- **Multi-Agent Orchestration:** Uses specialized LLM personas (Pro Debater, Against Debater, Fact-Checker, and Judge) that sequentially build upon each other's outputs.
- **Real-Time Streaming:** Arguments are streamed live via WebSockets, creating an engaging, typing-effect UX.
- **Structured Output Parsing:** Forces the Fact-Checker and Judge agents to output strict JSON, driving dynamic UI components like True/False cards and animated score bars.
- **Amnesiac Fact-Checking (Context Optimization):** Employs strategic context window management to save tokens and prevent bias.
- **Beautiful UI/UX:** Built with Next.js, Tailwind CSS, and Framer Motion for smooth transitions, dynamic light/dark mode, and a highly polished layout.
- **Stateless Architecture:** Designed as a pure compute application without the heavy overhead of user authentication or database management.

## 🛠️ Tech Stack
- **Frontend:** Next.js (React), Tailwind CSS, Framer Motion, Lucide Icons
- **Backend:** Python, FastAPI, WebSockets
- **AI Models:** Groq (Llama 3) / Google Gemini (via `google-generativeai`)

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- Python (3.10+)
- Groq API Key (for fast LLM streaming)
- Google Gemini API Key (for structured JSON outputs)

### 1. Backend Setup
Navigate to the backend directory and install the Python dependencies:
```bash
cd backend

# (Optional) Create a virtual environment
python -m venv venv
venv\Scripts\activate  # On Windows
# source venv/bin/activate  # On Mac/Linux

pip install -r requirements.txt
```

Create a `.env` file in the `backend` directory (you can copy the `.env.sample`):
```env
GROQ_API_KEY="your_groq_api_key_here"
GOOGLE_API_KEY="your_google_api_key_here"
```

Start the FastAPI server:
```bash
python -m uvicorn main:app --reload
```
The backend will run on `http://localhost:8000`.

### 2. Frontend Setup
Open a new terminal and navigate to the frontend directory:
```bash
cd frontend

# Install dependencies
npm install

# Start the development server
npm run dev
```
The frontend will be available at `http://localhost:3000`.

## 🎮 Usage
1. Open the frontend in your browser.
2. Enter any debate topic (e.g., "Artificial Intelligence will replace software engineers by 2030").
3. Select the number of rounds (1-3).
4. Click **Start Debate** and watch the AI models argue, fact-check, and judge in real-time!
5. View past debates in the History Sidebar and download them as Markdown logs.
