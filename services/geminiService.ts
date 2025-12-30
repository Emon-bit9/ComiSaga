import { GoogleGenAI, GenerateContentResponse, Modality, Type } from "@google/genai";
import { Character, ComicPanel } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable not set.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

export const generatePanelText = async (prompt: string, characters: Character[]): Promise<{ scene: string; action: string; dialogue: string; }> => {
    try {
        const characterDescriptions = characters.map(c => `- ${c.name}: ${c.description.substring(0, 100)}...`).join('\n');

        const fullPrompt = `You are a comic book script writer. Your task is to take a user's high-level prompt and break it down into a structured comic panel script with three parts: Scene, Action, and Dialogue.

            **Characters available in the story:**
            ${characterDescriptions}

            **User's Prompt:**
            "${prompt}"

            **Your Task:**
            Based on the user's prompt, generate the script for a single comic panel.
            1.  **Scene:** Describe the environment and setting. Be concise but evocative.
            2.  **Action:** Describe what the character(s) are doing. Focus on a single, clear moment.
            3.  **Dialogue:** Write any dialogue spoken by the characters. Prefix with the character's name (e.g., "Zane:"). If there is no dialogue, leave this field empty. **IMPORTANT: Before finalizing the dialogue, proofread it for any obvious spelling or grammatical errors from the user's prompt and correct them to ensure the final script is clean and professional.**

            The output must be a valid JSON object with keys "scene", "action", and "dialogue".`;

        // FIX: Use 'gemini-2.5-flash' for text generation and configure for reliable JSON output.
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: fullPrompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        scene: { type: Type.STRING },
                        action: { type: Type.STRING },
                        dialogue: { type: Type.STRING },
                    },
                },
            },
        });
        
        const parsed = JSON.parse(response.text);
        return {
            scene: parsed.scene || '',
            action: parsed.action || '',
            dialogue: parsed.dialogue || '',
        };
    } catch (error) {
        console.error("Error generating panel text:", error);
        throw new Error("Failed to generate panel script.");
    }
};

export const generateCharacterDescription = async (prompt: string): Promise<string> => {
  try {
    const fullPrompt = `Generate a highly detailed and evocative physical description for a comic book character based on this prompt: "${prompt}". Use rich, descriptive language, like a novelist would. Describe their hair, eyes, facial features, build, and clothing style with flair and detail. Hint at their personality through their appearance. This description is crucial for generating consistent art, so be specific. Output only the description text.`;
    // FIX: Use 'gemini-2.5-flash' for general text tasks.
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: fullPrompt,
    });
    return response.text.trim();
  } catch (error) {
    console.error("Error generating character description:", error);
    throw new Error("Failed to generate character description.");
  }
};

export const generateCharacterPortrait = async (description: string): Promise<string> => {
    try {
        const prompt = `Create a portrait of a comic book character. Style: vibrant, detailed comic art. Character description: ${description}`;
        // FIX: Use generateImages API with the correct model for image generation.
        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: prompt,
            config: {
              numberOfImages: 1,
              aspectRatio: '1:1',
            },
        });
        
        if (response.generatedImages && response.generatedImages.length > 0) {
            return response.generatedImages[0].image.imageBytes;
        }

        throw new Error("No image was generated for the character portrait.");

    } catch (error) {
        console.error("Error generating character portrait:", error);
        throw new Error("Failed to generate character portrait.");
    }
};


export const generateComicPanelImage = async (scene: string, action: string, dialogue: string, characters: Character[]): Promise<string> => {
    try {
        const characterDescriptions = characters.map(c => `**Character Name:** ${c.name}\n**Description:** ${c.description}`).join('\n---\n');
        
        const speakingCharacter = dialogue.split(':')[0].trim();
        const dialogueContextForPrompt = dialogue.trim() ? `The character speaking is ${speakingCharacter}. The dialogue is: "${dialogue}"` : 'There is no dialogue in this panel.';

        const prompt = `
**YOUR ROLE:** AI Comic Book Illustrator

**PRIMARY OBJECTIVE:** Create a single comic book panel image that is 100% visually consistent with the provided character reference images and 100% accurate to the script.

**MANDATORY RULE #1: ABSOLUTE CHARACTER CONSISTENCY**
- You have been provided with reference images for each character.
- The appearance of characters in the new panel you generate **MUST EXACTLY MATCH** their corresponding reference image.
- **DO NOT** change clothing, hair style, color, features, or body type from the reference image unless the "Action" explicitly instructs it.

**MANDATORY RULE #2: STRICT VISUAL ACCURACY TO THE SCRIPT**
- Your depiction of the scene and action MUST be based **ONLY** on the text provided in the 'SCENE BRIEF'.
- **DO NOT ADD, INVENT, or EXTRAPOLATE** any objects or details not explicitly mentioned.

**MANDATORY RULE #3: DO NOT DRAW SPEECH BUBBLES**
- **DO NOT RENDER ANY TEXT IN THE IMAGE.**
- **DO NOT DRAW ANY SPEECH BUBBLES, CAPTIONS, OR TEXT BOXES.** The dialogue will be added later as a separate layer. This is a critical instruction.

---
**CHARACTER BLUEPRINTS (Text description for context):**
${characterDescriptions}
---
**(See following images for MANDATORY visual reference)**
---

---
**SCENE BRIEF (for visual context):**
**Setting:** ${scene}
**Action:** ${action}
**Dialogue Context (for character expression and mouth position, DO NOT RENDER THIS TEXT):** ${dialogueContextForPrompt}
---

**TASK:** Generate the image now. The art style must be vibrant, detailed comic art, consistent with the reference images. **Remember, do not draw any speech bubbles or text.**
        `;
        
        const contentParts: ({ inlineData: { data: string; mimeType: string; } } | { text: string; })[] = [{ text: prompt }];

        for (const character of characters) {
            if (character.portrait) {
                contentParts.push({ text: `\n\nThis is the MANDATORY reference image for the character: ${character.name}` });
                contentParts.push({
                    inlineData: {
                        data: character.portrait,
                        mimeType: 'image/png',
                    },
                });
            }
        }

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image-preview',
            contents: {
                parts: contentParts
            },
            config: {
                responseModalities: [Modality.IMAGE, Modality.TEXT],
            },
        });

        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) {
                return part.inlineData.data;
            }
        }
        throw new Error("No image was generated for the comic panel.");
    } catch (error) {
        console.error("Error generating comic panel image:", error);
        throw new Error("Failed to generate comic panel image.");
    }
};

export const editComicPanelImage = async (
    base64Image: string, 
    mimeType: string, 
    editPrompt: string, 
    panel: ComicPanel,
    characters: Character[]
): Promise<string> => {
    try {
        const characterDescriptions = characters.map(c => `**Character Name:** ${c.name}\n**Description:** ${c.description}`).join('\n---\n');
        const dialogueContextForPrompt = panel.dialogue.trim() ? `The dialogue is: "${panel.dialogue}"` : 'There is no dialogue.';

        const prompt = `
**YOUR ROLE:** AI Comic Book Image Editor

**PRIMARY OBJECTIVE:** Modify the provided comic book panel image based on the user's request, while strictly maintaining character consistency and ensuring no text or bubbles are added.

**MANDATORY RULE #1: ABSOLUTE CHARACTER CONSISTENCY - THIS IS YOUR MOST IMPORTANT TASK**
- You have been provided with reference images for each character after this prompt.
- The appearance of characters in the edited panel **MUST EXACTLY MATCH** their corresponding reference image unless the user's edit request *explicitly and clearly* instructs you to change a character's appearance.

**MANDATORY RULE #2: DO NOT DRAW SPEECH BUBBLES**
- **DO NOT RENDER ANY TEXT IN THE IMAGE.**
- **DO NOT DRAW ANY SPEECH BUBBLES, CAPTIONS, OR TEXT BOXES.** If there is a speech bubble in the original image you are editing, you must remove it. The dialogue will be added later as a separate layer.

---
**CHARACTER BLUEPRINTS (Text description for context):**
${characterDescriptions}
---
**(See following images for MANDATORY visual reference)**
---

---
**ORIGINAL CONTEXT (for reference):**
**Setting:** ${panel.scene}
**Action:** ${panel.action}
**Dialogue Context (DO NOT RENDER THIS TEXT):** ${dialogueContextForPrompt}
---

---
**USER'S EDIT REQUEST:**
"${editPrompt}"
---

**TASK:** Apply the user's requested edit to the provided image now. The art style must remain consistent. **Remember, do not draw any speech bubbles or text.**
        `;
        
        const contentParts: ({ inlineData: { data: string; mimeType: string; } } | { text: string; })[] = [
            { inlineData: { data: base64Image, mimeType: mimeType } },
            { text: prompt }
        ];

        for (const character of characters) {
            if (character.portrait) {
                contentParts.push({ text: `\n\nThis is the MANDATORY reference image for the character: ${character.name}` });
                contentParts.push({
                    inlineData: {
                        data: character.portrait,
                        mimeType: 'image/png',
                    },
                });
            }
        }
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image-preview',
            contents: {
                parts: contentParts
            },
            config: {
                responseModalities: [Modality.IMAGE, Modality.TEXT],
            },
        });

        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) {
                return part.inlineData.data;
            }
        }
        throw new Error("No edited image was generated.");
    } catch (error) {
        console.error("Error editing comic panel image:", error);
        throw new Error("Failed to edit comic panel image.");
    }
};

export const getStorySuggestions = async (storySoFar: string): Promise<string[]> => {
    try {
        const fullPrompt = `You are a creative writing assistant for a comic book. Based on the story so far, provide three creative and compelling suggestions for what could happen next. Keep each suggestion to a single, punchy sentence.

        **Story SoFar:**
        ${storySoFar}

        **Your Task:**
        Generate three distinct plot points or actions that could follow logically from the story. The output must be a valid JSON array of strings.

        Example output:
        ["The hero discovers a hidden clue.", "A surprise villain enters the scene.", "The ground begins to shake as a new threat emerges."]`

        // FIX: Use 'gemini-2.5-flash' for text generation and configure for reliable JSON output.
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: fullPrompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.STRING,
                    },
                },
            },
        });

        const parsed = JSON.parse(response.text);
        if (Array.isArray(parsed) && parsed.every(item => typeof item === 'string')) {
            return parsed;
        }
        return [];

    } catch (error) {
        console.error("Error getting story suggestions:", error);
        // Return an empty array on failure to prevent UI from breaking.
        return [];
    }
};