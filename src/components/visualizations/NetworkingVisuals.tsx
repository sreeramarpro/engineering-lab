'use client';

import React, { useState } from 'react';
import { VisualizationId } from '@/types/curriculum';

interface Props {
  id: VisualizationId;
  onInteract: () => void;
}

export function NetworkingVisual({ id, onInteract }: Props) {
  switch (id) {
    case 'net-ip-subnet':
      return <IpSubnetVisual onInteract={onInteract} />;
    case 'net-tcp-udp':
      return <TcpUdpVisual onInteract={onInteract} />;
    case 'net-dns':
      return <DnsVisual onInteract={onInteract} />;
    case 'net-http':
      return <HttpWireVisual onInteract={onInteract} />;
    case 'net-tls':
      return <TlsVisual onInteract={onInteract} />;
    case 'net-firewall-lb':
      return <FirewallLbVisual onInteract={onInteract} />;
    default:
      return null;
  }
}

function IpSubnetVisual({ onInteract }: { onInteract: () => void }) {
  const [prefix, setPrefix] = useState(24);
  const [ipStr, setIpStr] = useState('192.168.1.42');

  const octets = ipStr.split('.').map((n) => Math.max(0, Math.min(255, Number(n) || 0)));
  while (octets.length < 4) octets.push(0);
  const ipInt =
    (((octets[0] << 24) >>> 0) | (octets[1] << 16) | (octets[2] << 8) | octets[3]) >>> 0;
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const netInt = (ipInt & mask) >>> 0;
  const bcastInt = (netInt | (~mask >>> 0)) >>> 0;
  const toDotted = (v: number) =>
    [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255].join('.');
  const total = Math.pow(2, 32 - prefix);
  const usable = prefix >= 31 ? total : Math.max(0, total - 2);
  const bits = ipInt.toString(2).padStart(32, '0');

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs">
          <span className="font-mono">IPv4 Address</span>
          <input
            type="text"
            value={ipStr}
            onChange={(e) => {
              setIpStr(e.target.value);
              onInteract();
            }}
            className="mt-1 w-full rounded border px-2.5 py-1.5 font-mono text-xs"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
            }}
          />
        </label>
        <label className="block text-xs">
          <span className="font-mono">CIDR Prefix: /{prefix} ({32 - prefix} host bits)</span>
          <input
            type="range"
            min={16}
            max={30}
            value={prefix}
            onChange={(e) => {
              setPrefix(Number(e.target.value));
              onInteract();
            }}
            className="mt-2 w-full"
          />
        </label>
      </div>

      <div
        className="rounded border p-3 font-mono text-xs"
        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-code)', color: 'var(--code-text)' }}
      >
        <div className="mb-1 text-[10px] uppercase" style={{ color: 'var(--code-muted)' }}>
          32-bit Split (Bright = Network Prefix, Dim = Host Bits)
        </div>
        <div className="flex flex-wrap gap-1.5 break-all">
          {[0, 8, 16, 24].map((start) => (
            <span key={start}>
              {bits
                .slice(start, start + 8)
                .split('')
                .map((b, j) => (
                  <span
                    key={j}
                    className={start + j < prefix ? 'font-bold' : undefined}
                    style={{
                      color:
                        start + j < prefix ? 'var(--code-keyword)' : 'var(--code-muted)',
                    }}
                  >
                    {b}
                  </span>
                ))}
              {start < 24 && <span style={{ color: 'var(--code-comment)' }}>.</span>}
            </span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 font-mono text-xs">
        <InfoTile label="Network" value={toDotted(netInt)} />
        <InfoTile label="Netmask" value={toDotted(mask)} />
        <InfoTile label="Broadcast" value={toDotted(bcastInt)} />
        <InfoTile label="Usable Hosts" value={`${usable} (of ${total})`} />
      </div>
    </div>
  );
}

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div
      className="rounded border p-2.5"
      style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
    >
      <div className="text-[10px] uppercase" style={{ color: 'var(--text-secondary)' }}>{label}</div>
      <div className="mt-0.5 font-semibold" style={{ color: 'var(--text-primary)' }}>{value}</div>
    </div>
  );
}

function TcpUdpVisual({ onInteract }: { onInteract: () => void }) {
  const [proto, setProto] = useState<'tcp' | 'udp'>('tcp');
  const [dropPacket2, setDropPacket2] = useState(true);
  const steps =
    proto === 'tcp'
      ? [
          '1. Client -> Server: SYN (seq=100)',
          '2. Server -> Client: SYN-ACK (seq=500, ack=101)',
          '3. Client -> Server: ACK (ack=501) — Handshake complete (1 RTT)',
          dropPacket2
            ? '4. Segment #2 dropped! Receiver buffers #3 -> Sender retransmits #2 -> Ordered stream delivered.'
            : '4. Segments #1, #2, #3 acknowledged in order -> Byte stream delivered.',
        ]
      : [
          '1. Zero handshake (0 RTT setup)',
          dropPacket2
            ? '2. Datagram #1 arrives -> Datagram #2 dropped (NEVER retransmitted) -> Datagram #3 delivered immediately.'
            : '2. Datagrams #1, #2, #3 delivered directly with minimal 8-byte header.',
        ];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        {(['tcp', 'udp'] as const).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => {
              setProto(p);
              onInteract();
            }}
            className="rounded border px-3 py-1 font-mono text-xs uppercase"
            style={{
              borderColor: proto === p ? 'var(--text-primary)' : 'var(--border-subtle)',
              backgroundColor: proto === p ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
              color: proto === p ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
            }}
          >
            {p}
          </button>
        ))}
        <label className="inline-flex items-center gap-1.5 font-mono text-xs">
          <input
            type="checkbox"
            checked={dropPacket2}
            onChange={(e) => {
              setDropPacket2(e.target.checked);
              onInteract();
            }}
          />
          <span>Simulate Packet #2 Loss</span>
        </label>
      </div>
      <div className="space-y-1.5 font-mono text-xs">
        {steps.map((s, i) => (
          <div
            key={i}
            className="rounded border px-3 py-2"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
          >
            {s}
          </div>
        ))}
      </div>
    </div>
  );
}

function DnsVisual({ onInteract }: { onInteract: () => void }) {
  const [warmCache, setWarmCache] = useState(false);
  const hops = warmCache
    ? ['1. Stub asks Recursive Resolver -> CACHE HIT (TTL remaining: 245s) -> 140.82.121.6 (1ms)']
    : [
        '1. Stub -> Recursive Resolver (cache miss)',
        '2. Recursive -> Root (.) -> refers to .com TLD server',
        '3. Recursive -> .com TLD -> refers to github.com authoritative NS',
        '4. Recursive -> Authoritative NS -> A record 140.82.121.6 (TTL=300s), cached!',
      ];
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            setWarmCache(false);
            onInteract();
          }}
          className="rounded border px-3 py-1 font-mono text-xs"
          style={{
            borderColor: !warmCache ? 'var(--text-primary)' : 'var(--border-subtle)',
            backgroundColor: !warmCache ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
            color: !warmCache ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
          }}
        >
          Cold Cache (Recursive Walk)
        </button>
        <button
          type="button"
          onClick={() => {
            setWarmCache(true);
            onInteract();
          }}
          className="rounded border px-3 py-1 font-mono text-xs"
          style={{
            borderColor: warmCache ? 'var(--text-primary)' : 'var(--border-subtle)',
            backgroundColor: warmCache ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
            color: warmCache ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
          }}
        >
          Warm Cache (TTL Hit)
        </button>
      </div>
      <div className="space-y-1.5 font-mono text-xs">
        {hops.map((h, i) => (
          <div
            key={i}
            className="rounded border px-3 py-2"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
          >
            {h}
          </div>
        ))}
      </div>
    </div>
  );
}

function HttpWireVisual({ onInteract }: { onInteract: () => void }) {
  const [method, setMethod] = useState<'GET' | 'POST'>('GET');
  const [code, setCode] = useState<200 | 201 | 401 | 429 | 503>(200);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 font-mono text-xs">
        {(['GET', 'POST'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMethod(m);
              onInteract();
            }}
            className="rounded border px-2.5 py-1"
            style={{
              borderColor: method === m ? 'var(--text-primary)' : 'var(--border-subtle)',
              backgroundColor: method === m ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
              color: method === m ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
            }}
          >
            {m}
          </button>
        ))}
        {([200, 201, 401, 429, 503] as const).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => {
              setCode(c);
              onInteract();
            }}
            className="rounded border px-2.5 py-1"
            style={{
              borderColor: code === c ? 'var(--text-primary)' : 'var(--border-subtle)',
              backgroundColor: code === c ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
              color: code === c ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
            }}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="grid gap-3 md:grid-cols-2 font-mono text-xs">
        <pre
          className="rounded border p-3"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-code)', color: 'var(--code-text)' }}
        >
{`${method} /v1/records HTTP/1.1
Host: api.example.com
Accept: application/json${method === 'POST' ? '\nContent-Type: application/json\n\n{"city":"Berlin"}' : ''}`}
        </pre>
        <pre
          className="rounded border p-3"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-code)', color: 'var(--code-string)' }}
        >
{`HTTP/1.1 ${code}
Content-Type: application/json
${code === 429 ? 'Retry-After: 5\n' : ''}
{"status": ${code}, "idempotent_retry_safe": ${method === 'GET' && (code === 429 || code === 503)}}`}
        </pre>
      </div>
    </div>
  );
}

function TlsVisual({ onInteract }: { onInteract: () => void }) {
  const [certState, setCertState] = useState<'valid' | 'expired' | 'mismatch'>('valid');
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 font-mono text-xs">
        {(['valid', 'expired', 'mismatch'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              setCertState(s);
              onInteract();
            }}
            className="rounded border px-3 py-1"
            style={{
              borderColor: certState === s ? 'var(--text-primary)' : 'var(--border-subtle)',
              backgroundColor: certState === s ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
              color: certState === s ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
            }}
          >
            Cert: {s}
          </button>
        ))}
      </div>
      <div
        className="space-y-1 rounded border p-3 font-mono text-xs"
        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
      >
        <div>1. ClientHello (SNI: api.lab.dev, ECDHE public key share)</div>
        <div>2. ServerHello + X.509 Certificate Chain + Signature</div>
        <div style={{ color: certState === 'valid' ? 'var(--status-success)' : 'var(--status-error)' }}>
          {certState === 'valid' && '3. Verified CA, Hostname, and Dates -> AES-256-GCM symmetric session established!'}
          {certState === 'expired' && '3. ABORTED: Certificate expired! Client refuses to send Authorization token.'}
          {certState === 'mismatch' && '3. ABORTED: SAN does not match api.lab.dev (possible MITM interception!).'}
        </div>
      </div>
    </div>
  );
}

function FirewallLbVisual({ onInteract }: { onInteract: () => void }) {
  const [healthy, setHealthy] = useState([true, false, true]);
  const [reqCount, setReqCount] = useState(0);
  const activeBackends = ['app-1', 'app-2', 'app-3'].filter((_, i) => healthy[i]);
  const nextTarget =
    activeBackends.length > 0 ? activeBackends[reqCount % activeBackends.length] : '503 NO HEALTHY BACKENDS';

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {['app-1', 'app-2', 'app-3'].map((name, i) => (
          <button
            key={name}
            type="button"
            onClick={() => {
              setHealthy((prev) => prev.map((v, idx) => (idx === i ? !v : v)));
              onInteract();
            }}
            className="rounded border px-3 py-1 font-mono text-xs"
            style={{
              borderColor: healthy[i] ? 'var(--status-success)' : 'var(--status-error)',
              color: healthy[i] ? 'var(--status-success)' : 'var(--status-error)',
              backgroundColor: 'var(--bg-elevated)',
            }}
          >
            {name}: {healthy[i] ? 'HEALTHY' : 'DOWN'}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setReqCount((r) => r + 1);
            onInteract();
          }}
          className="rounded px-3 py-1 font-mono text-xs font-semibold"
          style={{ backgroundColor: 'var(--btn-primary-bg)', color: 'var(--btn-primary-fg)' }}
        >
          Send HTTPS Request #{reqCount + 1}
        </button>
      </div>
      <div
        className="rounded border p-3 font-mono text-xs"
        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
      >
        Firewall allows :443 -&gt; Reverse Proxy terminates TLS -&gt; LB routes to{' '}
        <strong style={{ color: activeBackends.length ? 'var(--status-success)' : 'var(--status-error)' }}>
          {nextTarget}
        </strong>
      </div>
    </div>
  );
}
