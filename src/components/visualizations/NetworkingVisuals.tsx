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

  const parts = ipStr.trim().split('.');
  const isValidIp =
    parts.length === 4 &&
    parts.every((p) => /^(?:0|[1-9]\d{0,2})$/.test(p) && Number(p) >= 0 && Number(p) <= 255);

  const octets = isValidIp ? parts.map((p) => Number(p)) : [192, 168, 1, 42];
  const ipInt =
    (((octets[0] << 24) >>> 0) | (octets[1] << 16) | (octets[2] << 8) | octets[3]) >>> 0;
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const netInt = (ipInt & mask) >>> 0;
  const bcastInt = (netInt | (~mask >>> 0)) >>> 0;
  const toDotted = (v: number) =>
    [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255].join('.');
  const total = Math.pow(2, 32 - prefix);
  const usable = prefix === 32 ? 1 : prefix === 31 ? 2 : Math.max(0, total - 2);
  const bits = ipInt.toString(2).padStart(32, '0');

  const classifyIp = (o: number[]): { label: string; color: string } => {
    if (o[0] === 127) return { label: 'Loopback (127.0.0.0/8)', color: 'var(--text-secondary)' };
    if (o[0] === 169 && o[1] === 254)
      return { label: 'Link-Local (169.254.0.0/16)', color: 'var(--status-warning, var(--text-secondary))' };
    if (
      o[0] === 10 ||
      (o[0] === 172 && o[1] >= 16 && o[1] <= 31) ||
      (o[0] === 192 && o[1] === 168)
    ) {
      return { label: 'RFC 1918 Private', color: 'var(--status-success)' };
    }
    return { label: 'Public / Special Range', color: 'var(--text-primary)' };
  };

  const classification = classifyIp(octets);
  const usableRange =
    prefix === 32
      ? `${toDotted(netInt)} (single host)`
      : prefix === 31
        ? `${toDotted(netInt)} – ${toDotted(bcastInt)} (P2P)`
        : `${toDotted((netInt + 1) >>> 0)} – ${toDotted((bcastInt - 1) >>> 0)}`;

  const prefixNote =
    prefix === 32
      ? '/32 selects all 32 bits (1 exact host route, e.g. firewall allowlist or loopback).'
      : prefix === 31
        ? 'RFC 3021 /31 omits network & broadcast overhead on point-to-point router links (both IPs usable).'
        : `Conventional subnet: ${total.toLocaleString()} total addresses minus 2 (network ${toDotted(netInt)} + broadcast ${toDotted(bcastInt)}) = ${usable.toLocaleString()} usable hosts.`;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono">IPv4 Address</span>
            {isValidIp && (
              <span
                className="rounded border px-1.5 py-0.5 font-mono text-[10px]"
                style={{ borderColor: 'var(--border-subtle)', color: classification.color }}
              >
                {classification.label}
              </span>
            )}
          </div>
          <input
            type="text"
            value={ipStr}
            onChange={(e) => {
              setIpStr(e.target.value);
              onInteract();
            }}
            aria-invalid={!isValidIp}
            className="mt-1 w-full rounded border px-2.5 py-1.5 font-mono text-xs"
            style={{
              borderColor: isValidIp ? 'var(--border-strong)' : 'var(--status-error)',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
            }}
          />
          {!isValidIp && (
            <div className="mt-1 font-mono text-[11px]" style={{ color: 'var(--status-error)' }}>
              Invalid IPv4 syntax: enter four 0–255 octets (e.g. 172.16.4.10).
            </div>
          )}
        </label>
        <label className="block text-xs">
          <span className="font-mono">CIDR Prefix: /{prefix} ({32 - prefix} host bits)</span>
          <input
            type="range"
            min={8}
            max={32}
            value={prefix}
            onChange={(e) => {
              setPrefix(Number(e.target.value));
              onInteract();
            }}
            className="mt-2 w-full"
          />
          <div className="flex justify-between font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>
            <span>/8</span>
            <span>/16</span>
            <span>/24</span>
            <span>/31</span>
            <span>/32</span>
          </div>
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
        <InfoTile
          label={prefix === 32 ? 'Host IP' : prefix === 31 ? 'P2P Endpoint 1' : 'Network'}
          value={isValidIp ? toDotted(netInt) : '—'}
        />
        <InfoTile label="Netmask" value={isValidIp ? toDotted(mask) : '—'} />
        <InfoTile
          label={prefix === 31 ? 'P2P Endpoint 2' : prefix === 32 ? 'Route Scope' : 'Broadcast'}
          value={!isValidIp ? '—' : prefix === 32 ? 'Single Host' : toDotted(bcastInt)}
        />
        <InfoTile
          label="Usable Hosts"
          value={!isValidIp ? '—' : `${usable.toLocaleString()} (of ${total.toLocaleString()})`}
        />
      </div>

      {isValidIp && (
        <div
          className="rounded border px-3 py-2 font-mono text-[11px] leading-relaxed"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)', color: 'var(--text-secondary)' }}
        >
          <div>
            <strong style={{ color: 'var(--text-primary)' }}>Usable Range:</strong> {usableRange}
          </div>
          <div className="mt-0.5">{prefixNote}</div>
        </div>
      )}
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
  const [simulateRst, setSimulateRst] = useState(false);
  const [showWindowNote, setShowWindowNote] = useState(false);

  const stateBadge =
    proto === 'udp'
      ? 'Connectionless (No Handshake; Datagram Boundaries)'
      : simulateRst
        ? 'CLOSED -> SYN-SENT -> ESTABLISHED -> CLOSED (via RST)'
        : 'Active close: CLOSED -> SYN-SENT -> ESTABLISHED -> FIN-WAIT-1 -> TIME-WAIT -> CLOSED';

  const tupleLabel =
    proto === 'tcp'
      ? '(TCP, 172.31.251.67:51234 -> 198.51.100.10:443)'
      : '(UDP, 172.31.251.67:53100 -> 198.51.100.53:53)';

  const steps =
    proto === 'tcp'
      ? [
          '1. [Handshake] Client -> Server: SYN (seq=100, consumes 1 SYN sequence number)',
          '2. [Handshake] Server -> Client: SYN-ACK (seq=500, ack=101)',
          '3. [Handshake] Client -> Server: ACK (seq=101, ack=501) -> ESTABLISHED (1 RTT)',
          dropPacket2
            ? '4. [Byte Stream] Seg #1 (seq=101, 500 B -> ack=601) delivered; Seg #2 (seq=601, 500 B) LOST -> Seg #3 (seq=1101, 500 B) held in HoL buffer -> Dup-ACKs trigger retransmit of #2 -> contiguous stream 101..1600 delivered.'
            : '4. [Byte Stream] Segs seq=101 (500 B), seq=601 (500 B), seq=1101 (500 B) acked in order -> continuous byte stream delivered (no message framing).',
          simulateRst
            ? '5. [Abort] RST flag sent -> connection aborts immediately to CLOSED (no "RESET" state in RFC 9293).'
            : '5. [Teardown] Active close sends FIN -> peer ACKs & sends FIN -> endpoint sending final ACK enters TIME-WAIT -> CLOSED (both enter TIME-WAIT on simultaneous close).',
        ]
      : [
          '1. [No Handshake] Connectionless transport with 8-byte UDP header (SrcPort, DstPort, Length, Checksum).',
          dropPacket2
            ? '2. [Datagrams] Datagram #1 (64 B) delivered -> Datagram #2 (64 B) LOST (not retransmitted) -> Datagram #3 (64 B) delivered immediately as {D1, D3} with boundaries intact.'
            : '2. [Datagrams] Datagrams #1, #2, #3 delivered independently with preserved message boundaries.',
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
        {proto === 'tcp' && (
          <>
            <label className="inline-flex items-center gap-1.5 font-mono text-xs">
              <input
                type="checkbox"
                checked={simulateRst}
                onChange={(e) => {
                  setSimulateRst(e.target.checked);
                  onInteract();
                }}
              />
              <span>Simulate RST Abort</span>
            </label>
            <label className="inline-flex items-center gap-1.5 font-mono text-xs">
              <input
                type="checkbox"
                checked={showWindowNote}
                onChange={(e) => {
                  setShowWindowNote(e.target.checked);
                  onInteract();
                }}
              />
              <span>Show rwnd/cwnd Constraint</span>
            </label>
          </>
        )}
      </div>

      <div
        className="rounded border px-3 py-2 font-mono text-[11px] space-y-1"
        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-code)', color: 'var(--code-text)' }}
      >
        <div>
          <strong>5-Tuple:</strong> {tupleLabel}
        </div>
        <div>
          <strong>Lifecycle:</strong> {stateBadge}
        </div>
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

      {proto === 'tcp' && showWindowNote && (
        <div
          className="rounded border px-3 py-2 font-mono text-[11px]"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)', color: 'var(--text-secondary)' }}
        >
          <strong style={{ color: 'var(--text-primary)' }}>Ch 05 Preview — In-Flight Window:</strong>{' '}
          Effective unacknowledged bytes in flight cannot exceed <code>min(rwnd, cwnd)</code>, where{' '}
          <code>rwnd</code> protects the receiver buffer and <code>cwnd</code> protects shared network links.
        </div>
      )}
    </div>
  );
}

function DnsVisual({ onInteract }: { onInteract: () => void }) {
  const [warmCache, setWarmCache] = useState(false);
  const [scenario, setScenario] = useState<'a' | 'aaaa' | 'cname' | 'nxdomain' | 'nodata'>('a');

  const scenarioLabel =
    scenario === 'a'
      ? 'api.example.com (A)'
      : scenario === 'aaaa'
        ? 'api.example.com (AAAA)'
        : scenario === 'cname'
          ? 'www.example.com (CNAME -> A)'
          : scenario === 'nodata'
            ? 'ipv4only.example.com (AAAA on A-only host -> NODATA)'
            : 'missing.example.com (NXDOMAIN)';

  const hops = warmCache
    ? scenario === 'nxdomain'
      ? [
          '0. [Local Stub] Check /etc/hosts & stub cache -> miss',
          '1. [Recursive Query] Stub -> Recursive Resolver: missing.example.com A?',
          '2. [Negative Cache HIT] Resolver returns cached NXDOMAIN (domain does not exist; TTL <= min(SOA.TTL, SOA.MINIMUM)).',
        ]
      : scenario === 'nodata'
        ? [
            '0. [Local Stub] Check /etc/hosts & stub cache -> miss',
            '1. [Recursive Query] Stub -> Recursive Resolver: ipv4only.example.com AAAA?',
            '2. [Negative Cache HIT] Resolver returns cached NODATA (NOERROR + empty answer: domain exists, no AAAA; TTL <= min(SOA.TTL, SOA.MINIMUM)).',
          ]
        : [
            '0. [Local Stub] Check /etc/hosts & stub cache -> miss',
            `1. [Recursive Query] Stub -> Recursive Resolver: ${scenarioLabel}?`,
            scenario === 'aaaa'
              ? '2. [Positive Cache HIT] Resolver returns cached AAAA 2001:db8::10 (TTL remaining: 245s).'
              : scenario === 'cname'
                ? '2. [Positive Cache HIT] Resolver returns cached CNAME edge.example.net -> A 198.51.100.42 (bounded by shorter alias/target TTL).'
                : '2. [Positive Cache HIT] Resolver returns cached A 198.51.100.42 (TTL remaining: 245s).',
          ]
    : [
        '0. [Local Stub] Check /etc/hosts & OS stub cache -> no override found',
        `1. [Recursive Query] Stub -> Recursive Resolver (UDP :53): "Give me final answer for ${scenarioLabel}"`,
        '2. [Iterative Referral] Resolver -> Root (.) -> Root refers to .com TLD NS (no recursion by Root)',
        '3. [Iterative Referral] Resolver -> .com TLD NS -> refers to example.com Authoritative NS',
        scenario === 'nxdomain'
          ? '4. [Iterative Query -> Authoritative] Authoritative NS returns NXDOMAIN (name does not exist) + SOA; Resolver caches negatively for min(SOA.TTL, SOA.MINIMUM).'
          : scenario === 'nodata'
            ? '4. [Iterative Query -> Authoritative] Authoritative NS returns NOERROR with 0 answers (NODATA: name exists with A, no AAAA) + SOA; Resolver caches NODATA for min(SOA.TTL, SOA.MINIMUM).'
            : scenario === 'cname'
              ? '4. [Iterative Query -> Authoritative] Authoritative NS returns CNAME www.example.com -> edge.example.net (TTL=60s); Resolver chases target -> A 198.51.100.42 (TTL=300s).'
              : scenario === 'aaaa'
                ? '4. [Iterative Query -> Authoritative] Authoritative NS returns authoritative AAAA 2001:db8::10 (TTL=300s); Resolver caches & replies.'
                : '4. [Iterative Query -> Authoritative] Authoritative NS returns authoritative A 198.51.100.42 (TTL=300s); Resolver caches & replies.',
      ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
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
          Cold Cache (Iterative Referrals)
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

      <div className="flex flex-wrap gap-2 font-mono text-xs">
        {(
          [
            ['a', 'A (IPv4)'],
            ['aaaa', 'AAAA (IPv6)'],
            ['cname', 'CNAME Chain'],
            ['nodata', 'NODATA (No AAAA)'],
            ['nxdomain', 'NXDOMAIN (Missing Name)'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setScenario(key);
              onInteract();
            }}
            className="rounded border px-2.5 py-1"
            style={{
              borderColor: scenario === key ? 'var(--text-primary)' : 'var(--border-subtle)',
              backgroundColor: scenario === key ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
              color: scenario === key ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
            }}
          >
            {label}
          </button>
        ))}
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
  const [tab, setTab] = useState<'wire' | 'evolution'>('wire');
  const [method, setMethod] = useState<'GET' | 'POST' | 'PUT' | 'DELETE'>('GET');
  const [code, setCode] = useState<200 | 201 | 304 | 401 | 403 | 429 | 503>(200);
  const [proto, setProto] = useState<'h1' | 'h2' | 'h3'>('h2');

  const reasonMap: Record<typeof code, string> = {
    200: '200 OK',
    201: '201 Created',
    304: '304 Not Modified',
    401: '401 Unauthorized',
    403: '403 Forbidden',
    429: '429 Too Many Requests',
    503: '503 Service Unavailable',
  };

  const reqBody = method === 'POST' || method === 'PUT' ? '{"city":"Berlin"}' : '';
  const contentLength = new TextEncoder().encode(reqBody).length;
  const respBody = code === 304 ? '' : `{"status": ${code}, "idempotent_method": ${method !== 'POST'}}`;
  const respLen = new TextEncoder().encode(respBody).length;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 font-mono text-xs">
        {(
          [
            ['wire', 'HTTP/1.1 Wire Framing & Caching'],
            ['evolution', 'HTTP/1.1 vs HTTP/2 vs HTTP/3'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setTab(k);
              onInteract();
            }}
            className="rounded border px-2.5 py-1"
            style={{
              borderColor: tab === k ? 'var(--text-primary)' : 'var(--border-subtle)',
              backgroundColor: tab === k ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
              color: tab === k ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'wire' ? (
        <>
          <div className="flex flex-wrap gap-2 font-mono text-xs">
            {(['GET', 'POST', 'PUT', 'DELETE'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMethod(m);
                  if (m !== 'GET' && code === 304) {
                    setCode(200);
                  }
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
            {([200, 201, 304, 401, 403, 429, 503] as const).map((c) => {
              const disabled304 = c === 304 && method !== 'GET';
              return (
                <button
                  key={c}
                  type="button"
                  disabled={disabled304}
                  title={disabled304 ? '304 conditional revalidation applies to GET/HEAD, not unsafe/non-cacheable mutations' : undefined}
                  onClick={() => {
                    if (!disabled304) {
                      setCode(c);
                      onInteract();
                    }
                  }}
                  className="rounded border px-2.5 py-1 disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{
                    borderColor: code === c ? 'var(--text-primary)' : 'var(--border-subtle)',
                    backgroundColor: code === c ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
                    color: code === c ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
                  }}
                >
                  {c}
                </button>
              );
            })}
          </div>
          <div className="grid gap-3 md:grid-cols-2 font-mono text-xs">
            <pre
              className="rounded border p-3 overflow-x-auto"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-code)', color: 'var(--code-text)' }}
            >
{`${method} /v1/records HTTP/1.1
Host: api.example.com
Accept: application/json${method === 'GET' && code === 304 ? '\nIf-None-Match: "v7"' : ''}${
  reqBody
    ? `\nContent-Type: application/json\nContent-Length: ${contentLength}\n\n${reqBody}`
    : '\n'
}`}
            </pre>
            <pre
              className="rounded border p-3 overflow-x-auto"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-code)', color: 'var(--code-string)' }}
            >
{`HTTP/1.1 ${reasonMap[code]}${
  code === 200 || code === 304
    ? '\nCache-Control: public, max-age=60\nVary: Accept-Encoding\nETag: "v7"'
    : '\nCache-Control: no-store'
}${
  code === 429 || code === 503 ? '\nRetry-After: 5' : ''
}${
  code === 304
    ? '\n\n(304 carries no message body; cached representation reused)'
    : `\nContent-Type: application/json\nContent-Length: ${respLen}\n\n${respBody}`
}`}
            </pre>
          </div>
          <div
            className="rounded border px-3 py-2 font-mono text-xs"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
          >
            Retry analysis: <strong>{method}</strong> is{' '}
            {method === 'GET'
              ? 'safe & idempotent'
              : method === 'PUT' || method === 'DELETE'
                ? 'not safe, idempotent by contract (if implemented idempotently)'
                : 'neither safe nor automatically idempotent'}
            .{' '}
            {code === 429
              ? '429 signals rate limiting (+ Retry-After). Status codes alone do NOT prove zero backend execution occurred—auto-retry only safe/idempotent calls or explicit Idempotency-Key endpoints within a retry budget.'
              : code === 503
                ? '503 signals unavailability/overload; verify idempotency/Idempotency-Key, retry budget, and bounded backoff + jitter before retrying.'
                : code === 401
                  ? '401 Unauthorized = missing/invalid credentials (Cache-Control: no-store).'
                  : code === 403
                    ? '403 Forbidden = permission denied (do not assume retry fixes policy failure).'
                    : code === 304
                      ? '304 Not Modified = conditional GET ETag matched; cached representation revalidated cleanly.'
                      : 'Representation metadata (Content-Type) describes the payload; Content-Length counts exact UTF-8 octets.'}
          </div>
        </>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2 font-mono text-xs">
            {(
              [
                ['h1', 'HTTP/1.1 (TCP, Sequential / Pipelined)'],
                ['h2', 'HTTP/2 (TCP, Multiplexed Binary)'],
                ['h3', 'HTTP/3 (QUIC / UDP, Independent Streams)'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setProto(k);
                  onInteract();
                }}
                className="rounded border px-2.5 py-1"
                style={{
                  borderColor: proto === k ? 'var(--text-primary)' : 'var(--border-subtle)',
                  backgroundColor: proto === k ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
                  color: proto === k ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <div
            className="space-y-1.5 rounded border p-3 font-mono text-xs"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
          >
            {proto === 'h1' && (
              <>
                <div>Transport &amp; Framing: Keep-Alive reuses TCP sockets; HTTP/1.1 pipelining lets clients send back-to-back requests, yet responses MUST return in FIFO arrival order.</div>
                <div>Loss &amp; Blocking: Slow Reply #1 blocks Reply #2/#3 (HTTP HoL) AND lost TCP packets stall everything (TCP HoL)—leading browsers to open parallel TCP sockets or adopt HTTP/2.</div>
              </>
            )}
            {proto === 'h2' && (
              <>
                <div>Transport &amp; Framing: RFC 9113 binary frames + HPACK header compression multiplexing independent streams over ONE TCP socket.</div>
                <div>Loss &amp; Blocking: Avoids HTTP FIFO response-order blocking between streams, yet STILL experiences TCP-level HoL blocking when any TCP segment drops.</div>
              </>
            )}
            {proto === 'h3' && (
              <>
                <div>Transport &amp; Framing: RFC 9114 over QUIC (RFC 9000, UDP + TLS 1.3) with QPACK compression.</div>
                <div>Loss &amp; Blocking: Independent QUIC streams deliver without waiting for lost packets in other streams, YET streams still share connection-level congestion control and link capacity (falls back to HTTP/2 if UDP/443 is blocked).</div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function TlsVisual({ onInteract }: { onInteract: () => void }) {
  const [certState, setCertState] = useState<'valid' | 'expired' | 'mismatch' | 'untrusted_ca' | 'missing_intermediate'>('valid');
  const [hsMode, setHsMode] = useState<'full_ecdhe' | 'psk_dhe' | 'psk_only'>('full_ecdhe');
  const labels: Record<typeof certState, string> = {
    valid: 'Valid Chain',
    expired: 'Expired Cert',
    mismatch: 'SAN Mismatch',
    untrusted_ca: 'Untrusted CA / MITM',
    missing_intermediate: 'Missing Intermediate',
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 font-mono text-xs">
        {(
          [
            ['full_ecdhe', 'Full 1-RTT (ECDHE)'],
            ['psk_dhe', 'PSK + ECDHE (psk_dhe_ke)'],
            ['psk_only', 'PSK-Only (psk_ke)'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setHsMode(k);
              onInteract();
            }}
            className="rounded border px-2.5 py-1"
            style={{
              borderColor: hsMode === k ? 'var(--text-primary)' : 'var(--border-subtle)',
              backgroundColor: hsMode === k ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
              color: hsMode === k ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 font-mono text-xs">
        {(['valid', 'expired', 'mismatch', 'untrusted_ca', 'missing_intermediate'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              setCertState(s);
              onInteract();
            }}
            className="rounded border px-2.5 py-1"
            style={{
              borderColor: certState === s ? 'var(--text-primary)' : 'var(--border-subtle)',
              backgroundColor: certState === s ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
              color: certState === s ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
            }}
          >
            {labels[s]}
          </button>
        ))}
      </div>
      <div
        className="space-y-1.5 rounded border p-3 font-mono text-xs"
        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
      >
        <div>
          SIMULATION ONLY (models simplified TLS 1.3 states; does NOT verify cryptographic signatures, Key Usage, or live CRL/OCSP).
        </div>
        <div>
          1. ClientHello [Plaintext SNI unless ECH]: SNI=api.lab.dev,{' '}
          {hsMode === 'psk_only' ? 'PSK identity (no ECDHE share!)' : 'ephemeral ECDHE key_share'}
        </div>
        <div>
          2. ServerHello +{' '}
          {hsMode === 'full_ecdhe'
            ? '{EncryptedExtensions, Certificate Chain, CertificateVerify (long-term auth key), Finished}'
            : hsMode === 'psk_dhe'
              ? '{EncryptedExtensions, Finished} using PSK + fresh ECDHE share (Forward Secrecy for new keys)'
              : '{EncryptedExtensions, Finished} using PSK ONLY (NO ECDHE Forward Secrecy!)'}
        </div>
        <div style={{ color: certState === 'valid' ? 'var(--status-success)' : 'var(--status-error)' }}>
          {certState === 'valid' &&
            `3. Structural checks passed (chain, SAN, dates) -> symmetric AES-256-GCM traffic keys active (${
              hsMode === 'psk_only' ? 'No ECDHE Forward Secrecy' : 'Forward Secret'
            }).`}
          {certState === 'expired' &&
            '3. ABORTED: Certificate outside notBefore..notAfter validity window (note unexpired status alone still never replaces revocation awareness).'}
          {certState === 'mismatch' &&
            '3. ABORTED (RFC 9525): SAN mismatch against api.lab.dev (legacy Subject CN fallback rejected).'}
          {certState === 'untrusted_ca' &&
            '3. ABORTED: Root anchor missing from trust store (untrusted CA or active MITM). Never bypass with verify=False.'}
          {certState === 'missing_intermediate' &&
            '3. ABORTED: Server omitted Intermediate CA; strict TLS clients cannot chain Leaf -> Trusted Root.'}
        </div>
      </div>
    </div>
  );
}

function FirewallLbVisual({ onInteract }: { onInteract: () => void }) {
  const [healthy, setHealthy] = useState([true, false, true]);
  const [reqCount, setReqCount] = useState(0);
  const [port, setPort] = useState<443 | 22 | 5432>(443);
  const [shadowTrap, setShadowTrap] = useState(false);
  const [blockMode, setBlockMode] = useState<'DROP' | 'REJECT'>('DROP');
  const [strategy, setStrategy] = useState<'round_robin' | 'least_connections' | 'least_requests'>('round_robin');
  const [upstreamFault, setUpstreamFault] = useState<'ok' | '502' | '504_connect' | '504_read'>('ok');

  const pool = [
    { id: 'app-1 (1 conn / 45 H2 reqs)', conns: 1, reqs: 45, healthy: healthy[0] },
    { id: 'app-2 (0 conns / 0 reqs)', conns: 0, reqs: 0, healthy: healthy[1] },
    { id: 'app-3 (4 idle conns / 0 reqs)', conns: 4, reqs: 0, healthy: healthy[2] },
  ];
  const activeBackends = pool.filter((b) => b.healthy);
  const chosenBackend =
    activeBackends.length === 0
      ? null
      : strategy === 'round_robin'
        ? activeBackends[reqCount % activeBackends.length]
        : strategy === 'least_connections'
          ? activeBackends.reduce((best, cur) => (cur.conns < best.conns ? cur : best), activeBackends[0])
          : activeBackends.reduce((best, cur) => (cur.reqs < best.reqs ? cur : best), activeBackends[0]);

  const fwAllows = port === 443 && !shadowTrap;

  let outcomeText = '';
  let outcomeOk = false;
  if (!fwAllows) {
    outcomeText =
      blockMode === 'DROP'
        ? `Stateful/Stateless Firewall DROP on :${port} (${shadowTrap ? 'shadowed by DENY * before ALLOW 443!' : 'port blocked'}) -> Client hangs until SYN timeout.`
        : `Firewall REJECT on :${port} -> Immediate TCP RST / Connection refused.`;
  } else if (!chosenBackend) {
    outcomeText = 'Reverse Proxy (:443 TLS terminated, X-Forwarded-For sanitized) -> 503 Service Unavailable (0 healthy backends).';
  } else if (upstreamFault === '502') {
    outcomeText = `Reverse Proxy -> ${chosenBackend.id} closed/reset TCP, failed DNS, or failed TLS -> 502 Bad Gateway.`;
  } else if (upstreamFault === '504_connect') {
    outcomeText = `Reverse Proxy -> ${chosenBackend.id} dropped upstream SYN past connect timeout -> 504 Gateway Timeout (check proxy logs to tell connect vs. read timeout!).`;
  } else if (upstreamFault === '504_read') {
    outcomeText = `Reverse Proxy -> ${chosenBackend.id} connected cleanly yet stalled headers/body past read timeout -> 504 Gateway Timeout (nest client > proxy > DB timeouts!).`;
  } else {
    outcomeOk = true;
    outcomeText = `Reverse Proxy (:443 TLS terminated, XFF: 198.51.100.25) -> ${
      strategy === 'round_robin'
        ? 'Round-Robin'
        : strategy === 'least_connections'
          ? 'Least-Connections (fewest active_conns)'
          : 'Least-Requests (fewest active_reqs)'
    } -> ${chosenBackend.id} (200 OK).`;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
        {([443, 22, 5432] as const).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => {
              setPort(p);
              onInteract();
            }}
            className="rounded border px-2.5 py-1"
            style={{
              borderColor: port === p ? 'var(--text-primary)' : 'var(--border-subtle)',
              backgroundColor: port === p ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
              color: port === p ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
            }}
          >
            Dst :{p}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setShadowTrap((v) => !v);
            onInteract();
          }}
          className="rounded border px-2.5 py-1"
          style={{
            borderColor: shadowTrap ? 'var(--status-error)' : 'var(--border-subtle)',
            backgroundColor: 'var(--bg-elevated)',
            color: shadowTrap ? 'var(--status-error)' : 'var(--text-primary)',
          }}
        >
          {shadowTrap ? 'Rule Order: DENY * First (Shadow Trap!)' : 'Rule Order: ALLOW 443 -> DENY *'}
        </button>
        <button
          type="button"
          onClick={() => {
            setBlockMode((m) => (m === 'DROP' ? 'REJECT' : 'DROP'));
            onInteract();
          }}
          className="rounded border px-2.5 py-1"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)', color: 'var(--text-primary)' }}
        >
          Blocked Action: {blockMode}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
        {(
          [
            ['round_robin', 'LB: Round-Robin'],
            ['least_connections', 'LB: Least-Connections (conns)'],
            ['least_requests', 'LB: Least-Requests (H2 reqs)'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setStrategy(k);
              onInteract();
            }}
            className="rounded border px-2.5 py-1"
            style={{
              borderColor: strategy === k ? 'var(--text-primary)' : 'var(--border-subtle)',
              backgroundColor: strategy === k ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
              color: strategy === k ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
        {pool.map((b, i) => (
          <button
            key={b.id}
            type="button"
            onClick={() => {
              setHealthy((prev) => prev.map((v, idx) => (idx === i ? !v : v)));
              onInteract();
            }}
            className="rounded border px-2.5 py-1"
            style={{
              borderColor: healthy[i] ? 'var(--status-success)' : 'var(--status-error)',
              color: healthy[i] ? 'var(--status-success)' : 'var(--status-error)',
              backgroundColor: 'var(--bg-elevated)',
            }}
          >
            {b.id.split(' ')[0]}: {healthy[i] ? 'HEALTHY' : 'DOWN'} ({b.conns}c/{b.reqs}r)
          </button>
        ))}
        {(
          [
            ['ok', 'Upstream OK'],
            ['502', 'Reset/DNS/TLS (502)'],
            ['504_connect', 'Connect Timeout (504)'],
            ['504_read', 'Read Timeout (504)'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setUpstreamFault(k);
              onInteract();
            }}
            className="rounded border px-2.5 py-1"
            style={{
              borderColor: upstreamFault === k ? 'var(--text-primary)' : 'var(--border-subtle)',
              backgroundColor: upstreamFault === k ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
              color: upstreamFault === k ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
            }}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setReqCount((r) => r + 1);
            onInteract();
          }}
          className="rounded px-3 py-1 font-semibold"
          style={{ backgroundColor: 'var(--btn-primary-bg)', color: 'var(--btn-primary-fg)' }}
        >
          Send Request #{reqCount + 1}
        </button>
      </div>

      <div
        className="rounded border p-3 font-mono text-xs"
        style={{
          borderColor: outcomeOk ? 'var(--status-success)' : 'var(--status-error)',
          backgroundColor: 'var(--bg-elevated)',
          color: outcomeOk ? 'var(--status-success)' : 'var(--status-error)',
        }}
      >
        {outcomeText}
      </div>
    </div>
  );
}
