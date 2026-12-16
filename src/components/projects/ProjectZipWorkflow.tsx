'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Download, FileArchive, History, ShieldAlert, Upload } from 'lucide-react';
import { useOptionalWorkspace } from '@/context/WorkspaceContext';
import {
  buildProjectStarterZip,
  buildProjectTargetKey,
  buildProjectWorkspaceId,
  ProjectSubmissionValidationResult,
  validateAndExtractProjectSubmissionZip,
} from '@/lib/projects/projectSubmissionService';
import type { ProjectManifest } from '@/types/package';

interface ProjectZipWorkflowProps {
  project: ProjectManifest;
}

export function ProjectZipWorkflow({ project }: ProjectZipWorkflowProps) {
  const workspace = useOptionalWorkspace();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [lastValidation, setLastValidation] =
    useState<ProjectSubmissionValidationResult | null>(null);
  const [expandedSubmissionId, setExpandedSubmissionId] = useState<string | null>(null);

  const targetKey = buildProjectTargetKey(project.id);
  const workspaceId = buildProjectWorkspaceId(project.id);
  const submissions = workspace?.getCachedSubmissions(targetKey) ?? [];

  useEffect(() => {
    if (!workspace?.workspaceHydrated) return;
    void workspace.loadSubmissions(targetKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetKey, workspace?.workspaceHydrated]);

  const handleDownloadStarter = () => {
    const zipBytes = buildProjectStarterZip(project);
    const blob = new Blob([zipBytes.buffer as ArrayBuffer], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.slug}-starter.zip`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleUploadZip = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSubmitting(true);
    try {
      const buf = new Uint8Array(await file.arrayBuffer());
      const res = validateAndExtractProjectSubmissionZip(project, buf);
      setLastValidation(res);

      if (workspace) {
        await workspace.ensureWorkspace({
          workspaceId,
          kind: 'capstone-milestone',
          title: project.title,
          entryFile: project.starterFiles[0]?.path ?? 'README.md',
          starterContent: project.starterFiles[0]?.content ?? '',
          milestoneId: project.id,
        });
        await workspace.recordSubmission({
          targetKey,
          answer: `${res.fileCount} file(s) submitted via local-IDE ZIP`,
          passed: res.ok,
          feedback: res.message,
          hintsUsed: 0,
          gradingMode: 'human-review',
          pendingHumanReview: res.ok,
          filesSnapshot: res.ok
            ? Object.entries(res.filesSnapshot).map(([relativePath, content]) => ({
                relativePath,
                content,
              }))
            : undefined,
        });
      }
    } finally {
      setSubmitting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <section
      className="space-y-4 rounded-lg border p-5"
      style={{
        borderColor: 'var(--border-strong)',
        backgroundColor: 'var(--bg-surface)',
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-4" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            <FileArchive className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Local IDE &amp; ZIP Submission</span>
            <span>·</span>
            <span>v{project.version}</span>
            <span>·</span>
            <span>{project.executionMode}</span>
          </div>
          <h2 className="text-base font-semibold">{project.title} — Local Project Package</h2>
          <p className="max-w-2xl text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {project.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadStarter}
            className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-semibold transition-colors hover:bg-[var(--bg-elevated)]"
            style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download Starter ZIP</span>
          </button>

          <label
            className="inline-flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--btn-primary-bg)',
              color: 'var(--btn-primary-fg)',
            }}
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{submitting ? 'Validating ZIP…' : 'Submit Project ZIP'}</span>
            <input
              ref={fileInputRef}
              type="file"
              accept=".zip,application/zip"
              onChange={(e) => void handleUploadZip(e)}
              className="sr-only"
              disabled={submitting}
            />
          </label>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1.5 text-xs">
          <div className="font-mono text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            Required Deliverables
          </div>
          <ul className="list-disc space-y-1 pl-4" style={{ color: 'var(--text-secondary)' }}>
            {project.submissionRequirements.requiredFiles.map((f) => (
              <li key={f} className="font-mono text-[11px]">{f}</li>
            ))}
          </ul>
        </div>
        <div className="space-y-1.5 text-xs">
          <div className="font-mono text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            Required Tools
          </div>
          <div className="flex flex-wrap gap-1.5">
            {project.requiredTools.map((tool) => (
              <span
                key={tool}
                className="rounded border px-2 py-0.5 font-mono text-[11px]"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
              >
                {tool}
              </span>
            ))}
          </div>
        </div>
      </div>

      {lastValidation && (
        <div
          className="space-y-2 rounded-md border p-3 text-xs"
          style={{
            borderColor: lastValidation.ok ? 'var(--border-strong)' : 'var(--danger-border, var(--border-strong))',
            backgroundColor: 'var(--bg-elevated)',
          }}
        >
          <div className="flex items-center gap-2 font-semibold">
            {lastValidation.ok ? (
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{lastValidation.message}</span>
          </div>
          <ul className="space-y-1 pl-6">
            {lastValidation.validationChecklist.map((item) => (
              <li key={item.label} style={{ color: 'var(--text-secondary)' }}>
                <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                  {item.passed ? '[PASS]' : '[FAIL]'} {item.label}:
                </span>{' '}
                {item.detail}
              </li>
            ))}
          </ul>
        </div>
      )}

      {submissions.length > 0 && (
        <div className="space-y-2 border-t pt-3" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            <History className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Immutable Submission History ({submissions.length})</span>
          </div>
          <div className="space-y-2">
            {submissions.map((sub) => {
              const isOpen = expandedSubmissionId === sub.submissionId;
              const snapshotFiles = sub.filesSnapshot ?? [];
              return (
                <div
                  key={sub.submissionId}
                  className="rounded border p-2.5 text-xs"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-semibold">Attempt #{sub.attemptNumber}</span>
                      <span
                        className="rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase"
                        style={{ borderColor: 'var(--border-strong)' }}
                      >
                        {!sub.passed
                          ? 'Rejected'
                          : sub.pendingHumanReview
                            ? 'Archive Validated · Pending Review'
                            : 'Evaluated'}
                      </span>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        {new Date(sub.submittedAt).toLocaleString()}
                      </span>
                    </div>
                    {snapshotFiles.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSubmissionId(isOpen ? null : sub.submissionId)
                        }
                        className="font-mono text-[11px] underline-offset-4 hover:underline"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {isOpen ? 'Hide snapshot' : `Inspect ${snapshotFiles.length} file(s)`}
                      </button>
                    )}
                  </div>
                  <p className="mt-1" style={{ color: 'var(--text-secondary)' }}>
                    {sub.feedback}
                  </p>
                  {isOpen && snapshotFiles.length > 0 && (
                    <ul className="mt-2 space-y-1 border-t pt-2 font-mono text-[11px]" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}>
                      {snapshotFiles.map((f) => (
                        <li key={f.relativePath}>{f.relativePath}</li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
