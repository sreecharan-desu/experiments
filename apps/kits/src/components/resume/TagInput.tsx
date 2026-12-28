import React, { useState, type KeyboardEvent, useEffect } from 'react';
import { X } from 'lucide-react';

interface TagInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: boolean;
}

const TagInput: React.FC<TagInputProps> = ({ value, onChange, placeholder, error }) => {
  const [inputValue, setInputValue] = useState('');
  const [tags, setTags] = useState<string[]>([]);

  useEffect(() => {
    // Sync tags with the parent value prop, avoiding duplicates if possible or empty strings
    setTags(value ? value.split(',').map(s => s.trim()).filter(Boolean) : []);
  }, [value]);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag();
    } else if (e.key === 'Backspace' && !inputValue && tags.length > 0) {
      // Remove last tag if backspace is pressed with empty input
      removeTag(tags.length - 1);
    }
  };

  const addTag = () => {
    const trimmedInput = inputValue.trim();
    if (trimmedInput) {
      if (!tags.includes(trimmedInput)) {
        const newTags = [...tags, trimmedInput];
        onChange(newTags.join(', '));
      }
      setInputValue('');
    }
  };

  const removeTag = (index: number) => {
    const newTags = tags.filter((_, i) => i !== index);
    onChange(newTags.join(', '));
  };

  return (
    <div className={`flex flex-wrap gap-2 p-2 rounded-xl bg-transparent border-none outline-none focus-within:ring-0 ${error ? 'border border-red-500/50 bg-red-50/50' : ''}`}>
      {tags.map((tag, index) => (
        <span 
          key={index} 
          className="bg-zinc-100 text-zinc-800 text-[10px] font-bold px-2 py-1 rounded-md flex items-center gap-1 border border-zinc-200"
        >
          {tag}
          <button onClick={() => removeTag(index)} className="hover:text-red-500 transition-colors">
            <X size={10} />
          </button>
        </span>
      ))}
      <input
        type="text"
        className="flex-1 bg-transparent min-w-[120px] outline-none text-[12px] placeholder:text-zinc-300 text-zinc-900 font-medium h-7"
        placeholder={tags.length === 0 ? placeholder : ''}
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={addTag} // Add tag on blur as well
      />
    </div>
  );
};

export default TagInput;
