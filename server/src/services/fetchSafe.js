const http = require('http');
const https = require('https');
const { validateUrlForSSRF } = require('./ssrf.service');

/**
 * Safely fetches an HTTP/HTTPS URL with SSRF protection,
 * redirect limit, timeout, and custom User-Agent.
 */
async function fetchSafe(targetUrl, options = {}) {
  const {
    timeoutMs = 30000,
    maxRedirects = 3,
    userAgent = 'WakeUpBot/1.0',
    currentRedirectCount = 0,
  } = options;

  if (currentRedirectCount > maxRedirects) {
    throw new Error(`Maximum redirects exceeded (${maxRedirects})`);
  }

  // SSRF check on target URL
  await validateUrlForSSRF(targetUrl);

  const parsed = new URL(targetUrl);
  const isHttps = parsed.protocol === 'https:';
  const transport = isHttps ? https : http;

  const startTime = Date.now();

  return new Promise((resolve, reject) => {
    let timer = null;
    let settled = false;

    const req = transport.request(
      parsed,
      {
        method: 'GET',
        headers: {
          'User-Agent': userAgent,
          'Accept': '*/*',
          'Connection': 'close',
        },
      },
      async (res) => {
        // Handle Redirects (301, 302, 303, 307, 308)
        if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
          if (timer) clearTimeout(timer);
          res.resume(); // Discard redirect body

          try {
            const redirectUrl = new URL(res.headers.location, targetUrl).toString();
            const redirectResult = await fetchSafe(redirectUrl, {
              ...options,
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
        res.setEncoding('utf8');

        // Only buffer up to 100KB to avoid memory exhaustion attacks
        let bytesRead = 0;
        const maxBytes = 100 * 1024;

        res.on('data', (chunk) => {
          bytesRead += chunk.length;
          if (bytesRead <= maxBytes) {
            body += chunk;
          }
        });

        res.on('end', () => {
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
          });
        });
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
