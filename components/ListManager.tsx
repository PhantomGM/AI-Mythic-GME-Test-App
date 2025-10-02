
import React, { useState } from 'react';
import { ListItem } from '../types';
import Spinner from './Spinner';

interface ListManagerProps {
    title: string;
    items: ListItem[];
    onAdd: (name: string, elaborate: boolean) => void;
    onRemove: (index: number) => void;
    placeholder: string;
    isLoading: boolean;
}

const ListManager: React.FC<ListManagerProps> = ({ title, items, onAdd, onRemove, placeholder, isLoading }) => {
    const [newItem, setNewItem] = useState('');
    const [elaborate, setElaborate] = useState(false);

    const handleAdd = () => {
        if (newItem.trim()) {
            onAdd(newItem.trim(), elaborate);
            setNewItem('');
            setElaborate(false);
        }
    };
    
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if(e.key === 'Enter') {
            handleAdd();
        }
    }

    return (
        <div className="bg-gray-800 p-4 rounded-lg shadow-lg">
            <h2 className="text-lg font-bold mb-2 text-sky-300 border-b border-gray-600 pb-2">{title}</h2>
            <div className="space-y-2 mb-3 max-h-48 overflow-y-auto">
                {items.map((item, index) => (
                    <div key={index} className="flex justify-between items-start bg-gray-700 p-2 rounded-md text-sm">
                        <span className="flex-grow pr-2">
                            <strong>{item.name}</strong>
                            {item.description && <em className="block text-gray-400 text-xs"> - {item.description}</em>}
                        </span>
                        <button onClick={() => onRemove(index)} className="remove-btn text-red-400 hover:text-red-300 font-bold flex-shrink-0">&times;</button>
                    </div>
                ))}
            </div>
            <div className="flex space-x-2">
                <input
                    type="text"
                    value={newItem}
                    onChange={(e) => setNewItem(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={placeholder}
                    className="flex-grow bg-gray-700 border border-gray-600 rounded-md px-3 py-1 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <button 
                    onClick={handleAdd}
                    disabled={isLoading}
                    className="bg-sky-600 hover:bg-sky-500 disabled:bg-sky-800 text-white font-bold py-1 px-3 rounded-md transition-colors flex items-center"
                >
                    {isLoading && <Spinner size="sm" />}
                    <span className="ml-2">Add</span>
                </button>
            </div>
            <label className="flex items-center mt-2 text-sm text-gray-400">
                <input
                    type="checkbox"
                    checked={elaborate}
                    onChange={(e) => setElaborate(e.target.checked)}
                    className="h-4 w-4 rounded bg-gray-700 border-gray-600 text-indigo-500 focus:ring-indigo-600"
                />
                <span className="ml-2">✨ Elaborate with AI</span>
            </label>
        </div>
    );
};

export default ListManager;
