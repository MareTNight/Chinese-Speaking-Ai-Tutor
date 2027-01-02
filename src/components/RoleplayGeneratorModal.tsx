import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Dices, ImagePlus, Loader2, Sparkles, Trash2, X } from 'lucide-react';
import { ROLEPLAY_CATEGORIES, SURPRISE_ROLEPLAY_PROMPTS } from '../data/curriculum';
import { getSurprisePrompts, localizeCategoryLabel } from '../i18n/contentEn';
import { getT } from '../i18n/translations';
import { blobToBase64 } from '../services/geminiAudio';
import { generateRoleplayScenario } from '../services/geminiGenerators';
import type {
  RoleplayCategory,
  RoleplayLevel,
  RoleplayScenario,
  TutorSettings,
} from '../types/tutor';

interface RoleplayGeneratorModalProps {
  isOpen: boolean;
  settings: TutorSettings;
  onCreated: (scenario: RoleplayScenario) => void;
  onOpenSettings: () => void;
  onClose: () => void;
}

const LEVELS: RoleplayLevel[] = ['HSK 1-2', 'HSK 3', 'HSK 4+'];

export function RoleplayGeneratorModal({
  isOpen,
  settings,
  onCreated,
  onOpenSettings,
  onClose,
}: RoleplayGeneratorModalProps) {
  const uiLanguage = settings.uiLanguage;
  const t = getT(uiLanguage);
  const tr = t.roleplay;

  const [topicPrompt, setTopicPrompt] = useState('');
  const [level, setLevel] = useState<RoleplayLevel>('HSK 3');
  const [category, setCategory] = useState<RoleplayCategory>('daily');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  previewUrlRef.current = imagePreviewUrl;

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isGenerating) onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isGenerating, isOpen, onClose]);

  if (!isOpen) return null;

  const clearImage = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setImageFile(null);
    setImagePreviewUrl(null);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError(tr.genImageInvalid);
      return;
    }
    clearImage();
    setError(null);
    setImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
  };

  const handleSurpriseMe = () => {
    const prompts = getSurprisePrompts(SURPRISE_ROLEPLAY_PROMPTS, uiLanguage);
    const picked = prompts[Math.floor(Math.random() * prompts.length)];
    setTopicPrompt(picked.topic);
    setLevel(picked.level);
    setCategory(picked.category);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!settings.apiKey.trim()) {
      setError(tr.genNeedKey);
      onOpenSettings();
      return;
    }

    const prompts = getSurprisePrompts(SURPRISE_ROLEPLAY_PROMPTS, uiLanguage);
    const cleanTopic =
      topicPrompt.trim() ||
      (imageFile
        ? uiLanguage === 'en'
          ? 'Create a realistic Mandarin conversation scenario based on the attached photo'
          : 'Tạo tình huống giao tiếp thực tế dựa trên nội dung bức ảnh đính kèm'
        : prompts[0].topic);

    setIsGenerating(true);
    try {
      let imageBase64: string | undefined;
      let imageMimeType: string | undefined;
      if (imageFile) {
        imageBase64 = await blobToBase64(imageFile);
        imageMimeType = imageFile.type || 'image/jpeg';
      }

      const scenario = await generateRoleplayScenario({
        apiKey: settings.apiKey,
        model: settings.model,
        topicPrompt: cleanTopic,
        level,
        category,
        imageBase64,
        imageMimeType,
        uiLanguage,
      });

      clearImage();
      setTopicPrompt('');
      onCreated(scenario);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : tr.genError);
    } finally {
      setIsGenerating(false);
    }
  };

  const selectableCategories = ROLEPLAY_CATEGORIES.filter((c) => c.id !== 'all');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rp-generator-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-stone-200 bg-white p-4 pb-safe shadow-2xl animate-fade-in sm:rounded-2xl sm:p-6 dark:border-stone-700 dark:bg-[#161B24]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-stone-100 pb-4 dark:border-stone-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#C83E37]/10 text-[#C83E37] dark:bg-rose-500/20 dark:text-rose-300">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="rp-generator-title"
                className="text-lg font-bold text-stone-900 dark:text-stone-100"
              >
                {tr.genModalTitle}
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">{tr.genModalSub}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr.genCloseAria}
            className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="rp-topic-input"
                className="text-sm font-semibold text-stone-800 dark:text-stone-200"
              >
                {tr.genTopicLabel}
              </label>
              <button
                type="button"
                onClick={handleSurpriseMe}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
              >
                <Dices className="h-3.5 w-3.5" />
                <span>{tr.genSurpriseBtn}</span>
              </button>
            </div>
            <textarea
              id="rp-topic-input"
              rows={3}
              value={topicPrompt}
              onChange={(e) => setTopicPrompt(e.target.value)}
              placeholder={tr.genTopicPlaceholder}
              className="w-full rounded-xl border border-stone-300 bg-stone-50/70 px-3.5 py-2.5 text-sm text-stone-900 outline-none focus:border-[#C83E37] focus:bg-white dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 text-xs font-semibold text-stone-700 dark:text-stone-300">
                {tr.genLevelLabel}
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {LEVELS.map((lv) => (
                  <button
                    key={lv}
                    type="button"
                    onClick={() => setLevel(lv)}
                    className={`rounded-lg border py-1.5 text-xs font-semibold transition ${
                      level === lv
                        ? 'border-[#C83E37] bg-[#C83E37] text-white'
                        : 'border-stone-200 bg-stone-50 text-stone-600 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300'
                    }`}
                  >
                    {lv}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="rp-cat-select"
                className="mb-1.5 block text-xs font-semibold text-stone-700 dark:text-stone-300"
              >
                {tr.genCategoryLabel}
              </label>
              <select
                id="rp-cat-select"
                value={category}
                onChange={(e) => setCategory(e.target.value as RoleplayCategory)}
                className="w-full rounded-lg border border-stone-300 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-800 outline-none focus:border-[#C83E37] dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
              >
                {selectableCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {localizeCategoryLabel(c, uiLanguage)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Praktika-style Multimodal Scene Image Upload */}
          <div className="rounded-xl border border-dashed border-stone-300 bg-[#FAF8F5] p-3.5 dark:border-stone-700 dark:bg-stone-800/50">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-stone-700 dark:text-stone-200">
                <ImagePlus className="h-4 w-4 text-[#C83E37] dark:text-rose-400" />
                <span>{tr.genImageLabel}</span>
              </div>
              {imagePreviewUrl ? (
                <button
                  type="button"
                  onClick={clearImage}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{tr.genRemoveImage}</span>
                </button>
              ) : (
                <label className="cursor-pointer rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-stone-600 dark:bg-stone-900 dark:text-stone-200">
                  {tr.genPickImage}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              )}
            </div>
            {imagePreviewUrl && (
              <img
                src={imagePreviewUrl}
                alt={tr.genImageAlt}
                className="mt-2.5 max-h-36 rounded-lg border border-stone-200 object-cover dark:border-stone-700"
              />
            )}
          </div>

          {error && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-200">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-stone-100 pt-4 dark:border-stone-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-200 px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={isGenerating}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#D9483F] to-[#B5322C] px-5 py-2 text-sm font-bold text-white shadow-xs transition hover:brightness-105 disabled:opacity-60"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{tr.genLoading}</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>{tr.genSubmitBtn}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
