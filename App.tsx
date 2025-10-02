
import React, { useState, useCallback, useRef } from 'react';
import { Tab, GameSettings, Thread, Character, RandomEvent, CharacterSheet, ListItem, SaveData } from './types';
import { FATE_CHART, EVENT_FOCUS_TABLE, SCENE_ADJUSTMENT_TABLE, MEANING_TABLES } from './constants';
import { 
    getPCDescription, 
    getElaboratedListItem, 
    getSceneSuggestion, 
    getSceneNarrative, 
    getChatResponse, 
    getEventInterpretation 
} from './services/geminiService';
import Header from './components/Header';
import Tabs from './components/Tabs';
import PlayTab from './components/PlayTab';
import SettingsTab from './components/SettingsTab';
import ThreadsTab from './components/ThreadsTab';
import CharactersTab from './components/CharactersTab';
import EventModal from './components/EventModal';
import EndSceneModal from './components/EndSceneModal';
import CharacterInfoTab from './components/CharacterInfoTab';

const App: React.FC = () => {
    const [activeTab, setActiveTab] = useState<Tab>(Tab.Play);
    
    // Game State
    const [pcName, setPcName] = useState<string>('');
    const [pcDescription, setPcDescription] = useState<string>('');
    const [characterSheet, setCharacterSheet] = useState<CharacterSheet>({
        attributes: { strength: '10', dexterity: '10', constitution: '10', intelligence: '10', wisdom: '10', charisma: '10' },
        skills: [],
        inventory: [],
        notes: ''
    });
    const [chaosFactor, setChaosFactor] = useState<number>(5);
    const [journal, setJournal] = useState<string>("Welcome to the AI-Enhanced Mythic GME Assistant!\nTo start a new scene, type a description in the 'Scene Control' box and press 'Start Scene'. Then, use the chat box below to play!\n\n");
    const [threads, setThreads] = useState<Thread[]>([]);
    const [characters, setCharacters] = useState<Character[]>([]);
    const [sceneNumber, setSceneNumber] = useState<number>(1);
    const [expectedScene, setExpectedScene] = useState<string>('');

    // UI State
    const [isLoading, setIsLoading] = useState<Record<string, boolean>>({});
    const [isEventModalOpen, setIsEventModalOpen] = useState<boolean>(false);
    const [isEndSceneModalOpen, setIsEndSceneModalOpen] = useState<boolean>(false);
    const [currentRandomEvent, setCurrentRandomEvent] = useState<RandomEvent | null>(null);

    // Settings
    const [settings, setSettings] = useState<GameSettings>({
        genres: [],
        gmTone: 'Default (Balanced)',
        gameplayFocus: [],
        lines: '',
        veils: '',
    });
    
    const journalRef = useRef<HTMLTextAreaElement>(null);

    const logToJournal = useCallback((text: string) => {
        setJournal(prev => `${prev}${text}\n\n`);
        setTimeout(() => {
            if (journalRef.current) {
                journalRef.current.scrollTop = journalRef.current.scrollHeight;
            }
        }, 0);
    }, []);

    const handleLoading = useCallback((key: string, value: boolean) => {
        setIsLoading(prev => ({ ...prev, [key]: value }));
    }, []);

    const generateRandomEvent = useCallback((isForInterrupt: boolean = false): RandomEvent | null => {
        const d100 = () => Math.floor(Math.random() * 100) + 1;
        const focusRoll = d100();
        let focusItem = EVENT_FOCUS_TABLE.find(item => focusRoll >= item.range[0] && focusRoll <= item.range[1]);
        let focus = focusItem ? focusItem.value : "Current Context";

        if (focus.includes("NPC")) {
            focus = characters.length > 0 ? `${focus}: ${characters[Math.floor(Math.random() * characters.length)].name}` : "Current Context (No NPCs)";
        } else if (focus.includes("Thread")) {
            focus = threads.length > 0 ? `${focus}: ${threads[Math.floor(Math.random() * threads.length)].name}` : "Current Context (No Threads)";
        }

        const meaning1 = MEANING_TABLES.actions1[Math.floor(Math.random() * MEANING_TABLES.actions1.length)];
        const meaning2 = MEANING_TABLES.actions2[Math.floor(Math.random() * MEANING_TABLES.actions2.length)];
        const meaning = `${meaning1} / ${meaning2}`;
        
        const event = { focus, meaning, interpretation: '' };

        if (isForInterrupt) return event;

        setCurrentRandomEvent(event);
        setIsEventModalOpen(true);
        logToJournal(`RANDOM EVENT\nFocus: ${focus}\nMeaning: ${meaning}`);
        return null;
    }, [characters, threads, logToJournal]);

    const handleInterpretEvent = useCallback(async () => {
        if (!currentRandomEvent) return;
        handleLoading('interpretEvent', true);
        try {
            const interpretation = await getEventInterpretation({
                pcName: pcName || 'The Hero',
                focus: currentRandomEvent.focus,
                meaning: currentRandomEvent.meaning,
                journal,
                settings,
            });
            setCurrentRandomEvent(prev => prev ? { ...prev, interpretation } : null);
        } catch (error) {
            console.error(error);
            logToJournal("Error interpreting event with AI.");
        } finally {
            handleLoading('interpretEvent', false);
        }
    }, [currentRandomEvent, pcName, journal, settings, handleLoading, logToJournal]);
    
    const handleDescribePc = useCallback(async () => {
        if (!pcName) {
            setPcDescription("Please enter a name first.");
            return;
        }
        handleLoading('pcDescription', true);
        try {
            const description = await getPCDescription(pcName);
            setPcDescription(description);
            logToJournal(`PC Description for ${pcName}: ${description}`);
        } catch (error) {
            console.error(error);
            setPcDescription("Error generating description.");
        } finally {
            handleLoading('pcDescription', false);
        }
    }, [pcName, handleLoading, logToJournal]);

    const handleAddItem = useCallback(async (type: 'thread' | 'character' | 'skill' | 'inventory', name: string, elaborate: boolean) => {
        if (!name) return;
        const loaderKey = `add-${type}`;
        handleLoading(loaderKey, true);
        try {
            let description = '';
            let finalName = name;
            if (elaborate) {
                const result = await getElaboratedListItem(type, name);
                finalName = result.name;
                description = result.description;
            }

            const newItem: ListItem = { name: finalName, description };

            switch (type) {
                case 'thread':
                    setThreads(prev => [...prev, newItem]);
                    break;
                case 'character':
                    setCharacters(prev => [...prev, newItem]);
                    break;
                case 'skill':
                    setCharacterSheet(prev => ({ ...prev, skills: [...prev.skills, newItem] }));
                    break;
                case 'inventory':
                    setCharacterSheet(prev => ({ ...prev, inventory: [...prev.inventory, newItem] }));
                    break;
            }
            logToJournal(`${type.charAt(0).toUpperCase() + type.slice(1)} Added: "${finalName}${description ? ` - ${description}` : ''}"`);
        } catch (error) {
            console.error(error);
            logToJournal(`Error adding ${type}.`);
        } finally {
            handleLoading(loaderKey, false);
        }
    }, [handleLoading, logToJournal]);

    const handleRemoveItem = useCallback((type: 'thread' | 'character' | 'skill' | 'inventory', index: number) => {
        let removed: ListItem;
        switch (type) {
            case 'thread':
                removed = threads[index];
                setThreads(prev => prev.filter((_, i) => i !== index));
                break;
            case 'character':
                removed = characters[index];
                setCharacters(prev => prev.filter((_, i) => i !== index));
                break;
            case 'skill':
                removed = characterSheet.skills[index];
                setCharacterSheet(prev => ({ ...prev, skills: prev.skills.filter((_, i) => i !== index) }));
                break;
            case 'inventory':
                removed = characterSheet.inventory[index];
                setCharacterSheet(prev => ({ ...prev, inventory: prev.inventory.filter((_, i) => i !== index) }));
                break;
            default:
                return;
        }
        logToJournal(`${type.charAt(0).toUpperCase() + type.slice(1)} Removed: "${removed.name}"`);
    }, [threads, characters, characterSheet, logToJournal]);

    const handleSuggestScene = useCallback(async () => {
        handleLoading('suggestScene', true);
        try {
            const suggestion = await getSceneSuggestion({
                pcName: pcName || 'The Hero',
                threads,
                characters,
                journal,
                settings,
            });
            setExpectedScene(suggestion);
        } catch (error) {
            console.error(error);
            logToJournal("Error suggesting scene.");
        } finally {
            handleLoading('suggestScene', false);
        }
    }, [pcName, threads, characters, journal, settings, handleLoading, logToJournal]);

    const handleTestScene = useCallback(async () => {
        if (!expectedScene) return logToJournal("Please enter an Expected Scene.");
        handleLoading('testScene', true);
        
        const d10 = () => Math.floor(Math.random() * 10) + 1;
        const roll = d10();
        logToJournal(`--- SCENE ${sceneNumber} ---\nTest Scene Roll: ${roll} (CF: ${chaosFactor})`);
        
        let sceneTypeLog: string;
        let narrativeParams: any;

        if (roll > chaosFactor) { // Expected Scene
            sceneTypeLog = `Expected Scene: "${expectedScene}"`;
            narrativeParams = { type: 'expected', expected: expectedScene };
        } else {
            if (roll % 2 === 0) { // Interrupt Scene
                const event = generateRandomEvent(true)!;
                sceneTypeLog = `Interrupt Scene! The expected scene "${expectedScene}" is replaced by a random event.\nRandom Event Details -> Focus: ${event.focus}, Meaning: ${event.meaning}`;
                narrativeParams = { type: 'interrupt', expected: expectedScene, focus: event.focus, meaning: event.meaning };
            } else { // Altered Scene
                const adjustmentRoll = d10();
                let adjustment = SCENE_ADJUSTMENT_TABLE[adjustmentRoll - 1];
                if (adjustment.startsWith("Make 2")) {
                    const adj1 = SCENE_ADJUSTMENT_TABLE[Math.floor(Math.random() * 6)];
                    let adj2;
                    do {
                        adj2 = SCENE_ADJUSTMENT_TABLE[Math.floor(Math.random() * 6)];
                    } while (adj1 === adj2);
                    adjustment = `${adj1} AND ${adj2}`;
                }
                sceneTypeLog = `Altered Scene! The expected scene "${expectedScene}" is altered.\nAlteration: ${adjustment}`;
                narrativeParams = { type: 'altered', expected: expectedScene, adjustment };
            }
        }
        
        logToJournal(sceneTypeLog);
        
        try {
            const response = await getSceneNarrative({
                ...narrativeParams,
                pcName: pcName || 'The Hero',
                journal,
                settings,
            });
            logToJournal(`Scene Intro:\n${response.narrative}`);
            if (response.new_thread_suggestion) {
                handleAddItem('thread', response.new_thread_suggestion, false);
            }
            if (response.new_npc_suggestion) {
                handleAddItem('character', response.new_npc_suggestion, false);
            }
        } catch (error) {
            console.error(error);
            logToJournal("Error generating scene narrative.");
        } finally {
            setExpectedScene('');
            handleLoading('testScene', false);
        }
    }, [expectedScene, sceneNumber, chaosFactor, pcName, journal, settings, logToJournal, handleLoading, generateRandomEvent, handleAddItem]);

    const handleChatSubmit = useCallback(async (input: string) => {
        if (!input) return;
        handleLoading('chat', true);
        logToJournal(`${pcName || 'You'}: ${input}`);

        try {
            const response = await getChatResponse({
                userInput: input,
                pcName: pcName || 'The Hero',
                chaosFactor,
                threads,
                characters,
                journal,
                settings,
            });

            if (response.is_fate_question) {
                const odds = response.determined_odds;
                const cf = chaosFactor;
                const d100 = () => Math.floor(Math.random() * 100) + 1;
                const roll = d100();
                
                const oddsKey = odds as keyof typeof FATE_CHART;
                const cfKey = cf as keyof typeof FATE_CHART[keyof typeof FATE_CHART];
                
                if (!FATE_CHART[oddsKey] || !FATE_CHART[oddsKey][cfKey]) {
                   throw new Error(`Invalid odds or CF combination: ${odds}, ${cf}`);
                }
                const [exYes, yes, exNo] = FATE_CHART[oddsKey][cfKey];
                
                let answer = roll <= exYes ? "Exceptional Yes" : roll <= yes ? "Yes" : roll >= exNo ? "Exceptional No" : "No";
                let mechanicalLog = `FATE: "${input}" (AI Odds: ${odds}, CF: ${cf}) | Roll: ${roll} -> ${answer}`;

                logToJournal(mechanicalLog);

                const narrativeResponse = await getSceneNarrative({
                    type: 'fate',
                    userInput: input,
                    odds,
                    answer,
                    pcName: pcName || 'The Hero',
                    journal,
                    settings,
                });
                logToJournal(`GM: ${narrativeResponse.narrative}`);

                const rollDigits = String(roll).split('').map(Number);
                if (roll > 10 && rollDigits.length === 2 && rollDigits[0] === rollDigits[1] && rollDigits[0] <= cf) {
                    logToJournal(">> RANDOM EVENT TRIGGERED! <<");
                    generateRandomEvent();
                }

            } else {
                logToJournal(`GM: ${response.narrative}`);
                if (response.new_thread_suggestion) handleAddItem('thread', response.new_thread_suggestion, false);
                if (response.new_npc_suggestion) handleAddItem('character', response.new_npc_suggestion, false);
            }
        } catch (error) {
            console.error(error);
            logToJournal(`Error processing chat: ${(error as Error).message}`);
        } finally {
            handleLoading('chat', false);
        }
    }, [pcName, chaosFactor, threads, characters, journal, settings, logToJournal, handleLoading, handleAddItem, generateRandomEvent]);

    const handleEndScene = useCallback((wasInControl: boolean) => {
        let newChaosFactor = chaosFactor;
        if (wasInControl) {
            if (chaosFactor > 1) newChaosFactor--;
            logToJournal(`--- END SCENE ---\nCharacters were in control. Chaos Factor decreases to ${newChaosFactor}.`);
        } else {
            if (chaosFactor < 9) newChaosFactor++;
            logToJournal(`--- END SCENE ---\nCharacters were NOT in control. Chaos Factor increases to ${newChaosFactor}.`);
        }
        setChaosFactor(newChaosFactor);
        setSceneNumber(prev => prev + 1);
        logToJournal(`Starting Scene ${sceneNumber + 1}.`);
        setIsEndSceneModalOpen(false);
    }, [chaosFactor, sceneNumber, logToJournal]);
    
    const handleSaveGame = () => {
        const saveData: SaveData = {
            pcName,
            pcDescription,
            characterSheet,
            chaosFactor,
            journal,
            threads,
            characters,
            sceneNumber,
            settings,
        };

        const dataStr = JSON.stringify(saveData, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `mythic-gme-save-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        logToJournal("Game Saved.");
    };

    const handleLoadGame = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const text = e.target?.result;
                if (typeof text !== 'string') {
                    throw new Error("Failed to read file.");
                }
                const data: SaveData = JSON.parse(text);

                // Basic validation
                if (
                    data.pcName === undefined ||
                    data.characterSheet === undefined ||
                    data.chaosFactor === undefined ||
                    data.journal === undefined ||
                    data.threads === undefined ||
                    data.characters === undefined ||
                    data.sceneNumber === undefined ||
                    data.settings === undefined
                ) {
                    throw new Error("Invalid save file format.");
                }

                // Restore state
                setPcName(data.pcName);
                setPcDescription(data.pcDescription || '');
                setCharacterSheet(data.characterSheet);
                setChaosFactor(data.chaosFactor);
                setJournal(data.journal);
                setThreads(data.threads);
                setCharacters(data.characters);
                setSceneNumber(data.sceneNumber);
                setSettings(data.settings);

                logToJournal("Game Loaded Successfully.");

            } catch (error) {
                console.error("Failed to load game:", error);
                logToJournal(`Error loading game: ${(error as Error).message}`);
            }
        };
        reader.readAsText(file);
        
        event.target.value = ''; // Allow loading the same file again
    };


    return (
        <div className="container mx-auto p-4 max-w-7xl">
            <Header onSaveGame={handleSaveGame} onLoadGame={handleLoadGame} />
            <Tabs activeTab={activeTab} setActiveTab={setActiveTab} />

            <div id="tab-contents">
                {activeTab === Tab.Play && (
                    <PlayTab
                        pcName={pcName}
                        chaosFactor={chaosFactor}
                        setChaosFactor={setChaosFactor}
                        expectedScene={expectedScene}
                        setExpectedScene={setExpectedScene}
                        onSuggestScene={handleSuggestScene}
                        onTestScene={handleTestScene}
                        onEndScene={() => setIsEndSceneModalOpen(true)}
                        journal={journal}
                        journalRef={journalRef}
                        onChatSubmit={handleChatSubmit}
                        isLoading={isLoading}
                        logToJournal={logToJournal}
                    />
                )}
                 {activeTab === Tab.CharacterInfo && (
                    <CharacterInfoTab
                        pcName={pcName}
                        setPcName={setPcName}
                        pcDescription={pcDescription}
                        onDescribePc={handleDescribePc}
                        characterSheet={characterSheet}
                        setCharacterSheet={setCharacterSheet}
                        onAddItem={handleAddItem}
                        onRemoveItem={handleRemoveItem}
                        isLoading={isLoading}
                    />
                )}
                {activeTab === Tab.Threads && (
                    <ThreadsTab
                        threads={threads}
                        onAddItem={handleAddItem}
                        onRemoveItem={handleRemoveItem}
                        isLoading={isLoading}
                    />
                )}
                {activeTab === Tab.Characters && (
                    <CharactersTab
                        characters={characters}
                        onAddItem={handleAddItem}
                        onRemoveItem={handleRemoveItem}
                        isLoading={isLoading}
                    />
                )}
                {activeTab === Tab.Settings && (
                    <SettingsTab settings={settings} setSettings={setSettings} />
                )}
            </div>
            
            {isEventModalOpen && currentRandomEvent && (
                <EventModal
                    event={currentRandomEvent}
                    onClose={() => setIsEventModalOpen(false)}
                    onInterpret={handleInterpretEvent}
                    isLoading={!!isLoading['interpretEvent']}
                />
            )}
            {isEndSceneModalOpen && (
                <EndSceneModal onConfirm={handleEndScene} />
            )}
        </div>
    );
};

export default App;
