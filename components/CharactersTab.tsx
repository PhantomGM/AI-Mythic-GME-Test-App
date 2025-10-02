
import React from 'react';
import { Character } from '../types';
import ListManager from './ListManager';

interface CharactersTabProps {
    characters: Character[];
    onAddItem: (type: 'thread' | 'character' | 'skill' | 'inventory', name: string, elaborate: boolean) => void;
    onRemoveItem: (type: 'thread' | 'character' | 'skill' | 'inventory', index: number) => void;
    isLoading: Record<string, boolean>;
}

const CharactersTab: React.FC<CharactersTabProps> = ({ characters, onAddItem, onRemoveItem, isLoading }) => {
    return (
        <div className="tab-content active">
             <ListManager
                title="Characters (NPCs)"
                items={characters}
                onAdd={(name, elaborate) => onAddItem('character', name, elaborate)}
                onRemove={(index) => onRemoveItem('character', index)}
                placeholder="New NPC..."
                isLoading={!!isLoading['add-character']}
            />
        </div>
    );
};

export default CharactersTab;
