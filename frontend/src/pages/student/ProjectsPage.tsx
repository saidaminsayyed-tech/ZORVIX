import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { jsPDF } from 'jspdf';
import {
  FolderKanban,
  Plus,
  FileDown,
  Sparkles,
  Upload,
  Share2,
  Trash2,
  Globe,
} from 'lucide-react';
import { api } from '../../services/api';
import { useNotification } from '../../contexts/NotificationContext';

export const ProjectsPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { notify } = useNotification();
  const [projects, setProjects] = useState<any[]>([]);
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Programming');
  const [technologies, setTechnologies] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const projectCategoryKey: Record<string, string> = {
    Programming: 'ui.projects.categories.programming',
    Design: 'ui.projects.categories.design',
    Science: 'ui.projects.categories.science',
    Business: 'ui.projects.categories.business',
    'Creative Work': 'ui.projects.categories.creative',
    Engineering: 'ui.projects.categories.engineering',
    Other: 'ui.projects.categories.other',
  };
  const getCategoryLabel = (value: string) =>
    projectCategoryKey[value] ? t(projectCategoryKey[value]) : value;
  const projectStatusKey: Record<string, string> = {
    draft: 'ui.projects.statusValues.draft',
    in_progress: 'ui.projects.statusValues.inProgress',
    completed: 'ui.projects.statusValues.completed',
    published: 'ui.projects.statusValues.published',
  };
  const getProjectStatusLabel = (value: string) =>
    projectStatusKey[value] ? t(projectStatusKey[value]) : value;

  const loadProjects = async () => {
    const res = await api.get('/projects');
    setProjects(res.data);
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const createProject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/projects', {
        title,
        description,
        category,
        technologies: technologies.split(',').map((s) => s.trim()).filter(Boolean),
        isPublic,
      });
      notify(t('ui.projects.created'), 'success');
      setTitle('');
      setDescription('');
      setTechnologies('');
      setShowCreate(false);
      loadProjects();
    } catch {
      notify(t('ui.projects.createFailed'), 'error');
    }
  };

  const deleteProject = async (id: string) => {
    await api.delete(`/projects/${id}`);
    notify(t('ui.projects.deleted'), 'info');
    loadProjects();
  };

  const uploadFile = async (projectId: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    try {
      await api.post(`/projects/${projectId}/upload`, form);
      notify(t('ui.projects.fileUploaded'), 'success');
      loadProjects();
    } catch {
      notify(t('ui.projects.uploadFailed'), 'error');
    }
  };

  const analyzeProject = async (projectId: string) => {
    try {
      await api.post(`/projects/${projectId}/analyze?lang=${i18n.language}`);
      notify(t('ui.projects.analysisComplete'), 'success');
      loadProjects();
    } catch {
      notify(t('ui.projects.analysisFailed'), 'error');
    }
  };

  const exportPdf = (p: any) => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text(p.title, 15, 20);
    doc.setFontSize(11);
    doc.text(`${t('ui.projects.category')}: ${getCategoryLabel(p.category)} | ${t('ui.projects.status')}: ${getProjectStatusLabel(p.status)}`, 15, 30);
    doc.text(`${t('ui.projects.technologies')}: ${(p.technologies || []).join(', ') || t('ui.projects.notAvailable')}`, 15, 38);
    doc.setFontSize(12);
    const lines = doc.splitTextToSize(p.description || '', 180);
    doc.text(lines, 15, 50);

    if (p.latestReview) {
      let y = 55 + lines.length * 7;
      doc.setFontSize(13);
      doc.text(`${t('ui.projects.qualityScore')}: ${p.latestReview.qualityScore}/100`, 15, y);
      y += 8;
      doc.setFontSize(11);
      const fbLines = doc.splitTextToSize(p.latestReview.qualityFeedback || '', 180);
      doc.text(fbLines, 15, y);
    }
    doc.save(`${p.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`);
  };

  const copyShareLink = (slug: string) => {
    const url = `${window.location.origin}/portfolio/${slug}`;
    navigator.clipboard.writeText(url);
    notify(t('ui.projects.shareCopied'), 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <FolderKanban className="w-6 h-6 text-[#7C3AED]" /> {t('projects.title')}
        </h1>
        <button onClick={() => setShowCreate(!showCreate)} className="gradient-btn text-sm inline-flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> {t('projects.newProject')}
        </button>
      </div>

      {showCreate && (
        <form onSubmit={createProject} className="glass-card p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('ui.projects.titlePlaceholder')}
              className="input-field"
            />
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field">
              <option value="Programming">{t('ui.projects.categories.programming')}</option>
              <option value="Design">{t('ui.projects.categories.design')}</option>
              <option value="Science">{t('ui.projects.categories.science')}</option>
              <option value="Business">{t('ui.projects.categories.business')}</option>
              <option value="Creative Work">{t('ui.projects.categories.creative')}</option>
              <option value="Engineering">{t('ui.projects.categories.engineering')}</option>
              <option value="Other">{t('ui.projects.categories.other')}</option>
            </select>
          </div>
          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t('ui.projects.descriptionPlaceholder')}
            className="input-field"
          />
          <div className="flex flex-wrap items-center gap-4">
            <input
              type="text"
              value={technologies}
              onChange={(e) => setTechnologies(e.target.value)}
              placeholder={t('ui.projects.technologiesPlaceholder')}
              className="input-field flex-1"
            />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
              {t('ui.projects.publicPortfolio')}
            </label>
          </div>
          <button type="submit" className="gradient-btn text-sm">{t('app.create')}</button>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {projects.map((p) => (
          <div key={p._id} className="glass-card p-5 space-y-4">
            <div className="flex justify-between items-start gap-3">
              <div>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#7C3AED]/10 text-[#7C3AED]">
                  {getCategoryLabel(p.category)}
                </span>
                <h3 className="text-lg font-bold mt-1.5">{p.title}</h3>
              </div>
              <button onClick={() => deleteProject(p._id)} className="text-slate-400 hover:text-rose-500">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300">{p.description}</p>
            <div className="flex flex-wrap gap-1.5">
              {p.technologies?.map((tech: string, i: number) => (
                <span key={i} className="px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs">
                  {tech}
                </span>
              ))}
            </div>

            {p.files?.length > 0 && (
              <div className="text-xs text-slate-500">
                {t('ui.projects.filesAttached')}: {p.files.map((f: any) => f.filename).join(', ')}
              </div>
            )}

            {p.latestReview && (
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs space-y-1">
                <p className="font-bold text-emerald-600 dark:text-emerald-400">
                  {t('ui.projects.qualityScore')}: {p.latestReview.qualityScore}/100
                </p>
                <p>{p.latestReview.qualityFeedback}</p>
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <label className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer inline-flex items-center gap-1 hover:bg-slate-100 dark:hover:bg-slate-800">
                <Upload className="w-3.5 h-3.5" /> {t('projects.uploadFile')}
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && uploadFile(p._id, e.target.files[0])}
                />
              </label>
              <button
                onClick={() => analyzeProject(p._id)}
                className="px-3 py-1.5 rounded-xl bg-[#7C3AED]/15 text-[#7C3AED] text-xs font-semibold inline-flex items-center gap-1"
              >
                <Sparkles className="w-3.5 h-3.5" /> {t('projects.aiAnalyze')}
              </button>
              <button
                onClick={() => exportPdf(p)}
                className="px-3 py-1.5 rounded-xl bg-blue-500/15 text-blue-500 text-xs font-semibold inline-flex items-center gap-1"
              >
                <FileDown className="w-3.5 h-3.5" /> {t('projects.exportPdf')}
              </button>
              {p.isPublic && p.shareSlug && (
                <button
                  onClick={() => copyShareLink(p.shareSlug)}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1"
                >
                  <Share2 className="w-3.5 h-3.5" /> {t('projects.shareLink')}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const PublicProjectPage: React.FC = () => {
  const { t } = useTranslation();
  const { slug } = useParams();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/projects/public/${slug}`)
      .then((res) => setData(res.data))
      .catch(() => setError('notFound'));
  }, [slug]);

  if (error) return <div className="min-h-screen flex items-center justify-center">{t('ui.projects.publicNotFound')}</div>;
  if (!data) return <div className="min-h-screen flex items-center justify-center">{t('app.loading')}</div>;

  return (
    <div className="min-h-screen p-6 lg:p-12 bg-[#F8FAFC] dark:bg-[#0B1020]">
      <div className="max-w-3xl mx-auto glass-card p-8 space-y-4">
        <div className="flex items-center gap-2 text-xs text-[#7C3AED] font-semibold">
          <Globe className="w-4 h-4" /> {t('ui.projects.publicPortfolio')}
        </div>
        <h1 className="text-3xl font-bold">{data.project.title}</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">{data.project.description}</p>
        <div className="flex flex-wrap gap-2">
          {data.project.technologies?.map((t: string, i: number) => (
            <span key={i} className="px-3 py-1 rounded-full text-xs bg-[#7C3AED]/10 text-[#7C3AED]">
              {t}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
