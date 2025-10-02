
import React from 'react';
import ChaosFactor from './ChaosFactor';
import SceneControl from './SceneControl';
import AdventureJournal from './AdventureJournal';
import ChatInput from './ChatInput';
import DiceRoller from './DiceRoller';

interface PlayTabProps {
    pcName: string;
    chaosFactor: number;
    setChaosFactor: (value: number) => void;
    expectedScene: string;
    setExpectedScene: (value: string) => void;
    onSuggestScene: () => void;
    onTestScene: () => void;
    onEndScene: () => void;
    journal: string;
    journalRef: React.RefObject<HTMLTextAreaElement>;
    onChatSubmit: (input: string) => void;
    isLoading: Record<string, boolean>;
    logToJournal: (text: string) => void;
}

const PlayTab: React.FC<PlayTabProps> = (props) => {
    return (
        <div className="tab-content active">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-1 space-y-6">
                    <ChaosFactor
                        chaosFactor={props.chaosFactor}
                        setChaosFactor={props.setChaosFactor}
                    />
                    <SceneControl
                        expectedScene={props.expectedScene}
                        setExpectedScene={props.setExpectedScene}
                        onSuggestScene={props.onSuggestScene}
                        onTestScene={props.onTestScene}
                        onEndScene={props.onEndScene}
                        isLoading={!!props.isLoading['suggestScene'] || !!props.isLoading['testScene']}
                    />
                    <DiceRoller logToJournal={props.logToJournal} />
                </div>

                <div className="lg:col-span-2 space-y-6">
                    <AdventureJournal journal={props.journal} journalRef={props.journalRef} />
                    <ChatInput
                        onSubmit={props.onChatSubmit}
                        isLoading={!!props.isLoading['chat']}
                    />
                </div>
            </div>
        </div>
    );
};

export default PlayTab;
