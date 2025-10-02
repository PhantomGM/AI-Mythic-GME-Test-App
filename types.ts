
export enum Tab {
    Play = 'play',
    CharacterInfo = 'characterInfo',
    Threads = 'threads',
    Characters = 'characters',
    Settings = 'settings',
}

export interface GameSettings {
    genres: string[];
    gmTone: string;
    gameplayFocus: string[];
    lines: string;
    veils: string;
}

export interface ListItem {
    name: string;
    description: string;
}

export type Thread = ListItem;
export type Character = ListItem;

export interface RandomEvent {
    focus: string;
    meaning: string;
    interpretation: string;
}

export interface CharacterAttributes {
    strength: string;
    dexterity: string;
    constitution: string;
    intelligence: string;
    wisdom: string;
    charisma: string;
}

export interface CharacterSheet {
    attributes: CharacterAttributes;
    skills: ListItem[];
    inventory: ListItem[];
    notes: string;
}

export interface SaveData {
    pcName: string;
    pcDescription: string;
    characterSheet: CharacterSheet;
    chaosFactor: number;
    journal: string;
    threads: Thread[];
    characters: Character[];
    sceneNumber: number;
    settings: GameSettings;
}
