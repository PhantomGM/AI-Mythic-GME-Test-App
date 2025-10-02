
import React from 'react';
import { CharacterSheet } from '../types';
import PlayerCharacter from './PlayerCharacter';
import ListManager from './ListManager';

interface CharacterInfoTabProps {
    pcName: string;
    setPcName: (name: string) => void;
    pcDescription: string;
    onDescribePc: () => void;
    characterSheet: CharacterSheet;
    setCharacterSheet: React.Dispatch<React.SetStateAction<CharacterSheet>>;
    onAddItem: (type: 'skill' | 'inventory', name: string, elaborate: boolean) => void;
    onRemoveItem: (type: 'skill' | 'inventory', index: number) => void;
    isLoading: Record<string, boolean>;
}

const AttributeInput: React.FC<{ label: string; value: string; onChange: (value: string) => void; }> = ({ label, value, onChange }) => (
    <div>
        <label className="block text-sm font-medium text-gray-400 mb-1">{label}</label>
        <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full bg-gray-700 border border-gray-600 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-500"
        />
    </div>
);

const CharacterInfoTab: React.FC<CharacterInfoTabProps> = (props) => {

    const handleAttributeChange = (attr: keyof CharacterSheet['attributes'], value: string) => {
        props.setCharacterSheet(prev => ({
            ...prev,
            attributes: {
                ...prev.attributes,
                [attr]: value,
            }
        }));
    };
    
    const handleNotesChange = (value: string) => {
        props.setCharacterSheet(prev => ({ ...prev, notes: value }));
    };

    return (
        <div className="tab-content active space-y-6">
            <PlayerCharacter
                pcName={props.pcName}
                setPcName={props.setPcName}
                pcDescription={props.pcDescription}
                onDescribePc={props.onDescribePc}
                isLoading={!!props.isLoading['pcDescription']}
            />
            
            <div className="bg-gray-800 p-4 rounded-lg shadow-lg">
                 <h2 className="text-lg font-bold mb-3 text-amber-300 border-b border-gray-600 pb-2">Core Attributes</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                    <AttributeInput label="Strength" value={props.characterSheet.attributes.strength} onChange={v => handleAttributeChange('strength', v)} />
                    <AttributeInput label="Dexterity" value={props.characterSheet.attributes.dexterity} onChange={v => handleAttributeChange('dexterity', v)} />
                    <AttributeInput label="Constitution" value={props.characterSheet.attributes.constitution} onChange={v => handleAttributeChange('constitution', v)} />
                    <AttributeInput label="Intelligence" value={props.characterSheet.attributes.intelligence} onChange={v => handleAttributeChange('intelligence', v)} />
                    <AttributeInput label="Wisdom" value={props.characterSheet.attributes.wisdom} onChange={v => handleAttributeChange('wisdom', v)} />
                    <AttributeInput label="Charisma" value={props.characterSheet.attributes.charisma} onChange={v => handleAttributeChange('charisma', v)} />
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ListManager
                    title="Skills"
                    items={props.characterSheet.skills}
                    onAdd={(name, elaborate) => props.onAddItem('skill', name, elaborate)}
                    onRemove={(index) => props.onRemoveItem('skill', index)}
                    placeholder="New skill..."
                    isLoading={!!props.isLoading['add-skill']}
                />
                <ListManager
                    title="Inventory"
                    items={props.characterSheet.inventory}
                    onAdd={(name, elaborate) => props.onAddItem('inventory', name, elaborate)}
                    onRemove={(index) => props.onRemoveItem('inventory', index)}
                    placeholder="New item..."
                    isLoading={!!props.isLoading['add-inventory']}
                />
            </div>

            <div className="bg-gray-800 p-4 rounded-lg shadow-lg">
                <h2 className="text-lg font-bold mb-2 text-amber-300 border-b border-gray-600 pb-2">Notes & Backstory</h2>
                <textarea
                    value={props.characterSheet.notes}
                    onChange={(e) => handleNotesChange(e.target.value)}
                    rows={8}
                    className="w-full bg-gray-700 border border-gray-600 rounded-md p-2 resize-y focus:outline-none focus:ring-2 focus:ring-amber-500"
                    placeholder="Enter character notes, backstory, goals, etc."
                ></textarea>
            </div>
        </div>
    );
};

export default CharacterInfoTab;
