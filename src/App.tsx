import { useEffect, useMemo, useState } from 'react';
import { AvatarId, getPhraseById } from './data/signLibrary';
import { SavedVocabWord, UserLanguagePrefs } from './utils/languageLearning';
import {
  loadPersistedState,
  resetAllLocalData,
  saveActivePhrase,
  saveAvatarSelection,
  saveLanguagePrefs,
  saveUserPreferences,
  saveVocabList,
} from './utils/storage';
import { SimpleVideoPlatform } from './components/SimpleVideoPlatform';
import { WidgetSetupScreen } from './components/WidgetSetupScreen';
import { AvatarDemoScreen } from './components/AvatarDemoScreen';

type AppView = 'main' | 'widget' | 'demo';

export default function App() {
  const initialState = useMemo(() => loadPersistedState(), []);

  const initialQuery = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return {
      autostart: params.get('autostart') === '1',
      phrase: params.get('phrase'),
      shareUrl: params.get('share_url') ?? '',
    };
  }, []);

  const [view, setView] = useState<AppView>(() =>
    initialQuery.autostart ? 'demo' : 'main'
  );
  const [selectedAvatar, setSelectedAvatar] = useState<AvatarId>(
    initialState.selectedAvatar ?? 'male'
  );
  const [activePhraseId, setActivePhraseId] = useState<string>(() =>
    initialQuery.phrase
      ? getPhraseById(initialQuery.phrase).id
      : initialState.activePhraseId
  );
  const [displayName, setDisplayName] = useState<string>(initialState.displayName);
  const [languagePrefs, setLanguagePrefs] = useState<UserLanguagePrefs>(
    initialState.languagePrefs
  );
  const [savedVocab, setSavedVocab] = useState<SavedVocabWord[]>(
    initialState.savedVocab
  );

  const activePhrase = useMemo(
    () => getPhraseById(activePhraseId),
    [activePhraseId]
  );

  useEffect(() => {
    document.body.dataset.screen = view;
    document.body.dataset.avatar = selectedAvatar;
  }, [view, selectedAvatar]);

  const handleSaveAvatar = (avatar: AvatarId) => {
    setSelectedAvatar(avatar);
    saveAvatarSelection(avatar, activePhraseId);
  };

  const handleSelectPhrase = (phraseId: string) => {
    const resolved = getPhraseById(phraseId).id;
    setActivePhraseId(resolved);
    saveActivePhrase(selectedAvatar, resolved);
  };

  const handleSaveDisplayName = (name: string) => {
    setDisplayName(name);
    saveUserPreferences({ displayName: name });
  };

  const handleSaveLanguagePrefs = (prefs: UserLanguagePrefs) => {
    setLanguagePrefs(prefs);
    saveLanguagePrefs(prefs);
    saveUserPreferences({ preferredTargetLanguage: prefs.nativeLanguage });
  };

  const handleSaveVocabWord = (word: SavedVocabWord) => {
    setSavedVocab((prev) => {
      const key = word.word.trim().toLowerCase();
      const exists = prev.some((w) => w.word.trim().toLowerCase() === key);
      const next = exists
        ? prev.map((w) =>
            w.word.trim().toLowerCase() === key ? { ...word, id: w.id } : w
          )
        : [word, ...prev];
      saveVocabList(next);
      return next;
    });
  };

  const handleDeleteVocabWord = (id: string) => {
    setSavedVocab((prev) => {
      const next = prev.filter((w) => w.id !== id);
      saveVocabList(next);
      return next;
    });
  };

  const handleResetAll = () => {
    resetAllLocalData();
    const fresh = loadPersistedState();
    setSelectedAvatar('male');
    setActivePhraseId('hello_how_are_you');
    setDisplayName('');
    setLanguagePrefs(fresh.languagePrefs);
    setSavedVocab([]);
    setView('main');
  };

  if (view === 'widget') {
    return (
      <WidgetSetupScreen
        avatarId={selectedAvatar}
        activePhrase={activePhrase}
        languageMode={initialState.widgetLanguageMode}
        onTapWidgetOpenDemo={() => setView('demo')}
        onNavigate={() => setView('main')}
      />
    );
  }

  if (view === 'demo') {
    return (
      <AvatarDemoScreen
        avatarId={selectedAvatar}
        activePhrase={activePhrase}
        onSelectPhrase={handleSelectPhrase}
        onBackToHome={() => setView('main')}
        onSwitchAvatar={() =>
          handleSaveAvatar(selectedAvatar === 'male' ? 'female' : 'male')
        }
      />
    );
  }

  return (
    <SimpleVideoPlatform
      avatarId={selectedAvatar}
      displayName={displayName}
      languagePrefs={languagePrefs}
      savedVocab={savedVocab}
      savedVideos={initialState.savedVideos}
      initialShareUrl={initialQuery.shareUrl}
      onSaveAvatar={handleSaveAvatar}
      onSaveDisplayName={handleSaveDisplayName}
      onSaveLanguagePrefs={handleSaveLanguagePrefs}
      onSaveVocabWord={handleSaveVocabWord}
      onDeleteVocabWord={handleDeleteVocabWord}
      onOpenWidgetGuide={() => setView('widget')}
      onOpenFull3D={(phraseId) => {
        handleSelectPhrase(phraseId);
        setView('demo');
      }}
      onResetAll={handleResetAll}
    />
  );
}
