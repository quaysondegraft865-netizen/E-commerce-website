import React, { useMemo, useState } from 'react';
import { BookPlus, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { LibraryBook, LibraryLoan, StudentProfile } from '../types';

interface LibraryManagerPanelProps {
  books: LibraryBook[];
  loans: LibraryLoan[];
  students: StudentProfile[];
  onAddBook: (book: Omit<LibraryBook, 'id' | 'availableCopies'>) => void;
  onDeleteBook: (bookId: string) => void;
  onIssueBook: (payload: { bookId: string; studentId: string; dueDate: string }) => void;
  onReturnBook: (loanId: string) => void;
}

export const LibraryManagerPanel: React.FC<LibraryManagerPanelProps> = ({
  books,
  loans,
  students,
  onAddBook,
  onDeleteBook,
  onIssueBook,
  onReturnBook,
}) => {
  const [tab, setTab] = useState<'catalog' | 'circulation'>('catalog');
  const [search, setSearch] = useState('');
  const [loanFilter, setLoanFilter] = useState<'all' | 'borrowed' | 'returned'>('borrowed');
  const [addOpen, setAddOpen] = useState(false);
  const [issueOpen, setIssueOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const activeStudents = useMemo(
    () => students.filter((s) => !s.isAlumni && s.inSchool),
    [students]
  );

  const [bookForm, setBookForm] = useState({
    isbn: '',
    title: '',
    author: '',
    category: 'Mathematics',
    courseCode: '',
    shelf: 'A-04',
    totalCopies: 15,
    publishedYear: 2024,
  });

  const defaultDue = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().slice(0, 10);
  }, []);

  const [issueForm, setIssueForm] = useState({
    bookId: books.find((b) => b.availableCopies > 0)?.id || '',
    studentId: activeStudents[0]?.studentId || '',
    dueDate: defaultDue,
  });

  const stats = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const totalCopies = books.reduce((sum, b) => sum + b.totalCopies, 0);
    const availableCopies = books.reduce((sum, b) => sum + b.availableCopies, 0);
    const activeLoans = loans.filter((l) => l.status === 'borrowed');
    const overdue = activeLoans.filter((l) => l.dueDate < today).length;
    return {
      titles: books.length,
      totalCopies,
      availableCopies,
      borrowed: activeLoans.length,
      overdue,
    };
  }, [books, loans]);

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return books.filter(
      (b) =>
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        (b.courseCode || '').toLowerCase().includes(q)
    );
  }, [books, search]);

  const filteredLoans = useMemo(() => {
    const q = search.trim().toLowerCase();
    return loans.filter((l) => {
      if (loanFilter !== 'all' && l.status !== loanFilter) return false;
      if (!q) return true;
      return (
        l.bookTitle.toLowerCase().includes(q) ||
        l.studentName.toLowerCase().includes(q) ||
        l.indexNumber.toLowerCase().includes(q) ||
        l.isbn.toLowerCase().includes(q)
      );
    });
  }, [loans, loanFilter, search]);

  const handleAddBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookForm.title.trim() || !bookForm.author.trim()) return;
    onAddBook({
      ...bookForm,
      isbn: bookForm.isbn.trim() || `978-9988-9-${Math.floor(1000 + Math.random() * 9000)}`,
      title: bookForm.title.trim(),
      author: bookForm.author.trim(),
      courseCode: bookForm.courseCode.trim().toUpperCase() || undefined,
      shelf: bookForm.shelf.trim() || 'GEN',
      totalCopies: Math.max(1, Number(bookForm.totalCopies) || 1),
      publishedYear: Number(bookForm.publishedYear) || 2024,
    });
    setFeedback(`Added "${bookForm.title.trim()}" to the library catalog.`);
    setAddOpen(false);
    setBookForm({
      isbn: '',
      title: '',
      author: '',
      category: 'Mathematics',
      courseCode: '',
      shelf: 'A-04',
      totalCopies: 15,
      publishedYear: 2024,
    });
  };

  const handleIssue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueForm.bookId || !issueForm.studentId) return;
    const book = books.find((b) => b.id === issueForm.bookId);
    const student = activeStudents.find((s) => s.studentId === issueForm.studentId);
    if (!book || book.availableCopies <= 0 || !student) return;
    onIssueBook(issueForm);
    setFeedback(`Issued "${book.title}" to ${student.name} (due ${issueForm.dueDate}).`);
    setIssueOpen(false);
    setTab('circulation');
  };

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#14221B]">
            School Library &amp; Book Circulation
          </h2>
          <p className="text-sm text-[#56665D] mt-0.5">
            Track textbook inventory, shelf locations, student borrowings, due dates, and returns.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setIssueForm((prev) => ({
                ...prev,
                bookId: prev.bookId || books.find((b) => b.availableCopies > 0)?.id || '',
                studentId: prev.studentId || activeStudents[0]?.studentId || '',
              }));
              setIssueOpen((v) => !v);
              setAddOpen(false);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#134229] bg-white border border-[#134229] rounded-[4px] hover:bg-[#EAF2EC] cursor-pointer"
          >
            <BookPlus className="w-3.5 h-3.5" />
            Issue Book
          </button>
          <button
            type="button"
            onClick={() => {
              setAddOpen((v) => !v);
              setIssueOpen(false);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#134229] rounded-[4px] hover:bg-[#0D301D] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Title
          </button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#DFE6E1] rounded-[4px] divide-y lg:divide-y-0 lg:divide-x divide-[#E7EDE9]">
        <div className="p-4">
          <p className="text-xs text-[#56665D]">Catalog Titles</p>
          <p className="font-mono-num text-2xl font-bold text-[#14221B] mt-1">{stats.titles}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#56665D]">Available Copies</p>
          <p className="font-mono-num text-2xl font-bold text-[#134229] mt-1">
            {stats.availableCopies}{' '}
            <span className="text-xs font-normal text-[#56665D]">/ {stats.totalCopies}</span>
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#56665D]">Active Loans</p>
          <p className="font-mono-num text-2xl font-bold text-blue-700 mt-1">{stats.borrowed}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#56665D]">Overdue Returns</p>
          <p className="font-mono-num text-2xl font-bold text-red-700 mt-1">{stats.overdue}</p>
        </div>
      </div>

      {feedback && (
        <div className="flex items-center justify-between px-4 py-2.5 bg-[#EAF2EC] border border-[#C3D8C9] rounded-[4px] text-xs font-medium text-[#134229]">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {addOpen && (
        <form
          onSubmit={handleAddBook}
          className="bg-white border border-[#DFE6E1] rounded-[4px] p-5 space-y-4 text-xs"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#E7EDE9]">
            <h3 className="font-display text-sm font-bold text-[#14221B]">Catalog New Book</h3>
            <button type="button" onClick={() => setAddOpen(false)} className="cursor-pointer">
              <X className="w-4 h-4 text-[#56665D]" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="md:col-span-2 space-y-1">
              <span className="font-medium text-[#2D3C34]">Book Title *</span>
              <input
                required
                value={bookForm.title}
                onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })}
                placeholder="Elective Chemistry for Senior High Schools"
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">ISBN</span>
              <input
                value={bookForm.isbn}
                onChange={(e) => setBookForm({ ...bookForm, isbn: e.target.value })}
                placeholder="978-9988-3-4510-2"
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] font-mono-num"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Author(s) *</span>
              <input
                required
                value={bookForm.author}
                onChange={(e) => setBookForm({ ...bookForm, author: e.target.value })}
                placeholder="A. Osei-Tutu"
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Category</span>
              <input
                value={bookForm.category}
                onChange={(e) => setBookForm({ ...bookForm, category: e.target.value })}
                placeholder="Science / Agriculture"
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Linked Subject Code</span>
              <input
                value={bookForm.courseCode}
                onChange={(e) => setBookForm({ ...bookForm, courseCode: e.target.value })}
                placeholder="SHS1-CHEM"
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] font-mono-num"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Shelf Code</span>
              <input
                value={bookForm.shelf}
                onChange={(e) => setBookForm({ ...bookForm, shelf: e.target.value })}
                placeholder="S-06"
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] font-mono-num"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Total Copies</span>
              <input
                type="number"
                min={1}
                value={bookForm.totalCopies}
                onChange={(e) => setBookForm({ ...bookForm, totalCopies: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] font-mono-num"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Publication Year</span>
              <input
                type="number"
                min={1980}
                max={2030}
                value={bookForm.publishedYear}
                onChange={(e) =>
                  setBookForm({ ...bookForm, publishedYear: Number(e.target.value) })
                }
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] font-mono-num"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="px-4 py-2 text-[#4B5B52] border border-[#CED7D1] rounded-[4px] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 font-semibold text-white bg-[#134229] rounded-[4px] cursor-pointer"
            >
              Save Title
            </button>
          </div>
        </form>
      )}

      {issueOpen && (
        <form
          onSubmit={handleIssue}
          className="bg-white border border-[#DFE6E1] rounded-[4px] p-5 space-y-4 text-xs"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#E7EDE9]">
            <h3 className="font-display text-sm font-bold text-[#14221B]">
              Issue Book to Student
            </h3>
            <button type="button" onClick={() => setIssueOpen(false)} className="cursor-pointer">
              <X className="w-4 h-4 text-[#56665D]" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Book Title *</span>
              <select
                required
                value={issueForm.bookId}
                onChange={(e) => setIssueForm({ ...issueForm, bookId: e.target.value })}
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white"
              >
                {books
                  .filter((b) => b.availableCopies > 0)
                  .map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title} ({b.availableCopies} avail.)
                    </option>
                  ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Student *</span>
              <select
                required
                value={issueForm.studentId}
                onChange={(e) => setIssueForm({ ...issueForm, studentId: e.target.value })}
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white"
              >
                {activeStudents.slice(0, 80).map((s) => (
                  <option key={s.studentId} value={s.studentId}>
                    {s.name} ({s.indexNumber})
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Return Due Date *</span>
              <input
                required
                type="date"
                value={issueForm.dueDate}
                onChange={(e) => setIssueForm({ ...issueForm, dueDate: e.target.value })}
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIssueOpen(false)}
              className="px-4 py-2 text-[#4B5B52] border border-[#CED7D1] rounded-[4px] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 font-semibold text-white bg-[#134229] rounded-[4px] cursor-pointer"
            >
              Confirm Loan
            </button>
          </div>
        </form>
      )}

      <div className="inline-flex bg-[#EEF2EF] p-0.5 rounded-[4px] text-xs">
        <button
          type="button"
          onClick={() => {
            setTab('catalog');
            setSearch('');
          }}
          className={`px-3.5 py-1.5 rounded-[3px] font-medium cursor-pointer ${
            tab === 'catalog' ? 'bg-white text-[#134229] shadow-xs' : 'text-[#56665D]'
          }`}
        >
          Book Catalog ({books.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('circulation');
            setSearch('');
          }}
          className={`px-3.5 py-1.5 rounded-[3px] font-medium cursor-pointer ${
            tab === 'circulation' ? 'bg-white text-[#134229] shadow-xs' : 'text-[#56665D]'
          }`}
        >
          Circulation &amp; Loans ({loans.length})
        </button>
      </div>

      <div className="bg-white border border-[#DFE6E1] rounded-[4px]">
        <div className="p-4 border-b border-[#E7EDE9] flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6B7B72] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                tab === 'catalog'
                  ? 'Search title, author, ISBN, category, or subject code...'
                  : 'Search borrower name, index number, or book title...'
              }
              className="w-full pl-9 pr-3 py-2 text-xs border border-[#CED7D1] rounded-[4px]"
            />
          </div>
          {tab === 'circulation' && (
            <div className="inline-flex bg-[#EEF2EF] p-0.5 rounded-[4px] text-xs">
              {(['borrowed', 'returned', 'all'] as const).map((lf) => (
                <button
                  key={lf}
                  type="button"
                  onClick={() => setLoanFilter(lf)}
                  className={`px-2.5 py-1.5 rounded-[3px] font-medium capitalize cursor-pointer ${
                    loanFilter === lf ? 'bg-white text-[#134229] shadow-xs' : 'text-[#56665D]'
                  }`}
                >
                  {lf}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          {tab === 'catalog' ? (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F6F8F6] text-[#4B5B52] border-b border-[#E7EDE9]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Title &amp; Author</th>
                  <th className="py-3 px-4 font-semibold">ISBN / Subject</th>
                  <th className="py-3 px-4 font-semibold">Shelf</th>
                  <th className="py-3 px-4 font-semibold text-center">Availability</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EDE9]">
                {filteredBooks.map((b) => (
                  <tr key={b.id} className="hover:bg-[#FAFBF9]">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#14221B]">{b.title}</p>
                      <p className="text-[11px] text-[#56665D] mt-0.5">
                        {b.author} · {b.category} · {b.publishedYear}
                      </p>
                    </td>
                    <td className="py-3 px-4 font-mono-num text-[#2D3C34]">
                      {b.isbn}
                      {b.courseCode && (
                        <span className="block text-[11px] text-[#134229]">{b.courseCode}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono-num text-[#2D3C34]">{b.shelf}</td>
                    <td className="py-3 px-4 text-center font-mono-num font-semibold">
                      <span className={b.availableCopies === 0 ? 'text-red-700' : 'text-[#134229]'}>
                        {b.availableCopies}
                      </span>{' '}
                      <span className="text-[#56665D] font-normal">/ {b.totalCopies}</span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={b.availableCopies <= 0}
                          onClick={() => {
                            setIssueForm({
                              bookId: b.id,
                              studentId: activeStudents[0]?.studentId || '',
                              dueDate: defaultDue,
                            });
                            setIssueOpen(true);
                          }}
                          className="px-2.5 py-1 text-[11px] font-medium border border-[#CED7D1] text-[#2D3C34] rounded-[3px] hover:bg-[#F4F7F5] disabled:opacity-40 cursor-pointer"
                        >
                          Issue
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteBook(b.id);
                            setFeedback(`Removed "${b.title}" from catalog.`);
                          }}
                          className="p-1.5 text-[#56665D] hover:text-red-700 hover:bg-red-50 rounded-[3px] cursor-pointer"
                          aria-label={`Delete ${b.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F6F8F6] text-[#4B5B52] border-b border-[#E7EDE9]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Borrower</th>
                  <th className="py-3 px-4 font-semibold">Book Title</th>
                  <th className="py-3 px-4 font-semibold">Issued / Due</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EDE9]">
                {filteredLoans.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-[#56665D]">
                      No loan records match this filter.
                    </td>
                  </tr>
                ) : (
                  filteredLoans.map((l) => {
                    const isOverdue = l.status === 'borrowed' && l.dueDate < today;
                    return (
                      <tr key={l.id} className="hover:bg-[#FAFBF9]">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-[#14221B]">{l.studentName}</p>
                          <p className="font-mono-num text-[11px] text-[#56665D]">{l.indexNumber}</p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-medium text-[#2D3C34]">{l.bookTitle}</p>
                          <p className="font-mono-num text-[11px] text-[#56665D]">{l.isbn}</p>
                        </td>
                        <td className="py-3 px-4 font-mono-num text-[#2D3C34] whitespace-nowrap">
                          {l.issuedDate} → {l.dueDate}
                          {l.returnedDate && (
                            <span className="block text-[11px] text-[#56665D]">
                              Returned {l.returnedDate}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap font-semibold">
                          <span
                            className={
                              l.status === 'returned'
                                ? 'text-[#56665D]'
                                : isOverdue
                                ? 'text-red-700'
                                : 'text-[#134229]'
                            }
                          >
                            {l.status === 'returned'
                              ? 'Returned'
                              : isOverdue
                              ? 'Overdue'
                              : 'Borrowed'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {l.status === 'borrowed' ? (
                            <button
                              type="button"
                              onClick={() => {
                                onReturnBook(l.id);
                                setFeedback(`Marked "${l.bookTitle}" as returned.`);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-[#134229] text-white rounded-[3px] hover:bg-[#0D301D] cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              Return
                            </button>
                          ) : (
                            <span className="text-[11px] text-[#7A8A81]">Completed</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
