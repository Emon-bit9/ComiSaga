export interface Character {
  id: string;
  name: string;
  userPrompt: string;
  description: string;
  // base64 image string
  portrait: string | null;
}

export type BubbleShape = 'speech' | 'thought' | 'scream' | 'whisper' | 'radio' | 'narration' | 'weak' | 'internal' | 'robotic' | 'flashback';

export interface BubbleTailState {
    x: number; // %
    y: number; // %
}

export interface BubbleState {
    x: number; // %
    y: number; // %
    width: number; // px
    height: number; // px
    rotation: number; // deg
    shape: BubbleShape;
    tail: BubbleTailState;
}

export interface ComicPanel {
  id: string;
  userPrompt: string; // What the user originally typed
  scene: string;      // AI-generated scene description
  action: string;     // AI-generated action description
  dialogue: string;   // AI-generated dialogue
  // base64 image string
  imageUrl: string;
  suggestions?: string[];
  bubbleState: BubbleState;
}

export enum AppState {
  CHARACTER_CREATION,
  STORY_BOARD,
  // FIX: Add EXPORT_VIEW to the AppState enum to support the export view state.
  EXPORT_VIEW,
}
