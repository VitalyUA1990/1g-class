import { useEffect, useRef, useState } from 'react';
import { BookOpen, FileText, Plus, Trash2, Volume2 } from 'lucide-react';
import { TEXTBOOKS } from '../data/curriculum';
import { ZOOM_MEETING } from '../data/scheduleAndCalendar';
import { SubjectId, TextbookItem } from '../types';
import { speakText } from '../utils/speech';
import { PdfReader } from './PdfReader';

interface TextbooksViewProps {
  customTextbooks: TextbookItem[];
  initialPdfUrl?: string | null;
  backSignal?: number;
  onPdfOpenChange?: (isOpen: boolean) => void;
  onSaveCustomTextbooks: (books: TextbookItem[]) => void;
  onOpenTopicTest: (topicId: string) => void;
}

const SUBJECT_FILTERS: Array<{ id: 'all' | SubjectId; label: string }> = [
  { id: 'all', label: 'Усі предмети' },
  { id: 'ukrainian', label: 'Українська мова' },
  { id: 'math', label: 'Математика' },
  { id: 'nature', label: 'Я досліджую світ' },
  { id: 'english', label: 'Англійська мова' },
];

export function TextbooksView({
  customTextbooks,
  initialPdfUrl,
  backSignal = 0,
  onPdfOpenChange,
  onSaveCustomTextbooks,
  onOpenTopicTest,
}: TextbooksViewProps) {
  const allBooks = [...TEXTBOOKS, ...customTextbooks];
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectId>('all');
  const [selectedBookId, setSelectedBookId] = useState<string>(allBooks[0].id);
  const [activePdf, setActivePdf] = useState<{ url: string; title: string; page: number } | null>(
    initialPdfUrl
      ? { url: initialPdfUrl, title: 'Розклад уроків 1-Г на тиждень', page: 1 }
      : null
  );

  // Add custom textbook form
  const [showAddBook, setShowAddBook] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newAuthors, setNewAuthors] = useState('');
  const [newSubject, setNewSubject] = useState<SubjectId>('ukrainian');
  const [newPdfUrl, setNewPdfUrl] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const lastHandledBackRef = useRef(backSignal);

  useEffect(() => {
    onPdfOpenChange?.(activePdf !== null);
  }, [activePdf, onPdfOpenChange]);

  useEffect(() => {
    if (backSignal > lastHandledBackRef.current) {
      lastHandledBackRef.current = backSignal;
      if (activePdf) {
        setActivePdf(null);
      } else if (showAddBook) {
        setShowAddBook(false);
      }
    }
  }, [backSignal, activePdf, showAddBook]);

  const filteredBooks =
    subjectFilter === 'all'
      ? allBooks
      : allBooks.filter((book) => book.subject === subjectFilter);

  const selectedBook =
    filteredBooks.find((b) => b.id === selectedBookId) ?? filteredBooks[0] ?? allBooks[0];

  const handleAddBook = () => {
    if (!newTitle.trim() || !newPdfUrl.trim()) return;
    const custom: TextbookItem = {
      id: `custom-book-${Date.now()}`,
      title: newTitle.trim(),
      authors: newAuthors.trim() || 'Додано вчителем / батьками',
      year: 2026,
      subject: newSubject,
      pagesCount: 1,
      pdfUrl: newPdfUrl.trim(),
      coverAccent: 'from-blue-600 to-amber-500',
      description: newDesc.trim() || 'Додатковий навчальний посібник 1-Г класу.',
      topics: [],
    };
    onSaveCustomTextbooks([...customTextbooks, custom]);
    setSelectedBookId(custom.id);
    setNewTitle('');
    setNewAuthors('');
    setNewPdfUrl('');
    setNewDesc('');
    setShowAddBook(false);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            Бібліотека підручників Ніки · 1-Г
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Усі шкільні PDF-підручники доступні 100% офлайн без інтернету, з переліком тем та тестами
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              setActivePdf({
                url: ZOOM_MEETING.schedulePdfUrl,
                title: 'Розклад уроків на тиждень (PDF)',
                page: 1,
              })
            }
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            <FileText className="h-4 w-4 text-[#0057B7]" aria-hidden="true" />
            PDF Розкладу
          </button>
          <button
            type="button"
            onClick={() => setShowAddBook((v) => !v)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#0057B7] px-4 py-2 text-xs font-bold text-white hover:bg-blue-800"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Додати підручник
          </button>
        </div>
      </div>

      {/* Subject filter */}
      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1">
        {SUBJECT_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setSubjectFilter(f.id)}
            className={`min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
              subjectFilter === f.id
                ? 'bg-white text-[#0057B7] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Add Textbook Drawer */}
      {showAddBook && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-slate-900">
            Додати власний підручник або посібник (PDF)
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Назва підручника"
              className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm"
            />
            <input
              type="text"
              value={newAuthors}
              onChange={(e) => setNewAuthors(e.target.value)}
              placeholder="Автор(и)"
              className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm"
            />
            <select
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value as SubjectId)}
              className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="ukrainian">Українська мова</option>
              <option value="math">Математика</option>
              <option value="nature">Я досліджую світ</option>
              <option value="english">Англійська мова</option>
            </select>
            <input
              type="text"
              value={newPdfUrl}
              onChange={(e) => setNewPdfUrl(e.target.value)}
              placeholder="Шлях (./assets/aistudio/...) або оберіть файл нижче"
              className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3 font-bold text-[#0057B7] hover:bg-blue-50">
              <span>Обрати локальний PDF-файл з пристрою</span>
              <input
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  if (!newTitle.trim()) {
                    setNewTitle(file.name.replace(/\.pdf$/i, ''));
                  }
                  const blobUrl = URL.createObjectURL(file);
                  setNewPdfUrl(blobUrl);
                }}
              />
            </label>
          </div>
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Короткий опис..."
            className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
          />
          <button
            type="button"
            onClick={handleAddBook}
            className="min-h-[42px] rounded-xl bg-emerald-600 px-5 text-xs font-bold text-white"
          >
            Зберегти підручник
          </button>
        </div>
      )}

      {/* Embedded Fullscreen PDF Reader */}
      {activePdf && (
        <PdfReader
          url={activePdf.url}
          title={activePdf.title}
          initialPage={activePdf.page}
          onClose={() => setActivePdf(null)}
        />
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Textbook shelf */}
        <div className="space-y-3 lg:col-span-5">
          {filteredBooks.map((book) => {
            const isSelected = selectedBook.id === book.id;
            const isCustom = book.id.startsWith('custom-book-');
            return (
              <div
                key={book.id}
                className={`rounded-2xl border p-4 transition-colors ${
                  isSelected
                    ? 'border-[#0057B7] bg-blue-50/50'
                    : 'border-slate-200 bg-white hover:border-blue-300'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedBookId(book.id)}
                  className="flex w-full items-start gap-4 text-left"
                >
                  <div
                    className={`flex h-16 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${book.coverAccent} text-white`}
                  >
                    <BookOpen className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-slate-500 tabular-nums">
                      {book.authors} · {book.year} · {book.pagesCount} с.
                    </div>
                    <h2 className="mt-1 font-display text-base font-bold text-slate-900">
                      {book.title}
                    </h2>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-600">{book.description}</p>
                  </div>
                </button>
                {isCustom && (
                  <div className="mt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        onSaveCustomTextbooks(customTextbooks.filter((b) => b.id !== book.id))
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Видалити
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Textbook Details + Topics */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <div className="text-xs font-medium text-slate-500 tabular-nums">
                {selectedBook.authors} · {selectedBook.year} рік · {selectedBook.pagesCount} стор.
              </div>
              <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
                {selectedBook.title}
              </h2>
              <p className="mt-2 text-sm text-slate-600">{selectedBook.description}</p>
            </div>

            <button
              type="button"
              onClick={() =>
                setActivePdf({
                  url: selectedBook.pdfUrl,
                  title: selectedBook.title,
                  page: 1,
                })
              }
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0057B7] px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              Читати PDF
            </button>
          </div>

          <div className="mt-6 space-y-4">
            <h3 className="font-display text-base font-bold text-slate-900">
              Розділи й теми підручника ({selectedBook.topics.length})
            </h3>
            {selectedBook.topics.length === 0 ? (
              <p className="text-sm text-slate-500">
                Відкрийте PDF-файл кнопкою «Читати PDF» для перегляду сторінок.
              </p>
            ) : (
              selectedBook.topics.map((topic) => (
                <div
                  key={topic.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-[#0057B7]">{topic.pages}</div>
                      <h4 className="font-display text-base font-bold text-slate-900">
                        {topic.illustrationEmoji} {topic.title}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        speakText(`${topic.title}. ${topic.summary}. ${topic.keyRule}`, 'uk-UA')
                      }
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-[#0057B7]" aria-hidden="true" />
                      Слухати
                    </button>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-700">{topic.summary}</p>
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs font-semibold text-amber-950">
                    Правило: {topic.keyRule}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setActivePdf({
                          url: selectedBook.pdfUrl,
                          title: selectedBook.title,
                          page: topic.startPage,
                        })
                      }
                      className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-100"
                    >
                      Відкрити в PDF (с. {topic.startPage})
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenTopicTest(topic.id)}
                      className="min-h-[38px] rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-900 hover:bg-amber-300"
                    >
                      Тест 15 запитань за темою
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
