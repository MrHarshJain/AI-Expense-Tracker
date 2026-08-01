import { useState } from "react";
import { GoogleGenerativeAI } from "@google/generative-ai";

function App() {
  const [aiInput, setAiInput] = useState("");
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);

  const genAI = new GoogleGenerativeAI(
    process.env.REACT_APP_GEMINI_API_KEY
  );

  console.log("Gemini Key:", process.env.REACT_APP_GEMINI_API_KEY);

  // adding expense using AI
  const handleAddAI = async (inputText) => {
    const text = inputText || aiInput;
    if (!text) return;

    setLoading(true);

    try {
      const model = genAI.getGenerativeModel({
        model: "gemini-2.0-flash",
      });

      const today = new Date().toISOString().split("T")[0];

      const prompt = `
You are an expense extraction assistant.

Extract details in JSON format from the text: "${text}".

Include:
- title (short name of expense)
- amount (in number)
- category (like Food, Travel, etc.)
- description (short summary)
- date (use current date: ${today})

Return ONLY valid JSON.
`;

      const result = await model.generateContent(prompt);
      const response = await result.response.text();

      const match = response.match(/\{[\s\S]*\}/);
      const jsonText = match ? match[0] : "{}";

      const data = JSON.parse(jsonText);

      const newExpense = {
        title: data.title || "Unknown",
        description: data.description || data.category || "No description",
        amount: data.amount || 0,
        date: data.date || today,
      };

      setExpenses([...expenses, newExpense]);
      setAiInput("");
    } catch (error) {
      console.error("AI Error:", error);
      alert("Something went wrong while processing AI input.");
    } finally {
      setLoading(false);
    }
  };

  // voice input
  const handleVoiceInput = () => {
    if (!("webkitSpeechRecognition" in window)) {
      alert("Voice input not supported in this browser.");
      return;
    }

    const recognition = new window.webkitSpeechRecognition();

    recognition.lang = "en-IN";
    recognition.interimResults = false;
    recognition.continuous = false;

    recognition.onstart = () => setListening(true);

    recognition.onend = () => setListening(false);

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setAiInput(transcript);
      handleAddAI(transcript);
    };

    recognition.start();
  };

  return (
    <div className="p-6 max-w-md mx-auto">
      <h1 className="text-2xl font-bold mb-4 text-center">
        AI Expense Tracker (with Gemini + Voice)
      </h1>

      <div className="border p-4 rounded mb-6">
        <h2 className="text-lg font-semibold mb-2">
          Add Expense with AI or Voice
        </h2>

        <input
          className="border p-2 mb-2 w-full"
          placeholder='e.g. "100 rupees biryani" or say it aloud'
          value={aiInput}
          onChange={(e) => setAiInput(e.target.value)}
        />

        <div className="flex gap-2">
          <button
            onClick={() => handleAddAI()}
            disabled={loading}
            className={`${
              loading ? "bg-gray-400" : "bg-green-500"
            } text-white p-2 rounded w-full`}
          >
            {loading ? "Processing with AI..." : "Add with AI"}
          </button>

          <button
            onClick={handleVoiceInput}
            className={`${
              listening ? "bg-red-500" : "bg-purple-500"
            } text-white p-2 rounded w-full`}
          >
            {listening ? "Listening..." : "Speak"}
          </button>
        </div>
      </div>

      {/* rendering the list of expenses */}

      <div className="border p-4 rounded-md">
        <h2 className="text-lg font-semibold mb-2">
          Expense List
        </h2>

        {expenses.length === 0 ? (
          <p className="text-gray-500 text-sm">
            No expenses yet.
          </p>
        ) : (
          <ul>
            {expenses.map((exp, i) => (
              <li key={i} className="border-b py-2">
                <strong>{exp.title}</strong> - ₹{exp.amount} ({exp.date})
                <p className="text-sm text-gray-500">
                  {exp.description}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default App;