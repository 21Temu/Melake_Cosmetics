import { t } from '../i18n';
import { useLanguageStore } from '../store/useLanguageStore';

export default function LanguageSwitcher({ mobile = false }: { mobile?: boolean }) {
  const language = useLanguageStore((state) => state.language);
  const setLanguage = useLanguageStore((state) => state.setLanguage);

  return (
    <div
      role="group"
      aria-label={t('Language')}
      className={`flex shrink-0 items-center rounded-full border border-[#e9e0d8] p-0.5 ${mobile ? 'mx-1' : ''}`}
    >
      {(['en', 'am'] as const).map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => setLanguage(option)}
          aria-pressed={language === option}
          className={`min-w-8 rounded-full px-2 py-1 text-[10px] font-semibold transition-colors ${
            language === option ? 'bg-[#29231f] text-white' : 'text-[#655950] hover:text-[#a77b55]'
          }`}
        >
          {option === 'en' ? 'EN' : 'አማ'}
        </button>
      ))}
    </div>
  );
}
