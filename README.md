# ComiSaga - AI Comic Book Creator

> Built for the Nano Banana Hackathon by Google DeepMind on Kaggle  
> Competition: https://www.kaggle.com/competitions/banana/overview

An AI-powered web application that empowers users to create personalized comic books with AI-generated artwork and compelling storylines, powered by Google's Gemini AI suite.

---

## Overview

ComiSaga transforms your creative ideas into fully-realized comic books through an intuitive three-phase workflow: character creation, story development, and professional export. Whether you're a writer without drawing skills, an educator creating visual materials, or a hobbyist exploring storytelling, ComiSaga provides the tools to bring your narratives to life.

## Screenshots

### Homepage
The main landing page where your comic creation journey begins:

![Homepage](screenshots/Homepage%20view.jpeg)
*ComiSaga homepage with comic title and author input*

### Character Creation
Create detailed characters with AI-generated portraits and descriptions:

![Character Creation Form](screenshots/Character%20creation.jpeg)
*Character creation interface with input fields for name and description*

![Created Characters](screenshots/Created%20characters.jpeg)
*Two characters generated with AI - Goliath and Athena with their unique portraits*

### Story Panel Creation
Build your comic narrative panel by panel:

![Cover Page Panel Editor](screenshots/Cover%20page%20creation%20panel.jpeg)
*Story panel creation interface where you design your comic book cover and subsequent panels*

## Key Features

### Character Creation
- Generate consistent, detailed character descriptions using Gemini 2.5 Flash
- Create high-quality character portraits with Imagen 4.0 (1:1 aspect ratio)
- Edit and regenerate characters at any point in your workflow
- Support for multiple characters with consistent visual representation throughout the comic
- Character reference system ensures visual consistency across all panels

### Story Panel Generation
- Intuitive panel-by-panel narrative building interface
- First panel automatically designated as comic book cover
- AI-powered script generation breaking down user prompts into:
  - Scene descriptions (setting and environment)
  - Action descriptions (character movements and moments)
  - Dialogue (character speech with automatic grammar correction)
- Character-consistent artwork generation using multimodal AI
- Flexible panel management:
  - Drag-and-drop reordering
  - Individual panel regeneration
  - Image editing via natural language prompts
  - Panel deletion with 5-second undo window
- AI story suggestions based on narrative context

### Interactive Dialogue System
- Ten distinct speech bubble styles for varied storytelling:
  - Speech (standard dialogue)
  - Thought (internal monologue)
  - Scream (emphasis and shouting)
  - Whisper (quiet speech)
  - Radio (electronic/device communication)
  - Narration (story captions)
  - Weak (fading or distant speech)
  - Internal (inner thoughts)
  - Robotic (mechanical speech)
  - Flashback (memory sequences)
- Comprehensive bubble manipulation:
  - Drag to reposition anywhere on panel
  - Resize with minimum constraints (80x50px)
  - Rotate freely (360-degree control)
  - Adjustable tail positioning with automatic geometry
- Real-time contenteditable text editing with spell-check
- Plain text paste enforcement to maintain formatting consistency

### Professional PDF Export
- High-quality PDF generation using jsPDF and html2canvas
- Dedicated cover page layout featuring title, author, and cover artwork
- Content pages with 2x2 grid layout (four panels per page)
- Automatic pagination for comics of any length
- Standard comic book dimensions (800x1066px pages)
- 2x scale rendering for crisp, print-ready output
- Speech bubbles rendered as vector overlays
- Sanitized filename generation from comic title

## Technology Stack

**Frontend Framework**
- React 19.1.1 with TypeScript 5.8.2
- Vite 6.2.0 (build tool and dev server)

**AI Services**
- Google Gemini API (@google/genai 1.17.0)
  - gemini-2.5-flash for text generation
  - imagen-4.0-generate-001 for character portraits
  - gemini-2.5-flash-image-preview for panel artwork

**Styling & UI**
- TailwindCSS (via CDN)
- Google Fonts (Bangers, Lato)
- Custom CSS for speech bubble variants

**Export & Utilities**
- jsPDF 3.0.2 for PDF generation
- html2canvas 1.4.1 for page rendering

---

## Setup Instructions

### Prerequisites

- Node.js version 18 or higher
- npm or yarn package manager
- Google Gemini API key (obtain from Google AI Studio)

### Installation Steps

1. **Clone or download the repository**

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure API credentials**
   
   Open the `.env.local` file in the project root and replace the placeholder with your actual Gemini API key:
   ```env
   GEMINI_API_KEY=your_actual_api_key_here
   ```
   
   Note: Get your API key from https://aistudio.google.com/apikey

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Access the application**
   
   Open your browser and navigate to the URL displayed in the terminal (typically http://localhost:5173)

### Production Build

To build the application for production deployment:

```bash
npm run build
```

To preview the production build locally:

```bash
npm run preview
```

The built files will be in the `dist` directory, ready for deployment to any static hosting service.

## Project Architecture

```
ComiSaga/
├── components/
│   ├── CharacterCreator.tsx    # Character creation and management interface
│   ├── StoryBoard.tsx           # Panel creation, editing, and reordering
│   ├── DialogueEditor.tsx       # Contenteditable text input component
│   ├── ExportView.tsx           # PDF preview and generation
│   └── LoadingSpinner.tsx       # Reusable loading indicator
├── services/
│   └── geminiService.ts         # Gemini API integration layer
│       ├── generateCharacterDescription()
│       ├── generateCharacterPortrait()
│       ├── generatePanelText()
│       ├── generateComicPanelImage()
│       ├── editComicPanelImage()
│       └── getStorySuggestions()
├── App.tsx                      # Main application state machine
├── types.ts                     # TypeScript interfaces and enums
├── index.css                    # Global styles and speech bubble designs
├── index.tsx                    # Application entry point
├── index.html                   # HTML template
├── vite.config.ts               # Vite build configuration
├── tsconfig.json                # TypeScript compiler configuration
└── package.json                 # Project dependencies and scripts
```

## User Workflow

### Phase 1: Character Setup
1. Enter your comic book title and author name
2. Create characters by providing:
   - Character name
   - Brief description or personality traits
3. AI generates detailed physical descriptions
4. AI creates consistent character portraits
5. Edit or regenerate characters as needed
6. Proceed to story creation when satisfied

### Phase 2: Story Development
1. Describe your first panel (becomes the cover)
2. For each subsequent panel, provide:
   - Scene setting
   - Character actions
   - Dialogue (optional)
3. AI generates structured script and artwork
4. Customize speech bubbles:
   - Select appropriate bubble style
   - Position and resize bubbles
   - Adjust tail pointing direction
5. Use AI suggestions for narrative continuity
6. Reorder panels via drag-and-drop if needed
7. Regenerate or edit specific panels

### Phase 3: Export
1. Review all panels in export preview
2. Verify cover page appearance
3. Generate high-quality PDF
4. Download your completed comic book

## AI Model Integration

ComiSaga uses three distinct AI models, each optimized for specific tasks:

### Text Generation: gemini-2.5-flash
Used for all text-based AI operations:
- Character description enrichment from user prompts
- Script structuring (breaking down prompts into scene/action/dialogue)
- Story continuation suggestions based on narrative context
- Dialogue grammar correction and refinement

### Image Generation: imagen-4.0-generate-001
Used exclusively for **character portrait creation**:
- Generates initial character portraits during character setup
- 1:1 aspect ratio for consistency
- Single-image generation per request
- Specialized for high-quality portrait generation

### Multimodal Image Generation: gemini-2.5-flash-image-preview
Used for **all comic panel artwork**:
- Comic panel image generation with character consistency
- Accepts both text prompts and reference images (multimodal input)
- Character reference images ensure visual consistency across panels
- Panel image editing based on natural language prompts
- No text or speech bubble rendering (bubbles added separately in post-processing)

**Why Two Different Image Models?**
- **imagen-4.0** excels at creating standalone character portraits with high detail and quality
- **gemini-2.5-flash-image-preview** is designed for multimodal tasks, allowing it to reference character portraits while generating story panels, ensuring characters look the same throughout the comic

## Contributing

This project was developed for the Nano Banana Hackathon. Contributions, suggestions, and feedback are welcome.

## License

Created with Google AI Studio and submitted for the Nano Banana Hackathon on Kaggle.
