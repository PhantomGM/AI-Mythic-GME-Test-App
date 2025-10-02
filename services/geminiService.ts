
import { GoogleGenAI, Type } from "@google/genai";
import { GameSettings, Thread, Character } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const getShortenedJournal = (journal: string) => journal.slice(-1500);

const getSettingsContext = (settings: GameSettings) => {
    return `The game's genre is ${settings.genres.join(', ') || 'not set'}. The GM tone should be ${settings.gmTone}. The gameplay focus is on ${settings.gameplayFocus.join(', ') || 'not set'}. The player has set the following content limits: Lines (do not include): "${settings.lines || 'None'}". Veils (fade to black on): "${settings.veils || 'None'}".`;
};

const callGemini = async (prompt: string): Promise<string> => {
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });
        return response.text.trim();
    } catch (error) {
        console.error("Gemini API call failed:", error);
        return `Error: Could not connect to the AI. ${(error as Error).message}`;
    }
};

const callGeminiJson = async <T,>(prompt: string, schema: any): Promise<T> => {
     try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: schema,
            }
        });

        const jsonText = response.text.trim();
        return JSON.parse(jsonText) as T;
    } catch (error) {
        console.error("Gemini API JSON call failed:", error);
        throw new Error(`AI failed to return valid JSON. ${(error as Error).message}`);
    }
}

// Specific API functions
export const getPCDescription = (name: string): Promise<string> => {
    const prompt = `In a solo RPG, the player's character is named "${name}". Write a brief, one-sentence description for this character.`;
    return callGemini(prompt);
};

export const getElaboratedListItem = async (type: 'thread' | 'character' | 'skill' | 'inventory', name: string): Promise<{ name: string; description: string }> => {
    const prompt = `In a solo RPG, a player is adding a new ${type} called "${name}". Briefly elaborate on this in a single, compelling sentence to add more flavor. Respond in the format "Name - Elaboration".`;
    const result = await callGemini(prompt);
    const parts = result.split(' - ');
    return { name: parts[0] || name, description: parts[1] || '' };
};

export const getSceneSuggestion = (params: { pcName: string, threads: Thread[], characters: Character[], journal: string, settings: GameSettings }): Promise<string> => {
    const { pcName, threads, characters, journal, settings } = params;
    const prompt = `Given the following context for a solo RPG session starring the Player Character "${pcName}", suggest an exciting and logical next scene in one or two sentences. ${getSettingsContext(settings)}\nCurrent Threads: ${threads.map(t => t.name).join(', ') || 'None'}\nCurrent NPCs: ${characters.map(c => c.name).join(', ') || 'None'}\nRecent Events: "${getShortenedJournal(journal)}"\n\nSuggest a compelling scene setup:`;
    return callGemini(prompt);
};

interface SceneNarrativeResponse {
    narrative: string;
    new_thread_suggestion?: string;
    new_npc_suggestion?: string;
}

const sceneNarrativeSchema = {
    type: Type.OBJECT,
    properties: {
        narrative: { type: Type.STRING, description: "The one-paragraph story outcome." },
        new_thread_suggestion: { type: Type.STRING, description: "A potential new thread based on the narrative, or an empty string." },
        new_npc_suggestion: { type: Type.STRING, description: "A potential new NPC name from the narrative, or an empty string." }
    },
    required: ["narrative"],
};

export const getSceneNarrative = (params: any): Promise<SceneNarrativeResponse> => {
    const { pcName, journal, settings, ...sceneParams } = params;
    let prompt = `You are the Game Master in a solo RPG starring "${pcName}". ${getSettingsContext(settings)} Keep in mind the recent story context: "${getShortenedJournal(journal)}".\n`;

    switch (sceneParams.type) {
        case 'expected':
            prompt += `The expected scene is: "${sceneParams.expected}". Write a compelling, one-paragraph narrative introduction for this scene.`;
            break;
        case 'interrupt':
            prompt += `The player expected the scene to be: "${sceneParams.expected}". However, an Interrupt Scene occurred. This new scene is a random event with the Focus "${sceneParams.focus}" and the Meaning "${sceneParams.meaning}". Write a compelling, one-paragraph narrative introduction for this new, unexpected scene.`;
            break;
        case 'altered':
            prompt += `The expected scene was: "${sceneParams.expected}". This has been altered. The specific alteration is: "${sceneParams.adjustment}". Rewrite the scene description in one or two compelling sentences incorporating this change.`;
            break;
        case 'fate':
            prompt += `The player asked "${sceneParams.userInput}". The dice roll resulted in a firm "${sceneParams.answer}". Now, write the narrative outcome as the GM. Do not take any actions for the player character.`;
            break;
    }
    
    prompt += `\nAfter writing the narrative, analyze it for any newly introduced, actionable goals (Threads) or distinct, named characters (NPCs). Respond with the requested JSON object.`;

    return callGeminiJson<SceneNarrativeResponse>(prompt, sceneNarrativeSchema);
};


interface ChatResponse {
    is_fate_question: boolean;
    determined_odds?: string;
    narrative?: string;
    new_thread_suggestion?: string;
    new_npc_suggestion?: string;
}

const chatResponseSchema = {
  type: Type.OBJECT,
  properties: {
    is_fate_question: { type: Type.BOOLEAN },
    determined_odds: { type: Type.STRING, description: "Odds like 'Likely', '50/50', etc. Only if is_fate_question is true." },
    narrative: { type: Type.STRING, description: "GM response. Only if is_fate_question is false." },
    new_thread_suggestion: { type: Type.STRING, description: "Suggested new thread. Only if is_fate_question is false." },
    new_npc_suggestion: { type: Type.STRING, description: "Suggested new NPC. Only if is_fate_question is false." }
  },
  required: ["is_fate_question"]
};

export const getChatResponse = (params: { userInput: string, pcName: string, chaosFactor: number, threads: Thread[], characters: Character[], journal: string, settings: GameSettings }): Promise<ChatResponse> => {
    const { userInput, pcName, chaosFactor, threads, characters, journal, settings } = params;
    const prompt = `You are the Game Master for a solo role-playing game using the Mythic GME system. ${getSettingsContext(settings)} The player's character is "${pcName}". The current Chaos Factor is ${chaosFactor}. The active story threads are: ${threads.map(t => t.name).join(', ') || 'None'}. The known NPCs are: ${characters.map(c => c.name).join(', ') || 'None'}.
    
    Here is the recent game log:\n${getShortenedJournal(journal)}

    The player has just said or done the following: "${userInput}"

    Your first task is to determine if the user's input is a Yes/No Fate Question. If it is, you must determine the odds based on the context. If it's not a Fate Question, you will just narrate the outcome, never taking actions for the Player Character.
    
    Respond with a JSON object. If it IS a Fate Question, set is_fate_question to true and determined_odds. If it is NOT a Fate Question, set is_fate_question to false and provide the narrative and suggestions.`;

    return callGeminiJson<ChatResponse>(prompt, chatResponseSchema);
};

export const getEventInterpretation = (params: { pcName: string, focus: string, meaning: string, journal: string, settings: GameSettings }): Promise<string> => {
    const { pcName, focus, meaning, journal, settings } = params;
    const prompt = `In a solo RPG starring "${pcName}", a random event occurred. The focus is "${focus}" and the meaning is "${meaning}". ${getSettingsContext(settings)} Based on the recent story context ("${getShortenedJournal(journal)}"), write a short, creative, one-paragraph description of what happens. Be evocative and concise.`;
    return callGemini(prompt);
};
