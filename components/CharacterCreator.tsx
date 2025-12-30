import React, { useState } from 'react';
import type { Character } from '../types';
import { generateCharacterDescription, generateCharacterPortrait } from '../services/geminiService';
import { LoadingSpinner } from './LoadingSpinner';

interface CharacterCreatorProps {
  onCharacterCreate: (character: Character) => void;
  onCharacterUpdate: (character: Character) => void;
  onDone: () => void;
  characters: Character[];
  comicTitle: string;
  setComicTitle: (title: string) => void;
  author: string;
  setAuthor: (author: string) => void;
}

export const CharacterCreator: React.FC<CharacterCreatorProps> = ({ onCharacterCreate, onCharacterUpdate, onDone, characters, comicTitle, setComicTitle, author, setAuthor }) => {
  const [name, setName] = useState<string>('');
  const [prompt, setPrompt] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [editingCharacter, setEditingCharacter] = useState<Character | null>(null);

  const resetForm = () => {
    setName('');
    setPrompt('');
    setEditingCharacter(null);
    setError(null);
  };

  const handleEditClick = (character: Character) => {
    setEditingCharacter(character);
    setName(character.name);
    setPrompt(character.userPrompt);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async () => {
    if (!name.trim() || !prompt.trim()) {
      setError('Please provide a name and a description for your character.');
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const description = await generateCharacterDescription(prompt);
      const portrait = await generateCharacterPortrait(description);
      
      if (editingCharacter) {
        const updatedCharacter: Character = {
          ...editingCharacter,
          name,
          userPrompt: prompt,
          description,
          portrait,
        };
        onCharacterUpdate(updatedCharacter);
      } else {
        const newCharacter: Character = {
          id: `char_${Date.now()}`,
          name,
          userPrompt: prompt,
          description,
          portrait,
        };
        onCharacterCreate(newCharacter);
      }
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-8 rounded-lg bg-gray-800 shadow-2xl w-full max-w-4xl mx-auto">
      <div className="mb-10 text-center">
        <label htmlFor="comic-title" className="block text-2xl font-semibold mb-3 text-indigo-300">Your Comic's Title</label>
        <input
            id="comic-title"
            type="text"
            value={comicTitle}
            onChange={(e) => setComicTitle(e.target.value)}
            placeholder="My Comic Adventure"
            className="font-bangers text-5xl font-normal text-indigo-400 bg-gray-700 rounded-lg p-2 transition-all duration-200 w-full max-w-lg mx-auto text-center focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            aria-label="Comic Title"
        />
        <label htmlFor="comic-author" className="block text-xl font-semibold mb-2 text-indigo-300 mt-4">Author</label>
        <input
            id="comic-author"
            type="text"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="By Your Name"
            className="font-bangers text-3xl font-normal text-indigo-400 bg-gray-700 rounded-lg p-2 transition-all duration-200 w-full max-w-sm mx-auto text-center focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            aria-label="Comic Author"
        />
      </div>

      <h2 className="text-3xl font-bold text-center mb-6 text-indigo-400">{editingCharacter ? 'Edit Your Character' : 'Create Your Characters'}</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Character Name..."
          className="md:col-span-1 bg-gray-700 text-white border border-gray-600 rounded-lg px-4 py-3 focus:ring-2 focus:ring-indigo-500 focus:outline-none transition"
          disabled={isLoading}
        />
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe your character, e.g., 'A grizzled space detective...'"
          className="md:col-span-2 bg-gray-700 text-white border border-gray-600 rounded-lg px-4 py-3 focus:ring-2 focus:ring-indigo-500 focus:outline-none transition"
          disabled={isLoading}
        />
      </div>
      <div className="flex justify-end gap-4 mb-8">
          {editingCharacter && (
             <button
              onClick={resetForm}
              disabled={isLoading}
              className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 px-6 rounded-lg transition duration-300"
            >
              Cancel Edit
            </button>
          )}
          <button
            onClick={handleSubmit}
            disabled={isLoading}
            className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-800 disabled:cursor-not-allowed text-white font-bold py-3 px-6 rounded-lg transition duration-300 flex items-center justify-center w-full md:w-auto"
          >
            {isLoading ? <LoadingSpinner /> : (editingCharacter ? 'Save Changes' : 'Generate Character')}
          </button>
      </div>

      {error && <p className="text-red-400 text-center mb-4">{error}</p>}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {characters.map((char) => (
          <div key={char.id} className="bg-gray-700 rounded-lg p-4 shadow-lg flex flex-col">
            {char.portrait && (
              <img src={`data:image/png;base64,${char.portrait}`} alt={char.name} className="w-full h-48 object-cover rounded-md mb-4" />
            )}
            <div className="flex-grow">
              <h3 className="text-xl font-semibold text-indigo-300">{char.name}</h3>
              <p className="text-sm text-gray-400 mt-2">{char.description}</p>
            </div>
            <div className="mt-4 pt-4 border-t border-gray-600 flex justify-between items-center">
                <p className="text-sm text-gray-400 flex-1">
                    <span className="font-semibold text-gray-300">Prompt: </span>{char.userPrompt}
                </p>
                <button onClick={() => handleEditClick(char)} className="ml-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-1 px-3 rounded-lg text-sm">Edit</button>
            </div>
          </div>
        ))}
      </div>

      {characters.length > 0 && (
        <div className="text-center mt-8">
          <button
            onClick={onDone}
            className="bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-8 rounded-lg transition duration-300"
          >
            Start Building Your Story
          </button>
        </div>
      )}
    </div>
  );
};