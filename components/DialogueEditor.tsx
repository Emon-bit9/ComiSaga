
import React, { useRef, useEffect } from 'react';

interface DialogueEditorProps {
  value: string;
  onChange: (newValue: string) => void;
  placeholder?: string;
}

export const DialogueEditor: React.FC<DialogueEditorProps> = ({ value, onChange, placeholder }) => {
  const editorRef = useRef<HTMLDivElement>(null);

  // Sync state with contentEditable div's innerText
  // This is important for ensuring the displayed text matches the react state
  useEffect(() => {
    if (editorRef.current && editorRef.current.innerText !== value) {
      editorRef.current.innerText = value;
    }
  }, [value]);

  const handleInput = (e: React.FormEvent<HTMLDivElement>) => {
    // Update the state with the new text from the editor
    onChange(e.currentTarget.innerText);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    // Prevent pasting of rich text, only allow plain text
    e.preventDefault();
    const text = e.clipboardData.getData('text/plain');
    document.execCommand('insertText', false, text);
  };

  return (
    <div
      ref={editorRef}
      contentEditable={true}
      spellCheck={true}
      onInput={handleInput}
      onPaste={handlePaste}
      className="dialogue-editor w-full bg-gray-700 text-white border border-gray-600 rounded-lg p-3 mt-1 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono min-h-[80px] whitespace-pre-wrap"
      data-placeholder={placeholder}
    />
  );
};