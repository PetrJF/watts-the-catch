import http from 'node:http';
import https from 'node:https';
import tls from 'node:tls';

// Read-only probes of the production domain. No TLS verification is bypassed.
const HOSTS = ['wattsthecatch.co.uk', 'www.wattsthecatch.co.uk'];
const IPS = ['185.199.108.153', '185.199.109.153', '185.199.110.153', '185.199.111.153'];
const PATHS = ['/', '/does-this-affect-me/?verification=domain-check'];
const TIMEOUT_MS = 12000;
const MAX_REDIRECTS = 5;
const CONCURRENCY = 4;
const REDIRECTS = new Set([301, 302, 307, 308]);

if (process.argv.includes('--help')) {
  console.log('Usage: node scripts/diagnose-domain.mjs\nRead-only domain diagnosis using normal TLS validation. Checks both domain names on all four GitHub Pages IPv4 addresses, then all HTTP/HTTPS root and deep-link variants with normal DNS and each fixed IPv4 address. Prints JSON lines; exits 1 if any probe fails. No network requests are made with --help.');
  process.exit(0);
}
if (process.argv.length > 2) throw new Error('No options are supported except --help.');

function certificateInfo(cert) {
  if (!cert || !Object.keys(cert).length) return null;
  return {
    subject: cert.subject ?? null,
    issuer: cert.issuer ?? null,
    subjectAltName: cert.subjectaltname ?? null,
    validFrom: cert.valid_from ?? null,
    validTo: cert.valid_to ?? null,
    fingerprint256: cert.fingerprint256 ?? null
  };
}

function peerCertificate(socket, error) {
  if (error?.cert) return certificateInfo(error.cert);
  try { return certificateInfo(socket?.getPeerCertificate()); }
  catch { return null; }
}

function errorInfo(error) {
  return {code: error.code ?? error.name, message: error.message};
}

function timeoutError() {
  return Object.assign(new Error(`Request exceeded ${TIMEOUT_MS} ms`), {code: 'ETIMEDOUT'});
}

function report(result) {
  console.log(JSON.stringify({at: new Date().toISOString(), ...result}));
}

function probeTLS(hostname, ip) {
  return new Promise(resolve => {
    let settled = false;
    const socket = tls.connect({
      host: ip,
      port: 443,
      servername: hostname,
      rejectUnauthorized: true,
      checkServerIdentity: (_name, cert) => tls.checkServerIdentity(hostname, cert)
    });
    const timer = setTimeout(() => socket.destroy(timeoutError()), TIMEOUT_MS);
    const finish = error => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const result = {
        type: 'tls', hostname, ip, servername: hostname,
        ok: !error && socket.authorized,
        authorized: socket.authorized,
        certificate: peerCertificate(socket, error),
        ...(error ? {error: errorInfo(error)} : {})
      };
      socket.destroy();
      resolve(result);
    };
    socket.once('secureConnect', () => finish());
    socket.once('error', finish);
  });
}

function request(url, ip) {
  return new Promise(resolve => {
    let settled = false;
    let socket;
    let certificate = null;
    let timer;
    const options = {
      agent: false,
      method: 'GET',
      headers: {'User-Agent': 'WattsTheCatch-Domain-Verification/1.0', Accept: 'text/html'},
      ...(url.protocol === 'https:' ? {
        servername: url.hostname,
        rejectUnauthorized: true,
        checkServerIdentity: (_name, cert) => tls.checkServerIdentity(url.hostname, cert)
      } : {}),
      ...(ip ? {
        family: 4,
        lookup: (_name, options, callback) => {
          queueMicrotask(() => options?.all
            ? callback(null, [{address: ip, family: 4}])
            : callback(null, ip, 4));
        }
      } : {})
    };
    const finish = (error, response) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        url: url.href,
        remoteAddress: socket?.remoteAddress ?? ip ?? null,
        status: response?.statusCode ?? null,
        location: response?.headers.location ?? null,
        contentType: response?.headers['content-type'] ?? null,
        ...(url.protocol === 'https:' ? {
          authorized: socket?.authorized ?? false,
          certificate: certificate ?? peerCertificate(socket, error)
        } : {}),
        ...(error ? {error: errorInfo(error)} : {})
      });
      response?.destroy();
      req.destroy();
    };
    const transport = url.protocol === 'https:' ? https : http;
    const req = transport.request(url, options, response => finish(null, response));
    timer = setTimeout(() => req.destroy(timeoutError()), TIMEOUT_MS);
    req.once('socket', connected => {
      socket = connected;
      socket.once('secureConnect', () => { certificate = peerCertificate(socket); });
    });
    req.once('error', error => finish(error));
    req.end();
  });
}

async function probeRoute(start, ip) {
  const expected = new URL(start);
  expected.protocol = 'https:';
  expected.hostname = HOSTS[0];
  let current = new URL(start);
  const hops = [];
  const seen = new Set();
  const fail = message => ({type: 'route', start, mode: ip ? 'fixed-ip' : 'normal-dns', ip, expected: expected.href, ok: false, error: message, hops});
  for (let count = 0; count <= MAX_REDIRECTS; count++) {
    if (seen.has(current.href)) return fail('Redirect loop');
    seen.add(current.href);
    const response = await request(current, ip);
    hops.push(response);
    if (response.error) return fail(response.error.code + ': ' + response.error.message);
    if (response.status === 200) {
      if (current.href !== expected.href) return fail('Final URL did not preserve the canonical HTTPS host, path and query');
      if (!/text\/html/i.test(response.contentType ?? '')) return fail('Final response is not HTML');
      return {type: 'route', start, mode: ip ? 'fixed-ip' : 'normal-dns', ip, expected: expected.href, ok: true, hops};
    }
    if (!REDIRECTS.has(response.status)) return fail('Unexpected HTTP status ' + response.status);
    if (!response.location) return fail('Redirect has no Location header');
    if (count === MAX_REDIRECTS) return fail('More than ' + MAX_REDIRECTS + ' redirects');
    let next;
    try { next = new URL(response.location, current); }
    catch { return fail('Redirect has an invalid Location header'); }
    if (!HOSTS.includes(next.hostname)) return fail('Redirect leaves the two authorised hostnames');
    if (!['http:', 'https:'].includes(next.protocol) || next.username || next.password || next.port) return fail('Unsafe redirect target');
    if (current.protocol === 'https:' && next.protocol !== 'https:') return fail('Redirect downgrades HTTPS to HTTP');
    current = next;
  }
  return fail('Redirect limit exceeded');
}

const tasks = [];
for (const hostname of HOSTS) {
  for (const ip of IPS) tasks.push(() => probeTLS(hostname, ip));
}
for (const ip of [null, ...IPS]) {
  for (const hostname of HOSTS) {
    for (const protocol of ['http:', 'https:']) {
      for (const path of PATHS) tasks.push(() => probeRoute(protocol + '//' + hostname + path, ip));
    }
  }
}

report({type: 'start', hosts: HOSTS, ips: IPS, paths: PATHS, normalTLSValidation: true, probes: tasks.length});
const results = [];
let nextTask = 0;
await Promise.all(Array.from({length: CONCURRENCY}, async () => {
  while (nextTask < tasks.length) {
    const index = nextTask++;
    let result;
    try { result = await tasks[index](); }
    catch (error) { result = {type: 'unexpected-error', index, ok: false, error: errorInfo(error)}; }
    results[index] = result;
    report(result);
  }
}));
const failed = results.filter(result => !result.ok);
report({type: 'summary', total: results.length, passed: results.length - failed.length, failed: failed.length, tlsPassed: results.filter(result => result.type === 'tls' && result.ok).length, routesPassed: results.filter(result => result.type === 'route' && result.ok).length});
process.exitCode = failed.length ? 1 : 0;
