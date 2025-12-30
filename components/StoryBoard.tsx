import React, { useState, useCallback, useEffect, useRef } from 'react';
import type { Character, ComicPanel, BubbleState, BubbleShape, BubbleTailState } from '../types';
import { generatePanelText, generateComicPanelImage, editComicPanelImage, getStorySuggestions } from '../services/geminiService';
import { LoadingSpinner } from './LoadingSpinner';
import { DialogueEditor } from './DialogueEditor';

interface StoryBoardProps {
  characters: Character[];
  onExport: () => void;
  onBack: () => void;
  panels: ComicPanel[];
  setPanels: React.Dispatch<React.SetStateAction<ComicPanel[]>>;
  comicTitle: string;
  setComicTitle: (title: string) => void;
}

interface EditModalProps {
    panel: ComicPanel;
    characters: Character[];
    onSave: (panelId: string, newImage: string) => void;
    onClose: () => void;
}

const EditModal: React.FC<EditModalProps> = ({ panel, characters, onSave, onClose }) => {
    const [editPrompt, setEditPrompt] = useState('');
    const [isEditing, setIsEditing] = useState(false);
    const [error, setError] = useState<string|null>(null);

    const handleEdit = async () => {
        if (!editPrompt.trim()) return;
        setIsEditing(true);
        setError(null);
        try {
            const newImageBase64 = await editComicPanelImage(panel.imageUrl, 'image/png', editPrompt, panel, characters);
            onSave(panel.id, newImageBase64);
            onClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to edit image.");
        } finally {
            setIsEditing(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50">
            <div className="bg-gray-800 p-6 rounded-lg shadow-xl max-w-lg w-full">
                <h3 className="text-2xl font-bold mb-4 text-indigo-400">Edit Panel</h3>
                <img src={`data:image/png;base64,${panel.imageUrl}`} alt="Panel to edit" className="rounded-lg mb-4 w-full" />
                <textarea
                    value={editPrompt}
                    onChange={(e) => setEditPrompt(e.target.value)}
                    placeholder="Describe your changes, e.g., 'add a mystical glow around the character' or 'change the background to a rainy city'"
                    className="w-full bg-gray-700 text-white border border-gray-600 rounded-lg p-3 h-24 mb-4 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    disabled={isEditing}
                />
                {error && <p className="text-red-400 text-sm mb-4">{error}</p>}
                <div className="flex justify-end gap-4">
                    <button onClick={onClose} className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded-lg">Cancel</button>
                    <button onClick={handleEdit} disabled={isEditing} className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-800 text-white font-bold py-2 px-4 rounded-lg flex items-center">
                        {isEditing ? <LoadingSpinner /> : 'Apply Edit'}
                    </button>
                </div>
            </div>
        </div>
    );
};

interface InteractiveBubbleProps {
    panelId: string;
    text: string;
    bubbleState: BubbleState;
    onBubbleStateChange: (panelId: string, newState: BubbleState) => void;
}

const InteractiveBubble: React.FC<InteractiveBubbleProps> = ({ panelId, text, bubbleState, onBubbleStateChange }) => {
    const bubbleRef = useRef<HTMLDivElement>(null);
    const interaction = useRef({
        type: null as 'drag' | 'resize' | 'rotate' | 'drag-tail' | null,
        startX: 0,
        startY: 0,
        startState: null as BubbleState | null,
        startAngle: 0,
        center: { x: 0, y: 0 },
    });

    const handleMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement>, type: 'drag' | 'resize' | 'rotate' | 'drag-tail') => {
        if (!bubbleRef.current) return;
        e.preventDefault();
        e.stopPropagation();

        const bubbleRect = bubbleRef.current.getBoundingClientRect();
        const center = {
            x: bubbleRect.left + bubbleRect.width / 2,
            y: bubbleRect.top + bubbleRect.height / 2,
        };
        const startAngle = Math.atan2(e.clientY - center.y, e.clientX - center.x) * (180 / Math.PI);

        interaction.current = {
            type,
            startX: e.clientX,
            startY: e.clientY,
            startState: { ...bubbleState, tail: { ...bubbleState.tail } },
            startAngle: startAngle,
            center: center,
        };

        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
    }, [bubbleState]);


    const handleMouseMove = useCallback((e: MouseEvent) => {
        const { type, startX, startY, startState, center } = interaction.current;
        if (!type || !startState || !bubbleRef.current) return;

        const parentRect = bubbleRef.current.parentElement!.getBoundingClientRect();
        let newState = { ...bubbleState };

        if (type === 'drag') {
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            const currentLeft = (startState.x / 100) * parentRect.width;
            const currentTop = (startState.y / 100) * parentRect.height;
            newState.x = ((currentLeft + dx) / parentRect.width) * 100;
            newState.y = ((currentTop + dy) / parentRect.height) * 100;
        } else if (type === 'resize') {
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            newState.width = Math.max(80, startState.width + dx);
            newState.height = Math.max(50, startState.height + dy);
        } else if (type === 'rotate') {
            const currentAngle = Math.atan2(e.clientY - center.y, e.clientX - center.x) * (180 / Math.PI);
            newState.rotation = startState.rotation + (currentAngle - interaction.current.startAngle);
        } else if (type === 'drag-tail') {
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            const startTailX = (startState.tail.x / 100) * parentRect.width;
            const startTailY = (startState.tail.y / 100) * parentRect.height;
            newState.tail = {
                x: ((startTailX + dx) / parentRect.width) * 100,
                y: ((startTailY + dy) / parentRect.height) * 100
            };
        }

        onBubbleStateChange(panelId, newState);
    }, [panelId, onBubbleStateChange, bubbleState]);

    const handleMouseUp = useCallback(() => {
        interaction.current.type = null;
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
    }, [handleMouseMove]);
    
    if (!text) return null;

    const needsTail = !['thought', 'narration', 'internal'].includes(bubbleState.shape);
    
    // Calculate tail geometry
    const getTailPath = () => {
        if (!bubbleRef.current || !needsTail) return "";
        const parentRect = bubbleRef.current.parentElement!.getBoundingClientRect();
        
        // Bubble center in pixels relative to parent
        const bubbleCenterX = (bubbleState.x / 100) * parentRect.width + bubbleState.width / 2;
        const bubbleCenterY = (bubbleState.y / 100) * parentRect.height + bubbleState.height / 2;
        
        // Tail tip in pixels relative to parent
        const tailTipX = (bubbleState.tail.x / 100) * parentRect.width;
        const tailTipY = (bubbleState.tail.y / 100) * parentRect.height;

        // Vector from bubble center to tail tip
        const dx = tailTipX - bubbleCenterX;
        const dy = tailTipY - bubbleCenterY;
        const angle = Math.atan2(dy, dx);
        
        // Find anchor point on bubble edge (approximating as an ellipse)
        const anchorX = bubbleCenterX + (bubbleState.width / 2) * Math.cos(angle);
        const anchorY = bubbleCenterY + (bubbleState.height / 2) * Math.sin(angle);
        
        // Perpendicular vector for tail base width
        const perpAngle = angle + Math.PI / 2;
        const tailWidth = 15;
        const baseP1X = anchorX + tailWidth * Math.cos(perpAngle);
        const baseP1Y = anchorY + tailWidth * Math.sin(perpAngle);
        const baseP2X = anchorX - tailWidth * Math.cos(perpAngle);
        const baseP2Y = anchorY - tailWidth * Math.sin(perpAngle);
        
        return `M${tailTipX},${tailTipY} L${baseP1X},${baseP1Y} L${baseP2X},${baseP2Y} Z`;
    }

    return (
        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
             {needsTail && (
                <svg
                    style={{ position: 'absolute', width: '100%', height: '100%', zIndex: 9, overflow: 'visible' }}
                >
                    <path
                        d={getTailPath()}
                        className={`bubble-tail ${bubbleState.shape}-tail`}
                    />
                </svg>
             )}
            <div
                ref={bubbleRef}
                className={`speech-bubble ${bubbleState.shape}-bubble`}
                onMouseDown={(e) => handleMouseDown(e, 'drag')}
                style={{
                    left: `${bubbleState.x}%`,
                    top: `${bubbleState.y}%`,
                    width: `${bubbleState.width}px`,
                    height: `${bubbleState.height}px`,
                    transform: `rotate(${bubbleState.rotation}deg)`,
                    pointerEvents: 'auto',
                }}
            >
                <div className="dialogue-text">{text}</div>
                <div
                    className="interactive-handle rotate-handle"
                    onMouseDown={(e) => handleMouseDown(e, 'rotate')}
                    aria-label="Rotate bubble"
                />
                <div
                    className="interactive-handle resize-handle resize-handle-br"
                    onMouseDown={(e) => handleMouseDown(e, 'resize')}
                    aria-label="Resize bubble"
                />
            </div>
            {needsTail && (
                <div 
                    className="interactive-handle tail-handle"
                    style={{
                        left: `${bubbleState.tail.x}%`,
                        top: `${bubbleState.tail.y}%`,
                        pointerEvents: 'auto',
                    }}
                    onMouseDown={(e) => handleMouseDown(e, 'drag-tail')}
                    aria-label="Move bubble tail"
                />
            )}
        </div>
    );
};

export const StoryBoard: React.FC<StoryBoardProps> = ({ characters, onExport, onBack, panels, setPanels, comicTitle, setComicTitle }) => {
  const [storyInput, setStoryInput] = useState<string>('');
  const [loadingMessage, setLoadingMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedPanel, setSelectedPanel] = useState<ComicPanel | null>(null);
  const [recentlyDeleted, setRecentlyDeleted] = useState<{ panel: ComicPanel; index: number } | null>(null);
  const [regeneratingPanelId, setRegeneratingPanelId] = useState<string | null>(null);

  const dragItem = useRef<number | null>(null);
  const dragOverItem = useRef<number | null>(null);
  const undoTimeoutRef = useRef<number | null>(null);

  const generatePanel = useCallback(async () => {
    if (!storyInput.trim()) {
      setError('Please write something for the panel.');
      return;
    }
    setLoadingMessage('Generating script...');
    setError(null);
    try {
      // 1. Generate structured text from user prompt
      const { scene, action, dialogue } = await generatePanelText(storyInput, characters);

      // 2. Generate image from the structured text
      setLoadingMessage('Drawing your panel...');
      const imageUrl = await generateComicPanelImage(scene, action, dialogue, characters);
      
      const newPanel: ComicPanel = {
        id: `panel_${Date.now()}`,
        userPrompt: storyInput,
        scene,
        action,
        dialogue,
        imageUrl,
        bubbleState: { x: 10, y: 10, width: 250, height: 120, rotation: 0, shape: 'speech', tail: { x: 20, y: 30 } },
      };
      setPanels(prev => [...prev, newPanel]);
      setStoryInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setLoadingMessage(null);
    }
  }, [storyInput, characters, setPanels]);

  const updateSuggestions = useCallback(async () => {
      if(panels.length === 0) return;
      const latestPanel = panels[panels.length-1];
      if(latestPanel.suggestions !== undefined) return;

      const fullStory = panels.map(p => `${p.scene} ${p.action} ${p.dialogue}`).join(' ');
      try {
          const suggestions = await getStorySuggestions(fullStory);
          setPanels(prev => prev.map(p => p.id === latestPanel.id ? {...p, suggestions} : p));
      } catch (err) {
          console.error("Could not fetch suggestions", err);
          setPanels(prev => prev.map(p => p.id === latestPanel.id ? { ...p, suggestions: [] } : p));
      }
  }, [panels, setPanels]);

  useEffect(() => {
    if (panels.length > 0) {
      updateSuggestions();
    }
  }, [panels.length, updateSuggestions]);

  const handleSaveEdit = (panelId: string, newImage: string) => {
      setPanels(panels.map(p => p.id === panelId ? {...p, imageUrl: newImage} : p));
  };
  
  const handleDeletePanel = (panelId: string) => {
    if (undoTimeoutRef.current) {
        clearTimeout(undoTimeoutRef.current);
    }
    const panelIndex = panels.findIndex(p => p.id === panelId);
    if (panelIndex === -1) return;
    
    const panelToDelete = panels[panelIndex];
    setRecentlyDeleted({ panel: panelToDelete, index: panelIndex });
    setPanels(panels.filter(p => p.id !== panelId));
    
    undoTimeoutRef.current = window.setTimeout(() => {
        setRecentlyDeleted(null);
    }, 5000);
  }

  const handleUndoDelete = () => {
    if (!recentlyDeleted) return;
    const newPanels = [...panels];
    newPanels.splice(recentlyDeleted.index, 0, recentlyDeleted.panel);
    setPanels(newPanels);
    setRecentlyDeleted(null);
    if (undoTimeoutRef.current) {
        clearTimeout(undoTimeoutRef.current);
    }
  };

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, position: number) => {
    dragItem.current = position;
    e.currentTarget.style.opacity = '0.5';
  };
  
  const handleDragEnter = (_e: React.DragEvent<HTMLDivElement>, position: number) => {
    dragOverItem.current = position;
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.currentTarget.style.opacity = '1';
    if (dragItem.current === null || dragOverItem.current === null || dragItem.current === dragOverItem.current) {
        return;
    }
    const newPanels = [...panels];
    const dragItemContent = newPanels[dragItem.current];
    newPanels.splice(dragItem.current, 1);
    newPanels.splice(dragOverItem.current, 0, dragItemContent);
    dragItem.current = null;
    dragOverItem.current = null;
    setPanels(newPanels);
  };

  const handleDragEnd = (e: React.DragEvent<HTMLDivElement>) => {
    e.currentTarget.style.opacity = '1';
  };

  const handlePanelTextChange = (panelId: string, field: 'scene' | 'action' | 'dialogue', value: string) => {
    setPanels(panels.map(p => (p.id === panelId ? { ...p, [field]: value } : p)));
  };
  
  const handleBubbleStateChange = (panelId: string, newState: BubbleState) => {
    setPanels(panels.map(p => (p.id === panelId ? { ...p, bubbleState: newState } : p)));
  };

  const handleBubbleShapeChange = (panelId: string, shape: BubbleShape) => {
    setPanels(panels.map(p => (p.id === panelId ? { ...p, bubbleState: {...p.bubbleState, shape} } : p)));
  };

  const handleRegeneratePanel = async (panel: ComicPanel) => {
    setRegeneratingPanelId(panel.id);
    setError(null);
    try {
        const newImageUrl = await generateComicPanelImage(panel.scene, panel.action, panel.dialogue, characters);
        setPanels(prev => prev.map(p => p.id === panel.id ? {...p, imageUrl: newImageUrl } : p));
    } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to regenerate panel.');
    } finally {
        setRegeneratingPanelId(null);
    }
  };
  
  const placeholderText = panels.length === 0 
    ? "This first panel will be your comic's cover. Describe the cover art you want. For example: 'A knight in shining armor standing defiantly at the entrance of a dark, ominous cave.'"
    : `Describe what happens next. The AI works best if you structure your prompt with SCENE, ACTION, and DIALOGUE. For example:\n\nSCENE: Inside the dark cave. The only light is from Leo's torch, which casts long, dancing shadows. The cave is surprisingly tidy.\n\nACTION: Sir Leo creeps forward, sword and shield raised. He's trying to be stealthy but his armor CLANKS and SQUEAKS with every step.\n\nDIALOGUE (Sir Leo, shouting): Vile beast! I am Sir Leo the Brave! Come forth and face your destiny!`;


  return (
    <div className="container mx-auto p-4 md:p-8">
      <div className="flex justify-between items-center mb-8 flex-wrap gap-4">
        <input
            type="text"
            value={comicTitle}
            onChange={(e) => setComicTitle(e.target.value)}
            className="font-bangers text-5xl font-normal text-indigo-400 bg-transparent focus:bg-gray-800 rounded-lg p-2 transition-all duration-200 focus:ring-2 focus:ring-indigo-500 focus:outline-none flex-grow"
            aria-label="Comic Title"
        />
        <button onClick={onBack} className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded-lg">Back to Characters</button>
      </div>
      
      <div className="bg-gray-800 p-6 rounded-lg shadow-2xl mb-12">
        <h3 className="text-2xl font-semibold mb-4">Create New Panel</h3>
        <textarea
          value={storyInput}
          onChange={(e) => setStoryInput(e.target.value)}
          placeholder={placeholderText}
          className="w-full bg-gray-700 text-white border border-gray-600 rounded-lg p-3 h-48 mb-4 focus:ring-2 focus:ring-indigo-500 focus:outline-none whitespace-pre-line"
          disabled={!!loadingMessage}
        />
        <div className="flex justify-end">
          <button
            onClick={generatePanel}
            disabled={!!loadingMessage}
            className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-800 disabled:cursor-not-allowed text-white font-bold py-3 px-6 rounded-lg transition duration-300 flex items-center justify-center min-w-[160px]"
          >
            {loadingMessage ? <><LoadingSpinner/> <span className="ml-2">{loadingMessage}</span></> : 'Generate Panel'}
          </button>
        </div>
        {error && <p className="text-red-400 mt-4 text-center">{error}</p>}
      </div>

      <div className="space-y-10">
        {panels.map((panel, index) => (
          <div 
            key={panel.id} 
            className="bg-gray-800 rounded-lg shadow-xl overflow-hidden cursor-grab transition-shadow duration-300 hover:shadow-indigo-500/30"
            draggable
            onDragStart={(e) => handleDragStart(e, index)}
            onDragEnter={(e) => handleDragEnter(e, index)}
            onDrop={handleDrop}
            onDragEnd={handleDragEnd}
            onDragOver={(e) => e.preventDefault()}
          >
            <div className="p-4 bg-gray-700 flex justify-between items-center">
              <span className="text-2xl font-bold text-indigo-300">Panel {index + 1}</span>
            </div>
            <div className="relative">
              <img src={`data:image/png;base64,${panel.imageUrl}`} alt={`Comic panel ${index + 1}`} className="w-full" />
              <InteractiveBubble 
                panelId={panel.id}
                text={panel.dialogue}
                bubbleState={panel.bubbleState}
                onBubbleStateChange={handleBubbleStateChange}
              />
            </div>

            <div className="p-6">
              <div className="space-y-4 text-gray-300">
                <div>
                  <label className="block text-sm font-semibold text-gray-400 mb-1">Scene</label>
                  <textarea value={panel.scene} onChange={(e) => handlePanelTextChange(panel.id, 'scene', e.target.value)} className="w-full bg-gray-700 border border-gray-600 rounded-lg p-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none" rows={2}/>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-400 mb-1">Action</label>
                  <textarea value={panel.action} onChange={(e) => handlePanelTextChange(panel.id, 'action', e.target.value)} className="w-full bg-gray-700 border border-gray-600 rounded-lg p-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none" rows={3}/>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-400 mb-1">Dialogue</label>
                  <DialogueEditor value={panel.dialogue} onChange={(value) => handlePanelTextChange(panel.id, 'dialogue', value)} placeholder="Enter dialogue here..."/>
                </div>
                 <div>
                    <label className="block text-sm font-semibold text-gray-400 mb-2">Bubble Style</label>
                    <div className="flex gap-2 flex-wrap">
                        {(['speech', 'thought', 'scream', 'whisper', 'radio', 'narration', 'weak', 'internal', 'robotic', 'flashback'] as BubbleShape[]).map(shape => (
                            <button
                                key={shape}
                                onClick={() => handleBubbleShapeChange(panel.id, shape)}
                                className={`px-3 py-1 text-sm rounded-md capitalize transition-colors ${panel.bubbleState.shape === shape ? 'bg-indigo-600 text-white' : 'bg-gray-600 hover:bg-gray-500'}`}
                            >
                                {shape}
                            </button>
                        ))}
                    </div>
                </div>
              </div>
              <div className="mt-6 pt-4 border-t border-gray-700 flex justify-end items-center gap-3 flex-wrap">
                  <button onClick={() => handleRegeneratePanel(panel)} disabled={regeneratingPanelId === panel.id} className="text-sm bg-purple-600 hover:bg-purple-700 disabled:bg-purple-800 text-white font-bold py-2 px-4 rounded-lg flex items-center min-w-[150px] justify-center">
                      {regeneratingPanelId === panel.id ? <><LoadingSpinner/> Regenerating...</> : 'Regenerate Image'}
                  </button>
                  <button onClick={() => setSelectedPanel(panel)} className="text-sm bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg">Edit Image</button>
                  <button onClick={() => handleDeletePanel(panel.id)} className="text-sm bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-lg">Delete Panel</button>
              </div>
            </div>
          </div>
        ))}
        {recentlyDeleted && (
            <div className="fixed bottom-5 right-5 bg-gray-700 p-4 rounded-lg shadow-lg flex items-center gap-4 z-20">
                <p>Panel deleted.</p>
                <button onClick={handleUndoDelete} className="font-semibold text-indigo-400 hover:text-indigo-300">Undo</button>
            </div>
        )}
      </div>

      {panels.length > 0 && panels[panels.length - 1].suggestions && panels[panels.length - 1].suggestions.length > 0 && (
          <div className="mt-12 bg-gray-800 p-6 rounded-lg shadow-2xl">
              <h3 className="text-xl font-semibold mb-4 text-indigo-300">Need inspiration? Try one of these next:</h3>
              <div className="flex flex-wrap gap-3">
                  {panels[panels.length - 1].suggestions?.map((suggestion, index) => (
                      <button 
                        key={index} 
                        onClick={() => {
                            setStoryInput(suggestion);
                            window.scrollTo({top: 0, behavior: 'smooth'});
                        }}
                        className="bg-gray-700 hover:bg-gray-600 border border-gray-600 text-white py-2 px-4 rounded-lg transition-colors"
                      >
                        {suggestion}
                      </button>
                  ))}
              </div>
          </div>
      )}

      {panels.length > 0 && (
        <div className="text-center mt-12">
          <button onClick={onExport} className="bg-green-600 hover:bg-green-700 text-white font-extrabold text-2xl py-4 px-10 rounded-lg transition duration-300 shadow-lg hover:shadow-2xl">
            Finish & Export to PDF
          </button>
        </div>
      )}

      {selectedPanel && <EditModal panel={selectedPanel} characters={characters} onSave={handleSaveEdit} onClose={() => setSelectedPanel(null)} />}
    </div>
  );
};