import React, { useState } from 'react';
import { AppState, Character, ComicPanel } from './types';
import { CharacterCreator } from './components/CharacterCreator';
import { StoryBoard } from './components/StoryBoard';
import { ExportView } from './components/ExportView';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.CHARACTER_CREATION);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [panels, setPanels] = useState<ComicPanel[]>([]);
  const [comicTitle, setComicTitle] = useState<string>('My Comic Adventure');
  const [author, setAuthor] = useState<string>('by Imranul Hasan Emon');

  const handleCharacterCreate = (character: Character) => {
    setCharacters(prev => [...prev, character]);
  };

  const handleCharacterUpdate = (updatedCharacter: Character) => {
    setCharacters(prev => prev.map(c => c.id === updatedCharacter.id ? updatedCharacter : c));
  };

  const handleStartStory = () => {
    if (characters.length === 0) {
      // Maybe show an error message later
      return;
    }
    setAppState(AppState.STORY_BOARD);
  };
  
  const handleExport = () => {
    setAppState(AppState.EXPORT_VIEW);
  }
  
  const handleBackToEditor = () => {
    setAppState(AppState.STORY_BOARD);
  }
  
  const handleBackToCharacters = () => {
    setAppState(AppState.CHARACTER_CREATION);
  }

  const renderContent = () => {
    switch (appState) {
      case AppState.CHARACTER_CREATION:
        return <CharacterCreator 
                  onCharacterCreate={handleCharacterCreate} 
                  onCharacterUpdate={handleCharacterUpdate}
                  onDone={handleStartStory} 
                  characters={characters}
                  comicTitle={comicTitle}
                  setComicTitle={setComicTitle}
                  author={author}
                  setAuthor={setAuthor}
                />;
      case AppState.STORY_BOARD:
        return <StoryBoard 
                  characters={characters} 
                  onExport={handleExport} 
                  panels={panels} 
                  setPanels={setPanels} 
                  onBack={handleBackToCharacters}
                  comicTitle={comicTitle}
                  setComicTitle={setComicTitle}
                />;
      case AppState.EXPORT_VIEW:
          return <ExportView 
                    panels={panels} 
                    onBack={handleBackToEditor} 
                    comicTitle={comicTitle}
                    author={author}
                  />;
      default:
        return <CharacterCreator 
                  onCharacterCreate={handleCharacterCreate} 
                  onCharacterUpdate={handleCharacterUpdate}
                  onDone={handleStartStory} 
                  characters={characters}
                  comicTitle={comicTitle}
                  setComicTitle={setComicTitle}
                  author={author}
                  setAuthor={setAuthor}
                />;
    }
  };

  return (
    <main className="min-h-screen bg-gray-900 text-white font-sans p-4 md:p-8">
      <header className="text-center mb-12">
        <h1 className="text-5xl md:text-6xl font-extrabold">
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 to-purple-500">
            ComiSaga
          </span>
        </h1>
        <p className="text-lg text-gray-400 mt-2">Your Personal AI Comic Book Generator</p>
      </header>
      <div className="flex justify-center items-start">
        {renderContent()}
      </div>
    </main>
  );
};

export default App;