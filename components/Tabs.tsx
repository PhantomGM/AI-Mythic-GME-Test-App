
import React from 'react';
import { Tab } from '../types';

interface TabsProps {
    activeTab: Tab;
    setActiveTab: (tab: Tab) => void;
}

const Tabs: React.FC<TabsProps> = ({ activeTab, setActiveTab }) => {
    const getTabClassName = (tab: Tab) => {
        const baseClasses = "w-1/5 py-4 px-1 text-center border-b-2 font-medium text-sm text-gray-400 hover:text-gray-200 hover:border-gray-500 transition-colors";
        return activeTab === tab ? `${baseClasses} bg-sky-700 text-white border-sky-500` : baseClasses;
    };

    return (
        <div className="mb-4 border-b border-gray-700">
            <nav className="flex -mb-px" aria-label="Tabs">
                <button
                    className={getTabClassName(Tab.Play)}
                    onClick={() => setActiveTab(Tab.Play)}
                >
                    Play
                </button>
                <button
                    className={getTabClassName(Tab.CharacterInfo)}
                    onClick={() => setActiveTab(Tab.CharacterInfo)}
                >
                    Character Info
                </button>
                <button
                    className={getTabClassName(Tab.Threads)}
                    onClick={() => setActiveTab(Tab.Threads)}
                >
                    Threads
                </button>
                <button
                    className={getTabClassName(Tab.Characters)}
                    onClick={() => setActiveTab(Tab.Characters)}
                >
                    Characters
                </button>
                <button
                    className={getTabClassName(Tab.Settings)}
                    onClick={() => setActiveTab(Tab.Settings)}
                >
                    Settings
                </button>
            </nav>
        </div>
    );
};

export default Tabs;
