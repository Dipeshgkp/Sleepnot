const dns = require('dns').promises;
const net = require('net');

/**
 * Checks if an IPv4 address is within private / reserved / loopback ranges.
 */
function isPrivateIPv4(ip) {
  const parts = ip.split('.').map(p => parseInt(p, 10));
  if (parts.length !== 4 || parts.some(isNaN)) return true;

  const [b0, b1, b2, b3] = parts;

  // 0.0.0.0/8 (Current network)
  if (b0 === 0) return true;

  // 10.0.0.0/8 (Private network)
  if (b0 === 10) return true;

  // 127.0.0.0/8 (Loopback: 127.0.0.0 - 127.255.255.255)
  if (b0 === 127) return true;

  // 100.64.0.0/10 (Carrier Grade NAT)
  if (b0 === 100 && b1 >= 64 && b1 <= 127) return true;

  // 169.254.0.0/16 (Link Local, includes cloud metadata service 169.254.169.254)
  if (b0 === 169 && b1 === 254) return true;

  // 172.16.0.0/12 (Private network: 172.16.0.0 - 172.31.255.255)
  if (b0 === 172 && b1 >= 16 && b1 <= 31) return true;

  // 192.0.0.0/24 (IETF Protocol Assignments)
  if (b0 === 192 && b1 === 0 && b2 === 0) return true;

  // 192.0.2.0/24 (TEST-NET-1)
  if (b0 === 192 && b1 === 0 && b2 === 2) return true;

  // 192.168.0.0/16 (Private network)
  if (b0 === 192 && b1 === 168) return true;

  // 198.18.0.0/15 (Network benchmark tests)
  if (b0 === 198 && (b1 === 18 || b1 === 19)) return true;

  // 198.51.100.0/24 (TEST-NET-2)
  if (b0 === 198 && b1 === 51 && b2 === 100) return true;

  // 203.0.113.0/24 (TEST-NET-3)
  if (b0 === 203 && b1 === 0 && b2 === 113) return true;

  // 224.0.0.0/4 (Multicast)
  if (b0 >= 224 && b0 <= 239) return true;

  // 240.0.0.0/4 (Reserved)
  if (b0 >= 240) return true;

  // Broadcast
  if (b0 === 255 && b1 === 255 && b2 === 255 && b3 === 255) return true;

  return false;
}

/**
 * Checks if an IPv6 address is within private / loopback / link-local ranges.
 */
function isPrivateIPv6(ip) {
  const normalized = ip.toLowerCase().replace(/^\[|\]$/g, '');

  // Loopback (::1)
  if (normalized === '::1' || normalized === '0:0:0:0:0:0:0:1') return true;

  // Unspecified (::)
  if (normalized === '::' || normalized === '0:0:0:0:0:0:0:0') return true;

  // IPv4-mapped IPv6 address (e.g. ::ffff:127.0.0.1 or ::ffff:7f00:1)
  if (normalized.startsWith('::ffff:') || normalized.startsWith('0:0:0:0:0:ffff:')) {
    const v4Part = normalized.replace(/^.*:ffff:/, '');
    if (net.isIPv4(v4Part)) {
      return isPrivateIPv4(v4Part);
    }
    // Hex IPv4 mapped e.g. 7f00:1 or 7f00:0001
    const hexParts = v4Part.split(':');
    if (hexParts.length === 2) {
      const p1 = parseInt(hexParts[0], 16);
      const p2 = parseInt(hexParts[1], 16);
      if (!isNaN(p1) && !isNaN(p2)) {
        const b0 = (p1 >> 8) & 0xff;
        const b1 = p1 & 0xff;
        const b2 = (p2 >> 8) & 0xff;
        const b3 = p2 & 0xff;
        return isPrivateIPv4(`${b0}.${b1}.${b2}.${b3}`);
      }
    }
    return true; // Block unparseable IPv4-mapped
  }

  // Unique local address (fc00::/7: fc00:: to fdff::)
  if (/^f[cd][0-9a-f]{2}:/i.test(normalized)) return true;

  // Link-local address (fe80::/10: fe80:: to febf::)
  if (/^fe[89ab][0-9a-f]:/i.test(normalized)) return true;

  // Multicast (ff00::/8)
  if (/^ff[0-9a-f]{2}:/i.test(normalized)) return true;

  return false;
}

/**
 * Determines whether an IP is considered private/restricted.
 */
function isPrivateIP(rawIp) {
  const ip = String(rawIp).trim().replace(/^\[|\]$/g, '');
  if (net.isIPv4(ip)) {
    return isPrivateIPv4(ip);
  }
  if (net.isIPv6(ip)) {
    return isPrivateIPv6(ip);
  }
  // Check if it's IPv6 with ::ffff:
  if (ip.toLowerCase().startsWith('::ffff:') || ip.toLowerCase().includes(':ffff:')) {
    return isPrivateIPv6(ip);
  }
  return true; // Unknown IP representation is treated as unsafe
}

/**
 * Validates a target URL against SSRF attacks.
 * Throws an Error if invalid or resolves to a private IP.
 */
async function validateUrlForSSRF(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch (err) {
    throw new Error('Invalid URL format');
  }

  // Only allow http: and https:
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP and HTTPS protocols are permitted');
  }

  // Reject embedded credentials
  if (parsed.username || parsed.password) {
    throw new Error('URLs with embedded credentials are not allowed');
  }

  const hostname = parsed.hostname.toLowerCase();
  const cleanHost = hostname.replace(/^\[|\]$/g, '');

  // Reject localhost and local domain names
  if (
    cleanHost === 'localhost' ||
    cleanHost.endsWith('.localhost') ||
    cleanHost.endsWith('.local') ||
    cleanHost.endsWith('.internal') ||
    cleanHost.endsWith('.arpa') ||
    cleanHost.endsWith('.lan') ||
    cleanHost.endsWith('.test') ||
    cleanHost.endsWith('.invalid')
  ) {
    throw new Error(`Hostname "${cleanHost}" is restricted (local domain)`);
  }

  // If hostname is directly an IP address (IPv4, IPv6, decimal, or hex)
  if (net.isIP(cleanHost)) {
    if (isPrivateIP(cleanHost)) {
      throw new Error(`IP address "${cleanHost}" is private or restricted`);
    }
    return { valid: true, hostname, resolvedIps: [cleanHost] };
  }

  // Check IPv4-mapped IPv6 directly
  if (cleanHost.startsWith('::ffff:') || cleanHost.includes(':ffff:')) {
    if (isPrivateIPv6(cleanHost)) {
      throw new Error(`IPv6-mapped address "${cleanHost}" is private or restricted`);
    }
  }

  // Resolve DNS to verify all returned addresses
  let resolvedIps = [];
  try {
    try {
      const addresses = await dns.lookup(cleanHost, { all: true });
      if (addresses && addresses.length > 0) {
        resolvedIps = addresses
          .map(a => (typeof a === 'string' ? a : a.address))
          .filter(Boolean);
      }
    } catch (lookupErr) {
      // Fallback: Query A and AAAA records directly for container environments with limited getaddrinfo
      const [v4, v6] = await Promise.all([
        dns.resolve4(cleanHost).catch(() => []),
        dns.resolve6(cleanHost).catch(() => []),
      ]);
      resolvedIps = [...v4, ...v6];
      if (resolvedIps.length === 0) {
        throw lookupErr;
      }
    }

    if (!resolvedIps || resolvedIps.length === 0) {
      throw new Error(`DNS lookup returned no IP addresses for host "${cleanHost}"`);
    }

    for (const ip of resolvedIps) {
      if (isPrivateIP(ip)) {
        throw new Error(
          `Host "${cleanHost}" resolved to restricted IP address "${ip}". Access blocked by SSRF protection.`
        );
      }
    }

    return { valid: true, hostname, resolvedIps };
  } catch (err) {
    if (err.message && (err.message.includes('SSRF') || err.message.includes('restricted IP') || err.message.includes('Access blocked'))) {
      throw err;
    }
    if (err.code === 'ENOTFOUND') {
      throw new Error(`Host "${cleanHost}" does not exist (DNS ENOTFOUND)`);
    }
    if (err.code === 'EAI_AGAIN') {
      throw new Error(`DNS lookup timed out for host "${cleanHost}" (EAI_AGAIN). Please try again.`);
    }
    throw new Error(`Unable to verify host "${cleanHost}": ${err.message}`);
  }
}

module.exports = {
  isPrivateIP,
  isPrivateIPv4,
  isPrivateIPv6,
  validateUrlForSSRF,
};
