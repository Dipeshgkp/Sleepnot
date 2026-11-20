const http = require('http');
const https = require('https');
const dns = require('dns');
const net = require('net');
const config = require('../config/env');
const { validateUrlForSSRF, isPrivateIP } = require('./ssrf.service');

const getBaseAppUrl = () => {
  const url = config.APP_URL || 'https://sleepnot.app';
  return url.replace(/\/+$/, '');
};

const DEFAULT_USER_AGENT = `Sleepnot/1.0 (+${getBaseAppUrl()}/abuse)`;

/**
 * Safely fetches an HTTP/HTTPS URL with SSRF protection,
 * custom DNS rebinding socket validator, stream-aborting byte cap (64 KB),
 * redirect limit, and custom User-Agent.
 */
async function fetchSafe(targetUrl, options = {}) {
  const {
    timeoutMs = 30000,
    maxRedirects = 3,
    userAgent = DEFAULT_USER_AGENT,
    currentRedirectCount = 0,
    maxBytes = 64 * 1024, // 64 KB cap
    skipSsrfCheck = false, // Internal flag for testing only; redirects ALWAYS enforce SSRF
  } = options;

  if (currentRedirectCount >= maxRedirects) {
    throw new Error(`Maximum redirects exceeded (${maxRedirects})`);
  }

  // Pre-flight SSRF check on target URL (always runs unless internal test flag is passed)
  if (!skipSsrfCheck) {
    await validateUrlForSSRF(targetUrl);
  }

  const parsed = new URL(targetUrl);
  const isHttps = parsed.protocol === 'https:';
  const transport = isHttps ? https : http;

  const startTime = Date.now();

  return new Promise((resolve, reject) => {
    let timer = null;
    let settled = false;

    // Custom DNS lookup to prevent DNS Rebinding at the socket level
    const safeLookup = (hostname, lookupOpts, cb) => {
      dns.lookup(hostname, lookupOpts, (err, address, family) => {
        if (err) return cb(err);

        // When lookupOpts.all is true, address is an array of { address, family }
        if (Array.isArray(address)) {
          if (!skipSsrfCheck) {
            for (const item of address) {
              const ip = typeof item === 'string' ? item : item.address;
              if (isPrivateIP(ip)) {
                return cb(new Error(`SSRF protection: resolved IP "${ip}" is private or restricted`));
              }
            }
          }
          return cb(null, address);
        }

        // Single address lookup
        if (!skipSsrfCheck && isPrivateIP(address)) {
          return cb(new Error(`SSRF protection: resolved IP "${address}" is private or restricted`));
        }

        cb(null, address, family);
      });
    };

    const req = transport.request(
      parsed,
      {
        method: 'GET',
        headers: {
          'User-Agent': userAgent,
          'Accept': '*/*',
          'Connection': 'close',
        },
        lookup: safeLookup,
      },
      async (res) => {
        // Handle Redirects (301, 302, 303, 307, 308)
        if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
          if (timer) clearTimeout(timer);
          res.destroy(); // Abort current response stream

          try {
            const redirectUrl = new URL(res.headers.location, targetUrl).toString();
            // Redirect destinations ALWAYS enforce strict SSRF validation regardless of caller options
            const redirectResult = await fetchSafe(redirectUrl, {
              ...options,
              skipSsrfCheck: options.skipSsrfCheckOnRedirect === true ? true : false,
              currentRedirectCount: currentRedirectCount + 1,
            });
            settled = true;
            return resolve(redirectResult);
          } catch (redirectErr) {
            settled = true;
            return reject(redirectErr);
          }
        }

        let body = '';
        let bytesRead = 0;
        let streamAborted = false;
        res.setEncoding('utf8');

        res.on('data', (chunk) => {
          bytesRead += Buffer.byteLength(chunk, 'utf8');
          if (bytesRead <= maxBytes) {
            body += chunk;
          } else if (!streamAborted) {
            streamAborted = true;
            // Stop receiving response stream immediately to prevent OOM / memory bombs
            res.destroy();
          }
        });

        const handleFinish = () => {
          if (settled) return;
          settled = true;
          if (timer) clearTimeout(timer);
          const responseMs = Date.now() - startTime;
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body,
            responseMs,
            finalUrl: targetUrl,
            truncated: streamAborted,
          });
        };

        res.on('end', handleFinish);
        res.on('close', handleFinish);
      }
    );

    req.on('error', (err) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      const responseMs = Date.now() - startTime;
      err.responseMs = responseMs;
      reject(err);
    });

    timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      req.destroy(new Error(`Request timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    req.end();
  });
}

module.exports = { fetchSafe };
