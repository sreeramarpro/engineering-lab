import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  CERTIFICATION_LAB_VISION,
  FUTURE_CERTIFICATION_DIRECTIONS,
  PILOT_CERTIFICATION_TRACK,
} from '../src/data/certificationPreview';
import { CertificationTracksSection } from '../src/components/certifications/CertificationTracksSection';

test('Certification Lab pilot track metadata matches official AWS CLF-C02 specification', () => {
  assert.equal(CERTIFICATION_LAB_VISION.sectionTitle, 'Certification Tracks');
  assert.equal(CERTIFICATION_LAB_VISION.statusLabel, 'COMING SOON');

  assert.equal(PILOT_CERTIFICATION_TRACK.id, 'aws-clf-c02');
  assert.equal(PILOT_CERTIFICATION_TRACK.examCode, 'CLF-C02');
  assert.equal(PILOT_CERTIFICATION_TRACK.provider, 'Amazon Web Services');
  assert.equal(PILOT_CERTIFICATION_TRACK.level, 'Foundational');
  assert.equal(PILOT_CERTIFICATION_TRACK.status, 'Coming Soon');

  // Official domain weights sum strictly to 100%
  assert.deepEqual(
    PILOT_CERTIFICATION_TRACK.domains.map((d) => ({ name: d.name, weight: d.weightPercent })),
    [
      { name: 'Cloud Concepts', weight: 24 },
      { name: 'Security and Compliance', weight: 30 },
      { name: 'Cloud Technology and Services', weight: 34 },
      { name: 'Billing, Pricing, and Support', weight: 12 },
    ]
  );
  const totalWeight = PILOT_CERTIFICATION_TRACK.domains.reduce((s, d) => s + d.weightPercent, 0);
  assert.equal(totalWeight, 100);

  // Official exam format attributes
  assert.equal(PILOT_CERTIFICATION_TRACK.examFormat.durationMinutes, 90);
  assert.equal(PILOT_CERTIFICATION_TRACK.examFormat.totalQuestions, 65);
  assert.equal(PILOT_CERTIFICATION_TRACK.examFormat.scoredQuestions, 50);
  assert.equal(PILOT_CERTIFICATION_TRACK.examFormat.unscoredQuestions, 15);
  assert.match(PILOT_CERTIFICATION_TRACK.examFormat.passingScore, /700/);
  assert.ok(PILOT_CERTIFICATION_TRACK.examFormat.officialGuideUrl.startsWith('https://'));

  assert.ok(FUTURE_CERTIFICATION_DIRECTIONS.includes('AWS certifications'));
  assert.ok(FUTURE_CERTIFICATION_DIRECTIONS.includes('Microsoft Azure certifications'));
});

test('CertificationTracksSection renders Coming Soon preview without fake Start/Install buttons', () => {
  const html = renderToStaticMarkup(
    React.createElement(CertificationTracksSection, { cardHref: '/certifications' })
  );

  assert.match(html, /Certification Tracks/);
  assert.match(html, /COMING SOON/);
  assert.match(html, /AWS Certified Cloud Practitioner/);
  assert.match(html, /CLF-C02/);
  assert.match(html, /aws-clf-c02/);
  assert.match(html, /Official exam-domain weightings \(not learner progress\)/);
  assert.match(html, /Future possibilities/);
  assert.doesNotMatch(html, /Start Learning/i);
  assert.doesNotMatch(html, />Install</i);
});
