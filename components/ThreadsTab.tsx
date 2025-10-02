
import React from 'react';
import { Thread } from '../types';
import ListManager from './ListManager';

interface ThreadsTabProps {
    threads: Thread[];
    onAddItem: (type: 'thread' | 'character' | 'skill' | 'inventory', name: string, elaborate: boolean) => void;
    onRemoveItem: (type: 'thread' | 'character' | 'skill' | 'inventory', index: number) => void;
    isLoading: Record<string, boolean>;
}

const ThreadsTab: React.FC<ThreadsTabProps> = ({ threads, onAddItem, onRemoveItem, isLoading }) => {
    return (
        <div className="tab-content active">
             <ListManager
                title="Threads"
                items={threads}
                onAdd={(name, elaborate) => onAddItem('thread', name, elaborate)}
                onRemove={(index) => onRemoveItem('thread', index)}
                placeholder="New thread..."
                isLoading={!!isLoading['add-thread']}
            />
        </div>
    );
};

export default ThreadsTab;
