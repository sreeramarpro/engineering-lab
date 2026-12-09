'use client';

import React from 'react';
import { PythonVisual } from '@/components/visualizations/PythonVisuals';
import { LinuxVisual } from '@/components/visualizations/LinuxVisuals';
import { GitVisual } from '@/components/visualizations/GitVisuals';
import { NetworkingVisual } from '@/components/visualizations/NetworkingVisuals';
import { CSVisual } from '@/components/visualizations/CSVisuals';

export type VisualizationRenderer = (id: string, onInteract: () => void) => React.ReactNode;

const renderPython: VisualizationRenderer = (id, onInteract) => (
  <PythonVisual id={id} onInteract={onInteract} />
);
const renderLinux: VisualizationRenderer = (id, onInteract) => (
  <LinuxVisual id={id} onInteract={onInteract} />
);
const renderGit: VisualizationRenderer = (id, onInteract) => (
  <GitVisual id={id} onInteract={onInteract} />
);
const renderNet: VisualizationRenderer = (id, onInteract) => (
  <NetworkingVisual id={id} onInteract={onInteract} />
);
const renderCS: VisualizationRenderer = (id, onInteract) => (
  <CSVisual id={id} onInteract={onInteract} />
);

/**
 * Explicit registry mapping known safe visualization IDs to built-in interactive renderers.
 * Imported curriculum packages can only select among registered IDs or declare static assets—
 * arbitrary JS or React component injection from package data is never permitted.
 */
export const REGISTERED_VISUALIZATIONS: Record<string, VisualizationRenderer> = {
  'python-variables': renderPython,
  'python-control-flow': renderPython,
  'python-collections': renderPython,
  'python-strings-slicing': renderPython,
  'python-modules': renderPython,
  'python-oop': renderPython,
  'python-files': renderPython,
  'python-http-api': renderPython,
  'python-exceptions': renderPython,
  'python-logging-debug': renderPython,
  'python-venv': renderPython,
  'python-typing-pytest': renderPython,
  'linux-wsl-bridge': renderLinux,
  'linux-filesystem': renderLinux,
  'linux-permissions': renderLinux,
  'linux-processes': renderLinux,
  'linux-env-packages': renderLinux,
  'linux-cli-pipeline': renderLinux,
  'git-commit-graph': renderGit,
  'git-merge-rebase': renderGit,
  'git-pr-review': renderGit,
  'git-hygiene': renderGit,
  'git-actions': renderGit,
  'net-ip-subnet': renderNet,
  'net-tcp-udp': renderNet,
  'net-dns': renderNet,
  'net-http': renderNet,
  'net-tls': renderNet,
  'net-firewall-lb': renderNet,
  'cs-arrays-lists': renderCS,
  'cs-hash-maps': renderCS,
  'cs-stacks-queues': renderCS,
  'cs-algorithms': renderCS,
  'cs-big-o': renderCS,
  'cs-memory-cpu': renderCS,
  'cs-concurrency': renderCS,
};

export function hasRegisteredVisualization(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(REGISTERED_VISUALIZATIONS, id);
}

export function renderRegisteredVisualization(id: string, onInteract: () => void): React.ReactNode {
  const renderer = hasRegisteredVisualization(id) ? REGISTERED_VISUALIZATIONS[id] : undefined;
  return renderer ? renderer(id, onInteract) : null;
}
