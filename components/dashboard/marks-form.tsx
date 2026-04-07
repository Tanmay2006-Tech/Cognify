// components/dashboard/marks-form.tsx
'use client';
import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Trash2, Upload, FileSpreadsheet, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { toast } from '@/components/ui/use-toast';
import { parseCSV, generateCSVTemplate } from '@/lib/utils';

interface SubjectRow {
  id: string;
  subject: string;
  marks: string;
  maxMarks: string;
}

const defaultRow = (): SubjectRow => ({
  id: crypto.randomUUID(),
  subject: '',
  marks: '',
  maxMarks: '100',
});

export function MarksForm() {
  const router = useRouter();
  const [rows, setRows] = useState<SubjectRow[]>([defaultRow(), defaultRow(), defaultRow()]);
  const [exam, setExam] = useState('');
  const [semester, setSemester] = useState('');
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [csvContent, setCsvContent] = useState('');

  // ── Manual row management ──────────────────────────────
  const updateRow = (id: string, field: keyof SubjectRow, value: string) => {
    setRows(prev => prev.map(r => r.id === id ? { ...r, [field]: value } : r));
  };

  const addRow = () => setRows(prev => [...prev, defaultRow()]);
  const removeRow = (id: string) => {
    if (rows.length > 1) setRows(prev => prev.filter(r => r.id !== id));
  };

  // ── CSV drop zone ──────────────────────────────────────
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file && file.name.endsWith('.csv')) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const text = ev.target?.result as string;
        setCsvContent(text);
        const parsed = parseCSV(text);
        if (parsed.length > 0) {
          setRows(parsed.map(p => ({
            id: crypto.randomUUID(),
            subject: p.subject,
            marks: p.marks.toString(),
            maxMarks: (p.maxMarks || 100).toString(),
          })));
          toast({ title: 'CSV loaded!', description: `${parsed.length} subjects imported.`, variant: 'success' as any });
        }
      };
      reader.readAsText(file);
    }
  }, []);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const parsed = parseCSV(text);
      if (parsed.length > 0) {
        setRows(parsed.map(p => ({
          id: crypto.randomUUID(),
          subject: p.subject,
          marks: p.marks.toString(),
          maxMarks: (p.maxMarks || 100).toString(),
        })));
        toast({ title: 'CSV loaded!', description: `${parsed.length} subjects imported.`, variant: 'success' as any });
      }
    };
    reader.readAsText(file);
  };

  // ── Submit ─────────────────────────────────────────────
  const handleSubmit = async () => {
    const validRows = rows.filter(r => r.subject.trim() && r.marks.trim());
    if (validRows.length === 0) {
      toast({ title: 'No data', description: 'Please add at least one subject with marks.', variant: 'destructive' });
      return;
    }

    const subjects = validRows.map(r => ({
      subject: r.subject.trim(),
      marks: parseFloat(r.marks),
      maxMarks: parseFloat(r.maxMarks) || 100,
    }));

    if (subjects.some(s => isNaN(s.marks))) {
      toast({ title: 'Invalid marks', description: 'Please enter valid numbers for all marks.', variant: 'destructive' });
      return;
    }

    setLoading(true);
    try {
      // Sync user first
      await fetch('/api/auth/sync', { method: 'POST' });

      const res = await fetch('/api/marks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subjects, exam: exam || undefined, semester: semester || undefined }),
      });
      const data = await res.json();

      if (data.success) {
        toast({ title: '✅ Analysis complete!', description: `${subjects.length} subjects analyzed. Redirecting…`, variant: 'success' as any });
        setTimeout(() => router.push('/dashboard/analysis'), 1500);
      } else {
        throw new Error(data.error);
      }
    } catch (err: any) {
      toast({ title: 'Error', description: err.message || 'Something went wrong.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const downloadTemplate = () => {
    const blob = new Blob([generateCSVTemplate()], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'marks-template.csv';
    a.click();
  };

  return (
    <div className="space-y-6">
      {/* Meta info */}
      <Card>
        <CardContent className="p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="exam">Exam Name (optional)</Label>
              <Input
                id="exam"
                placeholder="e.g. Mid-term, Final, Unit Test"
                value={exam}
                onChange={e => setExam(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="semester">Semester / Term (optional)</Label>
              <Input
                id="semester"
                placeholder="e.g. Semester 1, Spring 2025"
                value={semester}
                onChange={e => setSemester(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Input method tabs */}
      <Tabs defaultValue="manual">
        <TabsList>
          <TabsTrigger value="manual">Manual Entry</TabsTrigger>
          <TabsTrigger value="csv">CSV Upload</TabsTrigger>
        </TabsList>

        {/* ── Manual Entry ── */}
        <TabsContent value="manual" className="mt-4 space-y-3">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm">Subject Marks</CardTitle>
                  <CardDescription className="text-xs">Enter marks for each subject</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={addRow} className="gap-1.5">
                  <Plus className="h-3.5 w-3.5" /> Add Subject
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {/* Header */}
              <div className="grid grid-cols-12 gap-3 px-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                <span className="col-span-5">Subject</span>
                <span className="col-span-3">Marks</span>
                <span className="col-span-3">Max Marks</span>
                <span className="col-span-1" />
              </div>

              <AnimatePresence>
                {rows.map((row, idx) => (
                  <motion.div
                    key={row.id}
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="grid grid-cols-12 gap-3 items-center"
                  >
                    <div className="col-span-5">
                      <Input
                        placeholder={`Subject ${idx + 1}`}
                        value={row.subject}
                        onChange={e => updateRow(row.id, 'subject', e.target.value)}
                      />
                    </div>
                    <div className="col-span-3">
                      <Input
                        type="number"
                        placeholder="0"
                        min="0"
                        value={row.marks}
                        onChange={e => updateRow(row.id, 'marks', e.target.value)}
                      />
                    </div>
                    <div className="col-span-3">
                      <Input
                        type="number"
                        placeholder="100"
                        min="1"
                        value={row.maxMarks}
                        onChange={e => updateRow(row.id, 'maxMarks', e.target.value)}
                      />
                    </div>
                    <div className="col-span-1 flex justify-center">
                      <button
                        onClick={() => removeRow(row.id)}
                        className="text-muted-foreground hover:text-rose-500 transition-colors p-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── CSV Upload ── */}
        <TabsContent value="csv" className="mt-4">
          <Card>
            <CardContent className="p-6">
              <div
                className={`relative border-2 border-dashed rounded-xl p-10 text-center transition-colors duration-200 ${
                  dragOver
                    ? 'border-brand-500 bg-brand-500/5'
                    : 'border-border hover:border-brand-500/50 hover:bg-accent/50'
                }`}
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
              >
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileInput}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                <FileSpreadsheet className="h-10 w-10 text-muted-foreground mx-auto mb-4" />
                <p className="text-sm font-medium text-foreground mb-1">
                  Drop your CSV file here
                </p>
                <p className="text-xs text-muted-foreground mb-4">
                  Format: Subject, Marks, Max Marks (one per row)
                </p>
                <Button variant="outline" size="sm" onClick={downloadTemplate} type="button">
                  <Upload className="h-3.5 w-3.5 mr-1.5" />
                  Download Template
                </Button>
              </div>

              {rows.some(r => r.subject) && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mt-4 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 flex items-center gap-3"
                >
                  <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0" />
                  <p className="text-sm text-emerald-600 dark:text-emerald-400">
                    {rows.filter(r => r.subject).length} subjects loaded from CSV
                  </p>
                </motion.div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Submit */}
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          {rows.filter(r => r.subject && r.marks).length} subjects ready for analysis
        </p>
        <Button
          size="lg"
          variant="glow"
          onClick={handleSubmit}
          disabled={loading}
          className="gap-2 min-w-[160px]"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Analyzing…
            </>
          ) : (
            <>
              <CheckCircle className="h-4 w-4" />
              Analyze Marks
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
